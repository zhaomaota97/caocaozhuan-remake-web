'''Verify resource-242 battle-item row text geometry against the native list.

The native controller capture is composited through the probe process palette,
so its background pixels are not a full-surface RGB oracle. The foreground
masks are stable: at threshold 128 the three row bands and three columns must
contain identical name, effect and stock ink positions.
'''

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
NATIVE = (
    ROOT
    / 'docs/reverse-engineering/native-live-ui-states-20261025'
    / 'item-menu-controller/resource-242-controller-normal-list.png'
)
WEB = ROOT / 'test-results/native-item-menu-list-normal-web.png'
SELECTED_NATIVE = (
    ROOT
    / 'docs/reverse-engineering/native-live-ui-states-20261025'
    / 'item-menu-controller/resource-242-controller-selected-list.png'
)
SELECTED_WEB = ROOT / 'test-results/native-item-menu-list-selected-web.png'
NATIVE_SHA256 = '21ebd9dad81ac85fddff5b23cb64fb6f18df052b83d86140569d5734bb1ad267'
SELECTED_NATIVE_SHA256 = (
    '2163045aab792815493f9fcc887ac68570c44e53f9efd6eb1f15a5e8b4c96aac'
)
ROWS = [(18, 34), (35, 51), (52, 68)]
COLUMNS = {
    'name': (18, 123),
    'effect': (125, 201),
    'stock': (203, 236),
}
INK_THRESHOLD = 128


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def ink_mask(
    image: Image.Image, left: int, top: int, right: int, bottom: int
) -> set[tuple[int, int]]:
    pixels = image.load()
    return {
        (x, y)
        for y in range(top, bottom + 1)
        for x in range(left, right + 1)
        if max(pixels[x, y]) < INK_THRESHOLD
    }


def bbox(points: set[tuple[int, int]]) -> list[int] | None:
    if not points:
        return None
    return [
        min(x for x, _ in points), min(y for _, y in points),
        max(x for x, _ in points), max(y for _, y in points),
    ]


def selected_ink_mask(
    image: Image.Image, left: int, top: int, right: int, bottom: int
) -> set[tuple[int, int]]:
    pixels = image.load()
    return {
        (x, y)
        for y in range(top, bottom + 1)
        for x in range(left, right + 1)
        if min(pixels[x, y]) > 120
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--native', type=Path, default=NATIVE)
    parser.add_argument('--web', type=Path, default=WEB)
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()

    native_hash = sha256(args.native)
    if native_hash != NATIVE_SHA256:
        raise SystemExit(
            f'native oracle hash mismatch: {native_hash} != {NATIVE_SHA256}'
        )
    native = Image.open(args.native).convert('RGB')
    web = Image.open(args.web).convert('RGB')
    if native.size != web.size:
        raise SystemExit(f'size mismatch: native={native.size} web={web.size}')

    cells: list[dict[str, object]] = []
    failures = 0
    for row, (top, bottom) in enumerate(ROWS):
        for column, (left, right) in COLUMNS.items():
            expected = ink_mask(native, left, top, right, bottom)
            actual = ink_mask(web, left, top, right, bottom)
            different = expected ^ actual
            failures += len(different)
            cells.append({
                'row': row,
                'column': column,
                'nativePixels': len(expected),
                'webPixels': len(actual),
                'differentPixels': len(different),
                'nativeBounds': bbox(expected),
                'webBounds': bbox(actual),
                'pixels': [list(point) for point in sorted(different)],
            })

    report = {
        'source': str(args.native.relative_to(ROOT)),
        'sourceSha256': native_hash,
        'web': str(args.web.relative_to(ROOT)),
        'inkThreshold': INK_THRESHOLD,
        'rows': ROWS,
        'columns': COLUMNS,
        'differentInkPixels': failures,
        'cells': cells,
    }
    rendered = json.dumps(report, indent=2)
    print(rendered)
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(rendered + '\n', encoding='utf-8')
    if failures:
        raise SystemExit(f'item-menu row ink differs in {failures} pixels')

    selected_native_hash = sha256(SELECTED_NATIVE)
    if selected_native_hash != SELECTED_NATIVE_SHA256:
        raise SystemExit(
            'selected native oracle hash mismatch: '
            f'{selected_native_hash} != {SELECTED_NATIVE_SHA256}'
        )
    selected_native = Image.open(SELECTED_NATIVE).convert('RGB')
    selected_web = Image.open(SELECTED_WEB).convert('RGB')
    if selected_native.size != selected_web.size:
        raise SystemExit(
            'selected size mismatch: '
            f'native={selected_native.size} web={selected_web.size}'
        )
    selected_cells: list[dict[str, object]] = []
    selected_failures = 0
    selected_columns = {
        'name': (18, 123),
        'effect': (126, 201),
        'stock': (204, 236),
    }
    for column, (left, right) in selected_columns.items():
        expected = selected_ink_mask(
            selected_native, left, 20, right, 32
        )
        actual = selected_ink_mask(selected_web, left, 20, right, 32)
        different = expected ^ actual
        selected_failures += len(different)
        selected_cells.append({
            'column': column,
            'nativePixels': len(expected),
            'webPixels': len(actual),
            'differentPixels': len(different),
            'nativeBounds': bbox(expected),
            'webBounds': bbox(actual),
            'pixels': [list(point) for point in sorted(different)],
        })

    selected_report = {
        'source': str(SELECTED_NATIVE.relative_to(ROOT)),
        'sourceSha256': selected_native_hash,
        'web': str(SELECTED_WEB.relative_to(ROOT)),
        'foregroundThreshold': 120,
        'differentForegroundPixels': selected_failures,
        'cells': selected_cells,
    }
    selected_rendered = json.dumps(selected_report, indent=2)
    print(selected_rendered)
    if args.report:
        selected_path = args.report.with_name(
            f'{args.report.stem}-selected{args.report.suffix}'
        )
        selected_path.write_text(selected_rendered + '\n', encoding='utf-8')
    if selected_failures:
        raise SystemExit(
            f'item-menu selected foreground differs in '
            f'{selected_failures} pixels'
        )


if __name__ == '__main__':
    main()
