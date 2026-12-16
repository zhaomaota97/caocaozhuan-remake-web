#!/usr/bin/env python3
# Reject accidental runtime dependencies on the original executable modules.
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DESKTOP = ROOT / 'desktop-native'
SUFFIXES = {'.c', '.cc', '.cpp', '.cxx', '.h', '.hpp'}
FORBIDDEN = re.compile(
    r'(?:LoadLibrary|GetProcAddress|CreateProcess|ShellExecute)[AW]?\s*\([^)]*'
    r'(?:Ekd5\.exe|AutoDLL\.dll|Koeicda\.dll)',
    re.IGNORECASE | re.DOTALL)


def main():
    violations = []
    for path in sorted(DESKTOP.rglob('*')):
        if path.is_file() and path.suffix.lower() in SUFFIXES:
            relative = path.relative_to(DESKTOP)
            if relative.parts and relative.parts[0] == "tests":
                # The proxy integration host intentionally loads the rebuilt
                # AutoDLL.dll under its production filename.
                continue
            source = path.read_text(encoding='utf-8', errors='replace')
            if FORBIDDEN.search(source):
                violations.append(path.relative_to(ROOT))
    if violations:
        for path in violations:
            print(f'forbidden original-module runtime dependency: {path}', file=sys.stderr)
        return 1
    print('Desktop source isolation check passed.')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())

