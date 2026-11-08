'''Verify the composed 0x42CB6D battle text panel against the native crop.'''

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
NATIVE = ROOT / 'tests/fixtures/native-battle-text-panel.png'
WEB = ROOT / 'test-results/native-battle-text-panel-web.png'


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def pixel_digest(image: Image.Image) -> str:
    return hashlib.sha256(image.tobytes()).hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--native', type=Path, default=NATIVE)
    parser.add_argument('--web', type=Path, default=WEB)
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()

    native = Image.open(args.native).convert('RGB')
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
    report = {
        'native': str(args.native.relative_to(ROOT)),
        'web': str(args.web.relative_to(ROOT)),
        'nativeFileSha256': digest(args.native),
        'webFileSha256': digest(args.web),
        'nativePixelSha256': pixel_digest(native),
        'webPixelSha256': pixel_digest(web),
        'width': width,
        'height': height,
        'differentPixels': len(diffs),
        'pixels': diffs,
    }
    rendered = json.dumps(report, indent=2)
    print(rendered)
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(rendered + '\n', encoding='utf-8')
    if diffs:
        raise SystemExit(f'battle text panel differs in {len(diffs)} pixels')


if __name__ == '__main__':
    main()
