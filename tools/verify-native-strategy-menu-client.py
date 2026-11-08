'''Verify the resource-282 strategy client against the native client capture.

The focused Playwright shell test writes
test-results/native-strategy-menu-client-web.png. This verifier compares the
complete 242x152 client and fails on any RGB difference from the checked-in
native oracle.
'''

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops


ROOT = Path(__file__).resolve().parents[1]
NATIVE = (
    ROOT
    / 'docs/reverse-engineering/native-live-ui-states-20261025'
    / 'action-menu-template/resource-282-live-client-20261028.png'
)
WEB = ROOT / 'test-results/native-strategy-menu-client-web.png'
NATIVE_SHA256 = '594f1938b02132fe6ad636822c17d503c9e066e1f47daca4114329050f00fa57'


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
            f'strategy client diff {len(pixels)}/{total} '
            f'exceeds allowed {args.max_pixels}'
        )


if __name__ == '__main__':
    main()
