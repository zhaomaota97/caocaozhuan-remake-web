"""Export the ten 8x16 digit masks used by native 0x40F548."""

from __future__ import annotations

import argparse
import json
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GLYPH_ADDRESS = 0x0048B2A8
IMAGE_BASE = 0x00400000


def read_virtual(data: bytes, section_table: int, count: int,
                 optional_header: int, address: int, size: int) -> bytes:
    image_base = struct.unpack_from("<I", data, optional_header + 28)[0]
    for index in range(count):
        offset = section_table + index * 40
        virtual_size, virtual_address, raw_size, raw_offset = struct.unpack_from(
            "<IIII", data, offset + 8
        )
        if virtual_address <= address - image_base < virtual_address + max(
            virtual_size, raw_size
        ):
            start = raw_offset + address - image_base - virtual_address
            return data[start : start + size]
    raise ValueError(f"Address 0x{address:08X} is not inside a PE section")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--exe", required=True, type=Path)
    args = parser.parse_args()
    data = args.exe.read_bytes()
    pe = struct.unpack_from("<I", data, 0x3C)[0]
    count = struct.unpack_from("<H", data, pe + 6)[0]
    optional_header = pe + 24
    optional_size = struct.unpack_from("<H", data, pe + 20)[0]
    masks = read_virtual(
        data, optional_header + optional_size, count,
        optional_header, GLYPH_ADDRESS, 10 * 16
    )
    result = {
        "source": "Ekd5.exe",
        "nativeAddress": f"0x{GLYPH_ADDRESS:08X}",
        "nativeBranch": "0x0040F548",
        "codeRange": [0x30, 0x39],
        "width": 8,
        "height": 16,
        "bytesPerGlyph": 16,
        "masksHex": masks.hex(),
    }
    target = ROOT / "data/mappings/native-digit-glyphs.json"
    target.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(f"Exported {len(masks)} native digit bytes to {target}")


if __name__ == "__main__":
    main()
