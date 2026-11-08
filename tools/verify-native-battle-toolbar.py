"""Compare the complete native compact toolbar against the Web renderer."""

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops


ROOT = Path(__file__).resolve().parents[1]
NATIVE = ROOT / 'tests/fixtures/native-battle-toolbar.png'
WEB = ROOT / 'test-results/native-battle-toolbar-web.png'
NATIVE_FULL = ROOT / 'tests/fixtures/native-battle-toolbar-full.png'
WEB_FULL = ROOT / 'test-results/native-battle-toolbar-full-web.png'
NATIVE_MAP_HEADER = ROOT / 'tests/fixtures/native-battle-map-header.png'
NATIVE_TURN_HEADER = ROOT / 'tests/fixtures/native-battle-turn-header.png'
NATIVE_WEATHER = ROOT / 'tests/fixtures/native-battle-weather.png'


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--native', type=Path, default=NATIVE)
    parser.add_argument('--web', type=Path, default=WEB)
    parser.add_argument('--native-full', type=Path, default=NATIVE_FULL)
    parser.add_argument('--web-full', type=Path, default=WEB_FULL)
    parser.add_argument(
        '--native-map-header',type=Path,default=NATIVE_MAP_HEADER
    )
    parser.add_argument(
        '--native-turn-header',type=Path,default=NATIVE_TURN_HEADER
    )
    parser.add_argument('--native-weather',type=Path,default=NATIVE_WEATHER)
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()

    def compare(native_path: Path, web_path: Path, size: tuple[int, int]):
        native = Image.open(native_path).convert('RGB')
        web = Image.open(web_path).convert('RGB').crop((0, 0, *size))
        if native.size != web.size:
            raise SystemExit(
                f'native toolbar size mismatch: {native.size} != {web.size}'
            )
        difference = ImageChops.difference(native, web).convert('L')
        histogram = difference.histogram()
        different = native.width * native.height - histogram[0]
        return {
            'native': str(native_path.relative_to(ROOT)),
            'web': str(web_path.relative_to(ROOT)),
            'crop': [0, 0, *size],
            'differentPixels': different,
            'nativePixelSha256': hashlib.sha256(native.tobytes()).hexdigest(),
            'webPixelSha256': hashlib.sha256(web.tobytes()).hexdigest(),
        }

    compact = compare(args.native, args.web, (388, 34))
    full = compare(args.native_full, args.web_full, (264, 38))
    def compare_header(native_path: Path, origin: tuple[int, int], size: tuple[int, int]):
        native = Image.open(native_path).convert('RGB')
        web_full = Image.open(args.web).convert('RGB')
        x,y=origin; width,height=size
        web = web_full.crop((x,y,x+width,y+height))
        difference = ImageChops.difference(native,web).convert('L')
        histogram=difference.histogram()
        different=native.width*native.height-histogram[0]
        return {'crop':[x,y,x+width,y+height],'differentPixels':different}
    map_header = compare_header(args.native_map_header,(32,34),(162,21))
    turn_header = compare_header(args.native_turn_header,(240,34),(130,21))
    weather = compare_header(args.native_weather,(406,1),(218,54))
    report = {
        'compact': compact,
        'full': full,
        'mapHeader': map_header,
        'turnHeader': turn_header,
        'weather': weather,
        'differentPixels': (
            compact['differentPixels'] + full['differentPixels']
            + map_header['differentPixels'] + turn_header['differentPixels']
            + weather['differentPixels']
        ),
        'scope': (
            'native compact 12-button and full 8-button toolbars, map and '
            'turn headers, weather wrapper and client, separators, icon '
            'masks and item edges'
        ),
    }
    print(json.dumps(report, indent=2))
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(
            json.dumps(report, indent=2) + '\n', encoding='utf-8'
        )
    if report['differentPixels']:
        raise SystemExit(
            f"native toolbar differs in {report['differentPixels']} pixels"
        )


if __name__ == '__main__':
    main()
