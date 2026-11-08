"""Export the 0x48B8D0 scene-byte to PMAP.E5 selector table."""

import argparse
import hashlib
import json
from pathlib import Path

import pefile


TABLE_ADDRESS = 0x0048B8D0
TABLE_LENGTH = 0x4A


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--exe", required=True, type=Path)
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("data/mappings/native-scene-pmap-selectors.json"),
    )
    args = parser.parse_args()

    executable = args.exe.read_bytes()
    image = pefile.PE(data=executable, fast_load=True)
    rva = TABLE_ADDRESS - image.OPTIONAL_HEADER.ImageBase
    offset = image.get_offset_from_rva(rva)
    selectors = list(executable[offset : offset + TABLE_LENGTH])

    expected = list(range(0x28, 0x28 + TABLE_LENGTH))
    if selectors != expected:
        raise SystemExit(
            f"unexpected selector bytes at {TABLE_ADDRESS:#010x}: "
            f"{bytes(selectors).hex()}"
        )

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(
            {
                "address": "0x0048B8D0",
                "executableSha256": hashlib.sha256(executable).hexdigest().upper(),
                "length": TABLE_LENGTH,
                "selectors": selectors,
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
