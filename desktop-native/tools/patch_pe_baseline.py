#!/usr/bin/env python3
# Apply the shipped PE header values that the modern linker no longer emits.
from pathlib import Path
import os
import sys

import pefile


def main():
    if len(sys.argv) != 2:
        raise SystemExit('usage: patch_pe_baseline.py <executable>')
    path = Path(sys.argv[1])
    pe = pefile.PE(data=path.read_bytes())
    try:
        header = pe.OPTIONAL_HEADER
        if header.Magic != 0x10b:
            raise SystemExit('expected PE32')
        if header.ImageBase != 0x400000:
            raise SystemExit('unexpected image base')
        header.MajorOperatingSystemVersion = 4
        header.MinorOperatingSystemVersion = 0
        header.MajorSubsystemVersion = 4
        header.MinorSubsystemVersion = 0
        header.DllCharacteristics = 0
        image = pe.write()
        replacement = path.with_name(path.name + ".pepatch.tmp")
        try:
            replacement.write_bytes(image)
            path.unlink()
            os.replace(replacement, path)
        except Exception:
            if not path.exists() and replacement.exists():
                os.replace(replacement, path)
            raise
        finally:
            if replacement.exists():
                replacement.unlink()
    finally:
        pe.close()


if __name__ == '__main__':
    main()
