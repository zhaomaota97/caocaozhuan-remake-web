'''Export the startup LOGO.E5 entry 12 image with its native palette state.'''
from __future__ import annotations

import argparse
import struct
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ROOT / 'docs' / 'reverse-engineering' / 'tool-sources'
sys.path.insert(0, str(TOOLS))
from extract_e5 import decode  # noqa: E402


def read_resource(container: Path, index: int) -> bytes:
    data = container.read_bytes()
    header = 0x110 + index * 12
    compressed, output_size, offset = struct.unpack(
        '>III', data[header : header + 12]
    )
    return decode(data, offset, compressed, output_size)


def display_palette(entries: list[tuple[int, int, int]]) -> list[tuple[int, int, int]]:
    return [
        (entries[index][1] << 4, entries[index][2] << 4,
         entries[index][0] << 4)
        for index in range(256)
    ]


def load_palette(
    persistent: bytearray, container: Path, index: int
) -> list[tuple[int, int, int]]:
    # 0x0041E050 copies only the resource prefix into the persistent 0x300-byte
    # native palette buffer, shifts the complete buffer right by four, then
    # rebuilds the 8-bit display lookup. Short entries intentionally preserve
    # the tail left by the previous palette selection.
    raw = read_resource(container, index)
    persistent[: min(len(raw), 0x300)] = raw[:0x300]
    for offset in range(0x300):
        persistent[offset] >>= 4
    return display_palette(
        [
            (persistent[index * 3], persistent[index * 3 + 1],
             persistent[index * 3 + 2])
            for index in range(256)
        ]
    )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--native-capture',type=Path)
    parser.add_argument('--output',type=Path,default=ROOT / 'analysis' / 'logo12-decoded.png')
    args = parser.parse_args()
    runtime = ROOT / 'public' / 'assets' / 'native-extracted' / 'runtime-game'
    palette_container = runtime / 'Logo_p.e5'
    persistent = bytearray(0x300)

    # 0x42B95E loads entry 0 before 0x42BC5F selects entry 3. Entry 3 is 690
    # bytes, so its final 78 palette bytes come from the preceding state.
    load_palette(persistent, palette_container, 0)
    palette = load_palette(persistent, palette_container, 3)

    indices = read_resource(runtime / 'Logo.e5', 12)
    if len(indices) != 640 * 480:
        raise SystemExit('LOGO.E5 entry 12 is not a complete 640x480 surface')
    image = Image.new('RGB', (640, 480))
    image.putdata([palette[value] for value in indices])
    args.output.parent.mkdir(parents=True,exist_ok=True)
    image.save(args.output)
    print(f'{args.output}: 640x480, LOGO_P entry 3')
    if args.native_capture:
        verify_visible_capture(image,args.native_capture)


def verify_visible_capture(image: Image.Image,path: Path) -> None:
    native = Image.open(path).convert('RGB')
    if native.size != (640,440):
        raise SystemExit(f'native startup capture has unexpected size {native.size}')
    actual = native.crop((0,40,640,440))
    expected = image.crop((0,40,640,440))
    # The isolated-desktop capture backend leaves its own black 80x64 window
    # at (0,376)..(80,440). It is not part of the game client; compare every
    # other visible pixel directly against the resource/palette reconstruction.
    excluded = (0,336,80,400)
    differences = 0
    for y in range(actual.height):
        for x in range(actual.width):
            if excluded[0] <= x < excluded[2] and excluded[1] <= y < excluded[3]:
                continue
            if actual.getpixel((x,y)) != expected.getpixel((x,y)):
                differences += 1
    if differences:
        raise SystemExit(
            f'native startup capture differs at {differences} visible pixels'
        )
    print(f'{path}: 0 differing visible pixels outside capture-host overlay')


if __name__ == '__main__':
    main()
