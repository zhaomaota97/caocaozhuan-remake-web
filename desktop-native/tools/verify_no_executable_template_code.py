#!/usr/bin/env python3
# Reject source templates that still contain bytes in an executable section.
from __future__ import annotations

import json
from pathlib import Path

import pefile


ROOT = Path(__file__).resolve().parents[2]
DESKTOP = ROOT / "desktop-native"


def main() -> int:
    manifest = json.loads((DESKTOP / "recovered/manifest.json").read_text(encoding="utf-8"))
    failures = []
    for module, item in manifest["modules"].items():
        data = (DESKTOP / item["template"]).read_bytes()
        pe = pefile.PE(data=data)
        for section in pe.sections:
            if section.Characteristics & 0x20000000:
                start = section.PointerToRawData
                end = start + section.SizeOfRawData
                if any(data[start:end]):
                    failures.append(f"{module}:{section.Name.rstrip(bytes([0])).decode()}")
    if failures:
        print("Executable template bytes remain in: " + ", ".join(failures))
        return 1
    print("All module templates are free of executable code bytes.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
