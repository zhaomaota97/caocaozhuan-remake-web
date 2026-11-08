'''Export LOGO.E5 screens using the LOGO_P.E5 palette selected by native code.'''
from __future__ import annotations

import argparse
import struct
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'docs' / 'reverse-engineering' / 'tool-sources'))
from extract_e5 import decode  # noqa: E402


def read_resource(container: Path, index: int) -> bytes:
    data = container.read_bytes()
    offset = 0x110 + index * 12
    compressed, output_size, payload = struct.unpack(
        '>III', data[offset : offset + 12]
    )
    return decode(data, payload, compressed, output_size)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        '--entry', type=int, default=7,
        help='LOGO.E5 entry (7 = GAME OVER, 6 = exit surface)'
    )
    parser.add_argument(
        '--palette-entry', type=int, default=2,
        help='LOGO_P.E5 palette entry (2 = GAME OVER, 1 = exit surface)'
    )
    parser.add_argument(
        '--output', type=Path,
        default=ROOT / 'analysis' / 'logo7-decoded.png'
    )
    args = parser.parse_args()
    runtime = ROOT / 'public' / 'assets' / 'native-extracted' / 'runtime-game'

    # 0x41E050(entry,2) copies the selected LOGO_P entry through the persistent 0x300-byte
    # buffer, shifts every byte right by four and rebuilds the display tuple.
    raw_palette = read_resource(runtime / 'Logo_p.e5', args.palette_entry)[:0x300]
    palette = [0] * 0x300
    palette[: len(raw_palette)] = raw_palette
    palette = [value >> 4 for value in palette]
    display = [
        (palette[index * 3 + 1] << 4,
         palette[index * 3 + 2] << 4,
         palette[index * 3] << 4)
        for index in range(256)
    ]

    indices = read_resource(runtime / 'Logo.e5', args.entry)
    if len(indices) != 640 * 400:
        raise SystemExit(
            f'LOGO.E5 entry {args.entry} is not a complete 640x400 surface'
        )
    image = Image.new('RGB', (640, 400))
    image.putdata([display[value] for value in indices])
    args.output.parent.mkdir(parents=True, exist_ok=True)
    image.save(args.output)
    print(
        f'{args.output}: LOGO.E5 entry {args.entry}, '
        f'LOGO_P entry {args.palette_entry}'
    )


if __name__ == '__main__':
    main()
