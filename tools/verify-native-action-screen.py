"""Verify a complete native battlefield frame during a unit action animation."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops


ROOT = Path(__file__).resolve().parents[1]
NATIVE = ROOT / 'tests/fixtures/native-unit-action-334-4-field.png'
WEB = ROOT / 'test-results/native-action-334-4-web.png'
SOURCE_TRACE = ROOT / 'analysis/live-startup-20261102-170354'
SOURCE_CAPTURE = SOURCE_TRACE / 'native-unit-action-334-4-001.png'
FIELD_CROP = (0, 56, 960, 824)


def digest(image: Image.Image) -> str:
    return hashlib.sha256(image.tobytes()).hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--native', type=Path, default=NATIVE)
    parser.add_argument('--web', type=Path, default=WEB)
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()

    native = Image.open(args.native).convert('RGB')
    web = Image.open(args.web).convert('RGB').crop(FIELD_CROP)
    if native.size != web.size:
        raise SystemExit(f'size mismatch: native={native.size} web={web.size}')

    difference = ImageChops.difference(native, web).convert('L')
    histogram = difference.histogram()
    different = native.width * native.height - histogram[0]
    report = {
        'scope': (
            'unit 334 action 4 frame 1 complete 960x768 battlefield field; '
            'map, all actors, animation sprite, terrain clipping, status '
            'overlays, camera and scene palette'
        ),
        'native': str(args.native.relative_to(ROOT)),
        'web': str(args.web.relative_to(ROOT)),
        'webCrop': list(FIELD_CROP),
        'width': native.width,
        'height': native.height,
        'differentPixels': different,
        'nativePixelSha256': digest(native),
        'webPixelSha256': digest(web),
        'sourceTrace': str(SOURCE_TRACE.relative_to(ROOT)),
        'sourceCapture': str(SOURCE_CAPTURE.relative_to(ROOT)),
        'unit': {'unitId': 334, 'slot': 24, 'art': 64, 'action': 4},
    }
    encoded = json.dumps(report, indent=2) + '\n'
    print(encoded, end='')
    if args.report is not None:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(encoded, encoding='utf-8')
    if different:
        raise SystemExit(f'native action field differs in {different} pixels')


if __name__ == '__main__':
    main()
