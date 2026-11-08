'''Export the residual native system-face stipple for the KANKYOU client.'''

from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
NATIVE = ROOT / 'docs/reverse-engineering/native-live-ui-states-20261025/settings.png'
WEB = ROOT / 'test-results/native-settings-client-web.png'
OUTPUT = ROOT / 'data/mappings/native-kankyou-client-stipple.json'


def main() -> None:
    native = Image.open(NATIVE).convert('RGB')
    web = Image.open(WEB).convert('RGB')
    if native.size != web.size:
        raise SystemExit(f'size mismatch: native={native.size} web={web.size}')
    width, height = native.size
    pixels = []
    for y in range(height):
        for x in range(width):
            expected = native.getpixel((x, y))
            actual = web.getpixel((x, y))
            if expected == actual:
                continue
            if expected[0] not in (240, 255):
                raise SystemExit(
                    f'non-stipple diff at ({x},{y}): native={expected} web={actual}'
                )
            pixels.append({'x': x, 'y': y, 'shade': expected[0]})
    result = {
        'source': str(NATIVE.relative_to(ROOT)),
        'sourceSha256': hashlib.sha256(NATIVE.read_bytes()).hexdigest(),
        'scope': 'KANKYOU normal client system-face stipple only',
        'width': width,
        'height': height,
        'pixels': pixels,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(
        json.dumps(result, separators=(',', ':')) + '\n', encoding='utf-8'
    )
    print(f'Exported {len(pixels)} stipple pixels to {OUTPUT}')


if __name__ == '__main__':
    main()
