'''Verify the controlled resource-279 action-menu client pixel-for-pixel.'''

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops


ROOT = Path(__file__).resolve().parents[1]
NATIVE = (
    ROOT / 'analysis/live-startup-20261103-091101' /
    'native-action-menu-button-1288-normal.png'
)
WEB = ROOT / 'test-results/native-action-menu-client-web.png'
NATIVE_SHA256 = '9aac0a1d00a66c625c4d911cbc166ebb927b7c5172a423f1d57df2169d90e157'


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--native', type=Path, default=NATIVE)
    parser.add_argument('--web', type=Path, default=WEB)
    parser.add_argument('--max-pixels', type=int, default=0)
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()

    native_hash = sha256(args.native)
    if native_hash != NATIVE_SHA256:
        raise SystemExit(
            f'native oracle hash mismatch: {native_hash} != {NATIVE_SHA256}'
        )

    native = Image.open(args.native).convert('RGB')
    web = Image.open(args.web).convert('RGB')
    if native.size != web.size:
        raise SystemExit(f'size mismatch: native={native.size} web={web.size}')

    width, height = native.size
    difference = ImageChops.difference(native, web)
    pixels: list[dict[str, object]] = []
    if difference.getbbox() is not None:
        for y in range(height):
            for x in range(width):
                expected = native.getpixel((x, y))
                actual = web.getpixel((x, y))
                if expected != actual:
                    pixels.append({
                        'x': x, 'y': y,
                        'native': list(expected), 'web': list(actual),
                    })

    total = width * height
    report = {
        'source': str(args.native.relative_to(ROOT)),
        'sourceSha256': native_hash,
        'web': str(args.web.relative_to(ROOT)),
        'controlledState': {
            '0x507': False, '0x508': True, '0x509': True, '0x50b': True,
        },
        'width': width,
        'height': height,
        'differentPixels': len(pixels),
        'totalPixels': total,
        'maxPixels': args.max_pixels,
        'pixels': pixels,
    }
    rendered = json.dumps(report, indent=2)
    print(rendered)
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(rendered + '\n', encoding='utf-8')
    if len(pixels) > args.max_pixels:
        raise SystemExit(
            f'action-menu client diff {len(pixels)}/{total} '
            f'exceeds allowed {args.max_pixels}'
        )


if __name__ == '__main__':
    main()
