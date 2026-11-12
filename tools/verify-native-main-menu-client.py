'''Verify resource 193's four-button client against the native capture.'''

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'test-results/native-main-menu-client-web.png'
WINDOW_NATIVE = ROOT / 'docs/reverse-engineering/native-live-ui-states-20261025/modal-nonclient/resource-193-active.png'
WINDOW_WEB = ROOT / 'test-results/native-main-menu-window-web.png'
WINDOW_INACTIVE_NATIVE = ROOT / 'docs/reverse-engineering/native-live-ui-states-20261025/modal-nonclient/resource-193-inactive.png'
WINDOW_INACTIVE_WEB = ROOT / 'test-results/native-main-menu-window-inactive-web.png'


def pixel_digest(image: Image.Image) -> str:
    return hashlib.sha256(image.tobytes()).hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--native', type=Path)
    parser.add_argument('--web', type=Path, default=WEB)
    parser.add_argument('--window-native', type=Path, default=WINDOW_NATIVE)
    parser.add_argument('--window-web', type=Path, default=WINDOW_WEB)
    parser.add_argument(
        '--window-inactive-native', type=Path,
        default=WINDOW_INACTIVE_NATIVE
    )
    parser.add_argument(
        '--window-inactive-web', type=Path,
        default=WINDOW_INACTIVE_WEB
    )
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()

    window_native = Image.open(args.window_native).convert('RGB')
    client = (8, 31, 211, 174)
    native = (Image.open(args.native).convert('RGB')
              if args.native else window_native.crop(client))
    web = Image.open(args.web).convert('RGB')
    if native.size != web.size:
        raise SystemExit(f'size mismatch: native={native.size} web={web.size}')
    width, height = native.size
    npixels = native.load()
    wpixels = web.load()
    diffs = []
    for y in range(height):
        for x in range(width):
            if npixels[x, y] != wpixels[x, y]:
                diffs.append({
                    'x': x, 'y': y,
                    'native': list(npixels[x, y]),
                    'web': list(wpixels[x, y]),
                })
    window_web = Image.open(args.window_web).convert('RGB')
    if window_native.size != window_web.size:
        raise SystemExit(
            f'window size mismatch: native={window_native.size} web={window_web.size}'
        )
    window_width, window_height = window_native.size
    non_client_diffs = 0
    active_window_diffs = 0
    for y in range(window_height):
        for x in range(window_width):
            if window_native.getpixel((x, y)) != window_web.getpixel((x, y)):
                active_window_diffs += 1
            if client[0] <= x < client[2] and client[1] <= y < client[3]:
                continue
            if window_native.getpixel((x, y)) != window_web.getpixel((x, y)):
                non_client_diffs += 1
    inactive_native = Image.open(args.window_inactive_native).convert('RGB')
    inactive_web = Image.open(args.window_inactive_web).convert('RGB')
    if inactive_native.size != inactive_web.size:
        raise SystemExit(
            f'inactive window size mismatch: native={inactive_native.size} '
            f'web={inactive_web.size}'
        )
    inactive_non_client_diffs = 0
    inactive_client_diffs = 0
    for y in range(window_height):
        for x in range(window_width):
            different = inactive_native.getpixel((x, y)) != inactive_web.getpixel((x, y))
            if not different:
                continue
            if client[0] <= x < client[2] and client[1] <= y < client[3]:
                inactive_client_diffs += 1
            else:
                inactive_non_client_diffs += 1
    report = {
        'native': str((args.native or args.window_native).relative_to(ROOT)),
        'web': str(args.web.relative_to(ROOT)),
        'nativePixelSha256': pixel_digest(native),
        'webPixelSha256': pixel_digest(web),
        'width': width,
        'height': height,
        'differentPixels': len(diffs),
        'nonClientDifferentPixels': non_client_diffs,
        'activeWindowDifferentPixels': active_window_diffs,
        'inactiveNonClientDifferentPixels': inactive_non_client_diffs,
        'inactiveClientDifferentPixels': inactive_client_diffs,
        'pixels': diffs,
    }
    rendered = json.dumps(report, indent=2)
    print(rendered)
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(rendered + '\n', encoding='utf-8')
    if diffs:
        raise SystemExit(f'main-menu client differs in {len(diffs)} pixels')
    if non_client_diffs:
        raise SystemExit(f'main-menu non-client differs in {non_client_diffs} pixels')
    if active_window_diffs:
        raise SystemExit(
            f'main-menu active window differs in {active_window_diffs} pixels'
        )
    if inactive_non_client_diffs:
        raise SystemExit(
            f'main-menu inactive non-client differs in {inactive_non_client_diffs} pixels'
        )
    if inactive_client_diffs:
        raise SystemExit(
            f'main-menu inactive client differs in {inactive_client_diffs} pixels'
        )


if __name__ == '__main__':
    main()
