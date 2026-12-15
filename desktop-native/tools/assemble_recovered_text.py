#!/usr/bin/env python3
# Assemble recovered instruction sources and verify their exact byte identity.
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

import lief


ROOT = Path(__file__).resolve().parents[2]
DESKTOP = ROOT / "desktop-native"


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def find_ml() -> Path:
    configured = os.environ.get("ML_EXE")
    if configured:
        return Path(configured)
    found = shutil.which("ml")
    if found:
        return Path(found)
    root = Path(r"C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Tools\MSVC")
    candidates = sorted(root.glob("*/bin/Hostx64/x86/ml.exe"), reverse=True)
    if not candidates:
        raise FileNotFoundError("32-bit MASM ml.exe was not found")
    return candidates[0]


def main() -> int:
    manifest = json.loads((DESKTOP / "recovered/manifest.json").read_text(encoding="utf-8"))
    output = DESKTOP / "work/recovered-assembly"
    output.mkdir(parents=True, exist_ok=True)
    ml_exe = find_ml()
    results = {}
    for module, row in manifest["modules"].items():
        stem = Path(module).stem
        source = DESKTOP / row["source"]
        object_file = output / f"{stem}.obj"
        subprocess.run(
            [str(ml_exe), "/nologo", "/c", "/coff", f"/Fo{object_file}", str(source)],
            check=True,
            cwd=source.parent,
        )
        parsed = lief.parse(str(object_file))
        section = next((item for item in parsed.sections if item.name.startswith(".text")), None)
        if section is None:
            raise ValueError(f"{module}: MASM object has no .text section")
        raw = bytes(section.content)
        expected_size = row["rawSize"]
        if len(raw) < expected_size:
            raise ValueError(f"{module}: assembled {len(raw)} < expected {expected_size} bytes")
        raw = raw[:expected_size]
        actual_digest = sha256(raw)
        if actual_digest != row["textSha256"]:
            raise ValueError(
                f"{module}: assembled text digest {actual_digest} != {row['textSha256']}"
            )
        binary = output / f"{stem}.text.bin"
        binary.write_bytes(raw)
        results[module] = {
            "object": str(object_file.relative_to(DESKTOP)).replace("\\", "/"),
            "text": str(binary.relative_to(DESKTOP)).replace("\\", "/"),
            "size": len(raw),
            "sha256": actual_digest,
        }
        print(f"{module}: assembled and byte-verified ({len(raw)} bytes)")
    result_path = output / "verification.json"
    result_path.write_text(json.dumps(results, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
