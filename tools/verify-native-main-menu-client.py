'''Verify resource 193 geometry, active client and inactive window.'''

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
NATIVE = ROOT / 'tests/fixtures/native-main-menu-client.png'
WEB = ROOT / 'test-results/native-main-menu-client-web.png'
WINDOW_INACTIVE_NATIVE = ROOT / 'docs/reverse-engineering/native-live-ui-states-20261025/modal-nonclient/resource-193-inactive.png'
WINDOW_INACTIVE_WEB = ROOT / 'test-results/native-main-menu-window-inactive-web.png'
WINDOW_ACTIVE_NATIVE = ROOT / 'tests/fixtures/native-main-menu-window.png'
WINDOW_ACTIVE_WEB = ROOT / 'test-results/native-main-menu-window-web.png'
EXPECTED_WINDOW = (209, 172)
EXPECTED_CLIENT_ORIGIN = (3, 26)
CAPTURE_SHADOW = 5


def pixel_digest(image: Image.Image) -> str:
    return hashlib.sha256(image.tobytes()).hexdigest()


def pixel_differences(native: Image.Image, web: Image.Image) -> list[dict]:
    differences = []
    for y in range(native.height):
        for x in range(native.width):
            actual = web.getpixel((x, y))
            expected = native.getpixel((x, y))
            if actual != expected:
                differences.append({
                    'x': x, 'y': y,
                    'native': list(expected), 'web': list(actual),
                })
    return differences


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--native', type=Path, default=NATIVE)
    parser.add_argument('--web', type=Path, default=WEB)
    parser.add_argument('--window-inactive-native', type=Path,
                        default=WINDOW_INACTIVE_NATIVE)
    parser.add_argument('--window-inactive-web', type=Path,
                        default=WINDOW_INACTIVE_WEB)
    parser.add_argument('--window-active-native', type=Path,
                        default=WINDOW_ACTIVE_NATIVE)
    parser.add_argument('--window-active-web', type=Path,
                        default=WINDOW_ACTIVE_WEB)
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()

    native = Image.open(args.native).convert('RGB')
    web = Image.open(args.web).convert('RGB')
    if native.size != web.size:
        raise SystemExit(f'client size mismatch: native={native.size} web={web.size}')
    client_diffs = pixel_differences(native, web)

    inactive_native = Image.open(args.window_inactive_native).convert('RGB')
    inactive_native = inactive_native.crop((
        CAPTURE_SHADOW, CAPTURE_SHADOW,
        inactive_native.width - CAPTURE_SHADOW,
        inactive_native.height - CAPTURE_SHADOW,
    ))
    inactive_web = Image.open(args.window_inactive_web).convert('RGB')
    if inactive_native.size != EXPECTED_WINDOW or inactive_web.size != EXPECTED_WINDOW:
        raise SystemExit(
            'inactive window geometry mismatch: '
            f'native={inactive_native.size} web={inactive_web.size} '
            f'expected={EXPECTED_WINDOW}'
        )
    inactive_diffs = pixel_differences(inactive_native, inactive_web)

    active_native = Image.open(args.window_active_native).convert('RGB')
    active_web = Image.open(args.window_active_web).convert('RGB')
    if active_native.size != EXPECTED_WINDOW or active_web.size != EXPECTED_WINDOW:
        raise SystemExit(
            'active window geometry mismatch: '
            f'native={active_native.size} web={active_web.size} '
            f'expected={EXPECTED_WINDOW}'
        )
    active_diffs = pixel_differences(active_native, active_web)

    report = {
        'native': str(args.native.relative_to(ROOT)),
        'web': str(args.web.relative_to(ROOT)),
        'nativePixelSha256': pixel_digest(native),
        'webPixelSha256': pixel_digest(web),
        'width': native.width,
        'height': native.height,
        'clientOrigin': list(EXPECTED_CLIENT_ORIGIN),
        'window': list(EXPECTED_WINDOW),
        'differentPixels': len(client_diffs),
        'activeWindowDifferentPixels': len(active_diffs),
        'inactiveWindowDifferentPixels': len(inactive_diffs),
        'pixels': client_diffs,
    }
    rendered = json.dumps(report, indent=2)
    print(rendered)
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(rendered + '\n', encoding='utf-8')
    if client_diffs:
        raise SystemExit(f'main-menu client differs in {len(client_diffs)} pixels')
    if inactive_diffs:
        raise SystemExit(
            f'main-menu inactive window differs in {len(inactive_diffs)} pixels'
        )
    if active_diffs:
        raise SystemExit(
            f'main-menu active window differs in {len(active_diffs)} pixels'
        )


if __name__ == '__main__':
    main()
