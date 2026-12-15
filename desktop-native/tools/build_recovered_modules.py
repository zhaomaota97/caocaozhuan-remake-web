#!/usr/bin/env python3
# Build runnable modules from recovered instruction source and code-free templates.
from __future__ import annotations

import hashlib
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
DESKTOP = ROOT / "desktop-native"


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def main() -> int:
    manifest = json.loads((DESKTOP / "recovered/manifest.json").read_text(encoding="utf-8"))
    verified = json.loads(
        (DESKTOP / "work/recovered-assembly/verification.json").read_text(encoding="utf-8")
    )
    output = DESKTOP / "build/recovered-modules"
    output.mkdir(parents=True, exist_ok=True)
    rows = {}
    for module, item in manifest["modules"].items():
        template = DESKTOP / item["template"]
        image = bytearray(template.read_bytes())
        text = (DESKTOP / verified[module]["text"]).read_bytes()
        if len(text) != item["rawSize"]:
            raise ValueError(f"{module}: code source produced the wrong section size")
        start = item["textFileOffset"]
        image[start:start + len(text)] = text
        destination = output / module
        destination.write_bytes(image)
        actual = digest(image)
        if actual != item["moduleSha256"]:
            raise ValueError(f"{module}: rebuilt digest {actual} != {item['moduleSha256']}")
        rows[module] = {"size": len(image), "sha256": actual, "verified": True}
        print(f"{module}: rebuilt byte-identically ({len(image)} bytes)")
    (output / "verification.json").write_text(
        json.dumps(rows, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
