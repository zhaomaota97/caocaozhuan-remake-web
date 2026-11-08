"""Reject literal Frida hook RVAs outside the shipped executable image."""

from __future__ import annotations

import json
import re
import struct
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
OBSERVER = ROOT / "docs/reverse-engineering/tool-sources/observe_live_game.py"
REPORT = ROOT / "analysis/native-observer-hook-address-audit.json"
EXE_CANDIDATES = (
    ROOT.parent / "sanguozhi/analysis/runtime-game/Ekd5.exe",
    ROOT.parent / "sanguozhi/Ekd5.exe",
)


def pe_image_size(path: Path) -> int:
    data = path.read_bytes()
    if data[:2] != b"MZ":
        raise ValueError(f"{path} is not an MZ executable")
    pe_offset = struct.unpack_from("<I", data, 0x3C)[0]
    if data[pe_offset:pe_offset + 4] != b"PE\0\0":
        raise ValueError(f"{path} has no PE signature")
    optional = pe_offset + 24
    magic = struct.unpack_from("<H", data, optional)[0]
    if magic not in (0x10B, 0x20B):
        raise ValueError(f"{path} has unsupported optional-header magic {magic:#x}")
    return struct.unpack_from("<I", data, optional + 56)[0]


def main() -> int:
    executable = next((path for path in EXE_CANDIDATES if path.is_file()), None)
    if executable is None:
        print("Native observer hook audit: Ekd5.exe is unavailable", file=sys.stderr)
        return 2
    image_size = pe_image_size(executable)
    source = OBSERVER.read_text(encoding="utf-8")
    matches = re.finditer(r"b\.add\(0x([0-9a-fA-F]+)\)", source)
    hooks = []
    failures = []
    for match in matches:
        rva = int(match.group(1), 16)
        line = source.count("\n", 0, match.start()) + 1
        row = {"line": line, "rva": f"0x{rva:x}", "text": match.group(0)}
        hooks.append(row)
        if rva >= image_size:
            failures.append({
                **row,
                "reason": f"RVA is outside PE SizeOfImage {image_size:#x}",
            })
    report = {
        "executable": str(executable),
        "imageSize": image_size,
        "literalHookCount": len(hooks),
        "failures": failures,
    }
    REPORT.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(
        f"Native observer hook audit: {len(hooks)} literal hooks, "
        f"{len(failures)} failures, image {image_size:#x}"
    )
    for failure in failures:
        print(
            f"  line {failure['line']}: {failure['rva']} "
            f"{failure['reason']}",
            file=sys.stderr,
        )
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
