'''Match native strategy-header ink against available captured GDI atlases.'''

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
NATIVE = (
    ROOT / 'docs/reverse-engineering/native-live-ui-states-20261025/'
    'action-menu-template/resource-282-live-client-20261028.png'
)
WEB = ROOT / 'test-results/native-strategy-menu-client-web.png'
SOURCES = {
    'game': ROOT / 'data/mappings/native-gdi-glyphs.json',
    'dialog': ROOT / 'data/mappings/native-dialog-gdi-glyphs.json',
    'tab': ROOT / 'data/mappings/native-tab-gdi-glyphs.json',
    'terrain': ROOT / 'data/mappings/native-terrain-gdi-glyphs.json',
}


def load_metrics(path: Path):
    data = json.loads(path.read_text(encoding='utf-8'))
    raw = bytes.fromhex(data['doubleMasksHex'])
    text_metrics = data['textMetrics']
    cell_width = int(text_metrics[5])
    mask_height = int(data['verticalOffset']) + int(text_metrics[0])
    row_bytes = (cell_width * 2 + 7) // 8
    mask_bytes = row_bytes * mask_height
    by_code = {
        code: raw[index * mask_bytes:(index + 1) * mask_bytes]
        for index, code in enumerate(data['doubleCodes'])
    }
    return {
        'byCode': by_code,
        'cellWidth': cell_width,
        'maskHeight': mask_height,
        'rowBytes': row_bytes,
        'verticalOffset': int(data['verticalOffset']),
    }


def glyph_ink(code: int, spec: dict, offset_x: int) -> set[tuple[int, int]]:
    mask = spec['byCode'].get(code)
    if not mask:
        return set()
    result = set()
    cell_width = spec['cellWidth']
    row_bytes = spec['rowBytes']
    for y in range(spec['maskHeight']):
        source_y = y + spec['verticalOffset']
        for x in range(cell_width * 2):
            source = source_y * row_bytes + x // 8
            row = mask[source] if source < len(mask) else 0
            if row & (1 << (7 - (x & 7))):
                result.add((offset_x + x, y - spec['verticalOffset']))
    return result


def main() -> None:
    for label, path in [('native', NATIVE), ('web', WEB)]:
        image = Image.open(path).convert('RGB')
        target = set()
        for y in range(25, 40):
            for x in range(5, 55):
                if max(image.getpixel((x, y))) < 40:
                    target.add((x - 5, y - 24))

        for name, source in SOURCES.items():
            spec = load_metrics(source)
            glyph = set()
            for index, character in enumerate('策略名'):
                code = int.from_bytes(character.encode('gbk'), 'big')
                glyph |= glyph_ink(code, spec, index * spec['cellWidth'] * 2)
            best = None
            for dx in range(-10, 11):
                for dy in range(-12, 13):
                    moved = {(x + dx, y + dy) for x, y in glyph}
                    hit = len(moved & target)
                    extra = len(moved - target)
                    miss = len(target - moved)
                    score = (hit, -extra, -miss)
                    if best is None or score > best[0]:
                        best = (score, dx, dy, hit, extra, miss)
            print(
                label, name, 'cell', spec['cellWidth'],
                'height', spec['maskHeight'], 'ink', len(glyph),
                'target', len(target), 'best', best
            )


if __name__ == '__main__':
    main()
