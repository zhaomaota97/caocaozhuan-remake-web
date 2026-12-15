#!/usr/bin/env python3
# Store module containers with every executable byte erased.
from __future__ import annotations

import hashlib
import json
from pathlib import Path
import sys

import pefile


ROOT = Path(__file__).resolve().parents[2]
DESKTOP = ROOT / "desktop-native"


def file_sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> int:
    source = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / "sanguozhi"
    manifest_path = DESKTOP / "recovered/manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    template_dir = DESKTOP / "recovered/templates"
    template_dir.mkdir(parents=True, exist_ok=True)
    for module, row in manifest["modules"].items():
        original = source / module
        data = bytearray(original.read_bytes())
        pe = pefile.PE(data=bytes(data))
        section = next(item for item in pe.sections if item.Name.rstrip(b"\0") == b".text")
        start = section.PointerToRawData
        end = start + section.SizeOfRawData
        data[start:end] = b"\0" * section.SizeOfRawData
        template = template_dir / f"{Path(module).stem}.template.bin"
        template.write_bytes(data)
        row["template"] = str(template.relative_to(DESKTOP)).replace("\\", "/")
        row["moduleSha256"] = file_sha256(original)
        row["textFileOffset"] = start
        print(f"{module}: template has {section.SizeOfRawData} zeroed executable bytes")
    manifest_path.write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
