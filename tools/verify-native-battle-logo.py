"""Verify the native battle chapter-logo composition against its live capture."""
from __future__ import annotations

import struct
import sys
from pathlib import Path

from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
EXTRACTOR = ROOT / "docs" / "reverse-engineering" / "tool-sources"
sys.path.insert(0, str(EXTRACTOR))
from extract_e5 import decode  # noqa: E402


def read_e5_resource(path: Path, index: int) -> bytes:
    data = path.read_bytes()
    header = 0x110 + index * 12
    compressed, output_size, offset = struct.unpack(
        ">III", data[header : header + 12]
    )
    return decode(data, offset, compressed, output_size)


def display_palette(raw: bytes) -> list[tuple[int, int, int]]:
    if len(raw) > 0x300:
        raise ValueError("LOGO_P entry 0 exceeds the native palette buffer")
    # 0x41E050 copies the selected resource prefix and preserves the previous
    # 768-byte tail. The clean startup buffer supplies zero for that tail.
    raw = raw.ljust(0x300, b"\0")
    # 0x41E050 shifts B/R/G bytes right by four. The selected surface expands
    # each nibble by 0x10 and stores the visible channels as R/G/B.
    return [
        ((raw[index * 3 + 1] >> 4) * 0x10,
         (raw[index * 3 + 2] >> 4) * 0x10,
         (raw[index * 3] >> 4) * 0x10)
        for index in range(256)
    ]


def blit_indexed(
    destination: Image.Image,
    source: bytes,
    width: int,
    height: int,
    x: int,
    y: int,
    palette: list[tuple[int, int, int]],
    transparent_zero: bool,
) -> None:
    if len(source) < width * height:
        raise ValueError("native LOGO resource is truncated")
    pixels = destination.load()
    for source_y in range(height):
        target_y = y + source_y
        if target_y < 0 or target_y >= destination.height:
            continue
        for source_x in range(width):
            target_x = x + source_x
            if target_x < 0 or target_x >= destination.width:
                continue
            index = source[source_y * width + source_x]
            if transparent_zero and index == 0:
                continue
            pixels[target_x, target_y] = palette[index]


def main() -> None:
    logo_root = ROOT / "public" / "assets" / "native-extracted" / "Logo"
    runtime_root = ROOT / "public" / "assets" / "native-extracted" / "runtime-game"
    capture = (
        ROOT / "analysis" / "live-startup-20261025-085252" / "window-05-1.png"
    )
    palette = display_palette(read_e5_resource(runtime_root / "Logo_p.e5", 0))
    rendered = Image.new("RGB", (640, 400))
    blit_indexed(
        rendered,
        (logo_root / "resource_0000.bin").read_bytes(),
        640,
        400,
        0,
        0,
        palette,
        False,
    )
    # 0x42BD60 places entries 1/2/3 at client y=0x154. The rendered chapter
    # surface starts at client y=0x28, so their local y is 0x154-0x28.
    for index, x in ((1, 188), (2, 288), (3, 388)):
        blit_indexed(
            rendered,
            (logo_root / f"resource_{index:04d}.bin").read_bytes(),
            64,
            64,
            x,
            0x154 - 0x28,
            palette,
            True,
        )
    native = Image.open(capture).convert("RGB").crop((0, 0x28, 640, 0x1B0))
    difference = ImageChops.difference(rendered, native)
    changed = difference.getbbox() is not None
    print(
        "native battle chapter logo: "
        + ("pixel difference detected" if changed else "0 differing pixels")
    )
    if changed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
