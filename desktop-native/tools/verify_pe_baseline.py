#!/usr/bin/env python3
# Verify the Win32/x86 launch ABI required by the reference executable.
from __future__ import annotations

import json
from pathlib import Path
import sys

import pefile


EXPECTED = {
    "machine": 0x014C,
    "image_base": 0x00400000,
    "subsystem": 2,
    "dll_characteristics": 0,
    "major_os_version": 4,
    "minor_os_version": 0,
    "major_subsystem_version": 4,
    "minor_subsystem_version": 0,
    "size_of_stack_reserve": 0x00200000,
    "size_of_stack_commit": 0x00001000,
}


def main() -> int:
    if len(sys.argv) != 2:
        raise SystemExit("usage: verify_pe_baseline.py executable")
    path = Path(sys.argv[1])
    pe = pefile.PE(data=path.read_bytes())
    header = pe.OPTIONAL_HEADER
    actual = {
        "machine": pe.FILE_HEADER.Machine,
        "image_base": header.ImageBase,
        "subsystem": header.Subsystem,
        "dll_characteristics": header.DllCharacteristics,
        "major_os_version": header.MajorOperatingSystemVersion,
        "minor_os_version": header.MinorOperatingSystemVersion,
        "major_subsystem_version": header.MajorSubsystemVersion,
        "minor_subsystem_version": header.MinorSubsystemVersion,
        "size_of_stack_reserve": header.SizeOfStackReserve,
        "size_of_stack_commit": header.SizeOfStackCommit,
    }
    mismatches = {
        key: {"expected": value, "actual": actual[key]}
        for key, value in EXPECTED.items()
        if actual[key] != value
    }
    print(json.dumps({"path": str(path), "actual": actual, "mismatches": mismatches}, indent=2))
    return 1 if mismatches else 0


if __name__ == "__main__":
    raise SystemExit(main())
