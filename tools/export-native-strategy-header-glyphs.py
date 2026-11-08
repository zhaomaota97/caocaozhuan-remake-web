'''Export resource 282's final SysHeader32 ink masks from the native client.'''

from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
SOURCE = (
    ROOT / 'docs/reverse-engineering/native-live-ui-states-20261025/'
    'action-menu-template/resource-282-live-client-20261028.png'
)
OUTPUT = ROOT / 'data/mappings/native-strategy-header-glyphs.json'
TOP = 24
HEIGHT = 16
COLUMNS = (
    {'label': '\u7b56\u7565\u540d', 'left': 4, 'width': 105},
    {'label': '\u6548\u679c', 'left': 109, 'width': 92},
    {'label': 'MP', 'left': 201, 'width': 40},
)


def packed_cell(image: Image.Image, left: int, width: int):
    row_bytes = (width + 7) // 8
    packed = bytearray(row_bytes * HEIGHT)
    points = []
    for y in range(HEIGHT):
        for x in range(width):
            red, green, blue = image.getpixel((left + x, TOP + y))
            if max(red, green, blue) >= 40:
                continue
            packed[y * row_bytes + x // 8] |= 1 << (7 - x % 8)
            points.append((x, y))
    return {
        'label': next(
            row['label'] for row in COLUMNS
            if row['left'] == left and row['width'] == width
        ),
        'left': left,
        'width': width,
        'height': HEIGHT,
        'rowBytes': row_bytes,
        'maskHex': packed.hex(),
        'inkCount': len(points),
        'inkBounds': None if not points else [
            min(x for x, _ in points), min(y for _, y in points),
            max(x for x, _ in points), max(y for _, y in points),
        ],
    }


def main() -> None:
    source_bytes = SOURCE.read_bytes()
    image = Image.open(SOURCE).convert('RGB')
    document = {
        'source': 'resource-282 live SysHeader32 final composited ink pixels',
        'capture': SOURCE.relative_to(ROOT).as_posix(),
        'captureSha256': hashlib.sha256(source_bytes).hexdigest(),
        'top': TOP,
        'height': HEIGHT,
        'columns': [
            packed_cell(image, column['left'], column['width'])
            for column in COLUMNS
        ],
    }
    OUTPUT.write_text(json.dumps(document, ensure_ascii=False, indent=2) + '\n',
                      encoding='utf-8')
    print(OUTPUT.relative_to(ROOT))
    print([column['inkCount'] for column in document['columns']])


if __name__ == '__main__':
    main()
