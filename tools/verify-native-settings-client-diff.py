'''Verify the live KANKYOU client against the captured native client.

The focused Playwright test writes the Web client to
test-results/native-settings-client-web.png. This verifier keeps the
pixel audit reproducible while allowing only the residual system-face
stipple swaps (#f0/#ffffff) documented by the native capture.
'''

from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
NATIVE = ROOT / 'docs/reverse-engineering/native-live-ui-states-20261025/settings.png'
WEB = ROOT / 'test-results/native-settings-client-web.png'
WINDOW_NATIVE = ROOT / 'docs/reverse-engineering/native-live-ui-states-20261025/modal-nonclient/resource-KANKYOU-active.png'
WINDOW_WEB = ROOT / 'test-results/native-settings-window-web.png'


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--native', type=Path, default=NATIVE)
    parser.add_argument('--web', type=Path, default=WEB)
    parser.add_argument('--window-native', type=Path, default=WINDOW_NATIVE)
    parser.add_argument('--window-web', type=Path, default=WINDOW_WEB)
    parser.add_argument('--max-ratio', type=float, default=0.0)
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()

    native = Image.open(args.native).convert('RGB')
    web = Image.open(args.web).convert('RGB')
    if native.size != web.size:
        raise SystemExit(f'size mismatch: native={native.size} web={web.size}')

    width, height = native.size
    npixels = native.load()
    wpixels = web.load()
    diffs: list[dict[str, object]] = []
    for y in range(height):
        for x in range(width):
            expected = npixels[x, y]
            actual = wpixels[x, y]
            if expected == actual:
                continue
            if set(expected) - {240, 255} or set(actual) - {240, 255}:
                raise SystemExit(
                    f'non-background parity diff at ({x},{y}): '
                    f'native={expected} web={actual}'
                )
            diffs.append({
                'x': x, 'y': y,
                'native': expected[0], 'web': actual[0],
            })

    total = width * height
    ratio = len(diffs) / total
    window_native = Image.open(args.window_native).convert('RGB')
    window_web = Image.open(args.window_web).convert('RGB')
    if window_native.size != window_web.size:
        raise SystemExit(
            f'window size mismatch: native={window_native.size} web={window_web.size}'
        )
    window_width, window_height = window_native.size
    non_client_diffs = 0
    client = (8, 31, 253, 360)
    for y in range(window_height):
        for x in range(window_width):
            if client[0] <= x < client[2] and client[1] <= y < client[3]:
                continue
            if window_native.getpixel((x, y)) != window_web.getpixel((x, y)):
                non_client_diffs += 1
    report = {
        'source': str(args.native.relative_to(ROOT)),
        'web': str(args.web.relative_to(ROOT)),
        'width': width,
        'height': height,
        'differentPixels': len(diffs),
        'totalPixels': total,
        'ratio': ratio,
        'maxRatio': args.max_ratio,
        'residual': 'must be zero after the captured KANKYOU stipple correction',
        'nonClientDifferentPixels': non_client_diffs,
        'pixels': diffs,
    }
    rendered = json.dumps(report, indent=2)
    print(rendered)
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(rendered + '\n', encoding='utf-8')
    if ratio > args.max_ratio:
        raise SystemExit(
            f'settings client diff {len(diffs)}/{total} = {ratio:.6%} '
            f'exceeds {args.max_ratio:.6%}'
        )
    if non_client_diffs:
        raise SystemExit(f'non-client parity differs in {non_client_diffs} pixels')


if __name__ == '__main__':
    main()
