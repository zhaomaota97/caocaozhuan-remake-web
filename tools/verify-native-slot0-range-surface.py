'''Verify slot 0's native selection and attack cooldown range surfaces.'''

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops


ROOT = Path(__file__).resolve().parents[1]
NATIVE = ROOT / 'tests/fixtures/native-slot0-range-field.png'
WEB = ROOT / 'test-results/native-slot0-range-web.png'
NATIVE_ATTACK = ROOT / 'tests/fixtures/native-slot0-attack-range-field.png'
WEB_ATTACK = ROOT / 'test-results/native-slot0-attack-range-web.png'
NATIVE_ALLY15 = ROOT / 'tests/fixtures/native-slot15-range-field.png'
WEB_ALLY15 = ROOT / 'test-results/native-slot15-range-web.png'
NATIVE_ALLY3 = ROOT / 'tests/fixtures/native-slot3-range-field.png'
WEB_ALLY3 = ROOT / 'test-results/native-slot3-range-web.png'
NATIVE_ALLY4 = ROOT / 'tests/fixtures/native-slot4-range-field.png'
WEB_ALLY4 = ROOT / 'test-results/native-slot4-range-web.png'
SOURCE_TRACE = ROOT / 'analysis/live-startup-20261030-105846'
ATTACK_SOURCE_TRACE = ROOT / 'analysis/live-startup-20261030-111339'
ALLY15_SOURCE_TRACE = ROOT / 'analysis/live-startup-20261030-112659'
ALLY3_SOURCE_TRACE = ROOT / 'analysis/live-startup-20261103-072221'
ALLY4_SOURCE_TRACE = ROOT / 'analysis/live-startup-20261103-073301'
WEB_CROP = (0, 72, 960, 824)


def pixel_digest(image: Image.Image) -> str:
    return hashlib.sha256(image.tobytes()).hexdigest()


def range_colors(image: Image.Image) -> dict[str, int]:
    colors = image.getcolors(maxcolors=image.width * image.height) or []
    counts = {color: count for count, color in colors}
    return {
        'movementBlue': counts.get((0, 0, 192), 0),
        'attackRed': counts.get((240, 0, 0), 0),
        'cursorWhite': counts.get((240, 240, 240), 0),
    }


def compare(native_path: Path, web_path: Path) -> dict[str, object]:
    native = Image.open(native_path).convert('RGB')
    full_web = Image.open(web_path).convert('RGB')
    web = full_web.crop(WEB_CROP)
    if native.size != web.size:
        raise ValueError(f'size mismatch: native={native.size} web={web.size}')

    width, height = native.size
    difference = ImageChops.difference(native, web).convert('L')
    histogram = difference.histogram()
    different = width * height - histogram[0]
    pixels = []
    if different:
        npixels = native.load()
        wpixels = web.load()
        for y in range(height):
            for x in range(width):
                if npixels[x, y] == wpixels[x, y]:
                    continue
                pixels.append({
                    'x': x, 'y': y,
                    'native': list(npixels[x, y]),
                    'web': list(wpixels[x, y]),
                })
                if len(pixels) == 64:
                    break
            if len(pixels) == 64:
                break

    return {
        'native': str(native_path.relative_to(ROOT)),
        'web': str(web_path.relative_to(ROOT)),
        'webCrop': list(WEB_CROP),
        'width': width,
        'height': height,
        'differentPixels': different,
        'nativePixelSha256': pixel_digest(native),
        'webPixelSha256': pixel_digest(web),
        'nativeRangeColors': range_colors(native),
        'webRangeColors': range_colors(web),
        'firstDifferences': pixels,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--native', type=Path, default=NATIVE)
    parser.add_argument('--web', type=Path, default=WEB)
    parser.add_argument('--native-attack', type=Path, default=NATIVE_ATTACK)
    parser.add_argument('--web-attack', type=Path, default=WEB_ATTACK)
    parser.add_argument('--native-ally15', type=Path, default=NATIVE_ALLY15)
    parser.add_argument('--web-ally15', type=Path, default=WEB_ALLY15)
    parser.add_argument('--native-ally3', type=Path, default=NATIVE_ALLY3)
    parser.add_argument('--web-ally3', type=Path, default=WEB_ALLY3)
    parser.add_argument('--native-ally4', type=Path, default=NATIVE_ALLY4)
    parser.add_argument('--web-ally4', type=Path, default=WEB_ALLY4)
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()

    initial = compare(args.native, args.web)
    attack = compare(args.native_attack, args.web_attack)
    ally15 = compare(args.native_ally15, args.web_ally15)
    ally3 = compare(args.native_ally3, args.web_ally3)
    ally4 = compare(args.native_ally4, args.web_ally4)
    report = {
        'scope': (
            'native slot-0 0x43D538 initial selection, resource-279 Attack '
            'targeting, slot-15 manual allied selection and slot-3/slot-4 AI-style selection; '
            'complete 960x752 battlefield fields, '
            'including range hatches, attack marks, cursors, map, actors and '
            'terrain-marker animation phases'
        ),
        'initial': {
            **initial,
            'sourceTrace': str(SOURCE_TRACE.relative_to(ROOT)),
            'sourceTraceCapture': (
                'analysis/live-startup-20261030-105846/'
                'native-range-surface-flipped.png'
            ),
        },
        'attack': {
            **attack,
            'sourceTrace': str(ATTACK_SOURCE_TRACE.relative_to(ROOT)),
            'sourceTraceCapture': (
                'analysis/live-startup-20261030-111339/'
                'native-range-surface-attack-flipped.png'
            ),
        },
        'ally15': {
            **ally15,
            'sourceTrace': str(ALLY15_SOURCE_TRACE.relative_to(ROOT)),
            'sourceTraceCapture': (
                'analysis/live-startup-20261030-112659/'
                'native-range-surface-flipped.png'
            ),
        },
        'ally3': {
            **ally3,
            'sourceTrace': str(ALLY3_SOURCE_TRACE.relative_to(ROOT)),
            'sourceTraceCapture': (
                'analysis/live-startup-20261103-072221/'
                'native-range-surface-flipped.png'
            ),
        },
        'ally4': {
            **ally4,
            'sourceTrace': str(ALLY4_SOURCE_TRACE.relative_to(ROOT)),
            'sourceTraceCapture': (
                'analysis/live-startup-20261103-073301/'
                'native-range-surface-flipped.png'
            ),
        },
    }
    report['differentPixels'] = (
        initial['differentPixels'] + attack['differentPixels']
        + ally15['differentPixels'] + ally3['differentPixels']
        + ally4['differentPixels']
    )
    rendered = json.dumps(report, indent=2)
    print(rendered)
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(rendered + '\n', encoding='utf-8')
    if initial['differentPixels']:
        raise SystemExit(
            f'native selection surface differs in {initial["differentPixels"]} pixels'
        )
    if attack['differentPixels']:
        raise SystemExit(
            f'native attack surface differs in {attack["differentPixels"]} pixels'
        )
    if ally15['differentPixels']:
        raise SystemExit(
            f'native ally-slot range surface differs in {ally15["differentPixels"]} pixels'
        )
    if ally3['differentPixels']:
        raise SystemExit(
            f'native AI-style range surface differs in {ally3["differentPixels"]} pixels'
        )
    if ally4['differentPixels']:
        raise SystemExit(
            f'native slot-4 range surface differs in {ally4["differentPixels"]} pixels'
        )


if __name__ == '__main__':
    main()
