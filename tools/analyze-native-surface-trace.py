from __future__ import annotations

import argparse
import json
from collections import defaultdict
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
TILE = 0x30


def latest_capture() -> Path:
    candidates = [
        path for path in (ROOT / 'analysis').glob('live-startup-*')
        if (path / 'events.jsonl').is_file()
    ]
    if not candidates:
        raise SystemExit('No native capture with events.jsonl was found')
    return max(candidates, key=lambda path: path.stat().st_mtime)


def payloads(path: Path):
    with path.open(encoding='utf-8', errors='replace') as source:
        for line in source:
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                continue
            payload = row.get('payload', row)
            if isinstance(payload, dict):
                yield payload


def draw_geometry(row: dict) -> dict:
    view = row.get('view') or [0] * 10
    width = int(view[3]) if len(view) > 3 else 0
    height = int(view[4]) if len(view) > 4 else 0
    origin_x = int(view[5]) if len(view) > 5 else 0
    origin_y = int(view[6]) if len(view) > 6 else 0
    cell_x = int(row.get('x', 0))
    cell_y = int(row.get('y', 0))
    columns = int(row.get('columns', 0))
    rows = int(row.get('rows', 0))
    destination_x = origin_x + cell_x * TILE
    destination_y = origin_y + cell_y * TILE
    screen_width = int(row.get('screenWidth', 0))
    screen_height = int(row.get('screenHeight', 0))
    visible_width = max(
        0, min(screen_width, destination_x + columns * TILE) - max(0, destination_x)
    )
    visible_height = max(
        0, min(screen_height, destination_y + rows * TILE) - max(0, destination_y)
    )
    view_columns = width // TILE if width > 0 else 0
    view_rows = height // TILE if height > 0 else 0
    return {
        'destination': [destination_x, destination_y],
        'visibleSize': [visible_width, visible_height],
        'outsideView': (
            cell_x < 0 or cell_y < 0
            or cell_x + columns > view_columns
            or cell_y + rows > view_rows
        ),
        'rightClipped': destination_x < screen_width < destination_x + columns * TILE,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('capture', nargs='?', type=Path)
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()
    capture = (args.capture or latest_capture()).resolve()
    events = capture / 'events.jsonl'
    if not events.is_file():
        raise SystemExit(f'Missing {events}')

    draw_groups: dict[tuple, dict] = {}
    call_counts: dict[str, int] = defaultdict(int)
    boundary_calls: list[dict] = []
    errors: list[dict] = []
    for row in payloads(events):
        event = row.get('event')
        if event in {'native-surface-trace-error', 'native-surface-trace-hook-error'}:
            errors.append(row)
        if event != 'native-surface-trace':
            continue
        name = str(row.get('name', ''))
        call_counts[name] += 1
        if name != 'draw-cell-loop':
            continue
        geometry = draw_geometry(row)
        if not (geometry['outsideView'] or geometry['rightClipped']):
            continue
        key = (
            row.get('caller'), row.get('x'), row.get('y'),
            row.get('columns'), row.get('rows'),
            tuple(row.get('view') or ()),
            tuple(row.get('clip') or ()),
            geometry['visibleSize'][0], geometry['visibleSize'][1],
        )
        group = draw_groups.setdefault(key, {
            'caller': row.get('caller'),
            'x': row.get('x'), 'y': row.get('y'),
            'columns': row.get('columns'), 'rows': row.get('rows'),
            'view': row.get('view'), 'clip': row.get('clip'),
            'layer': row.get('layer'),
            'screenWidth': row.get('screenWidth'),
            'screenHeight': row.get('screenHeight'),
            **geometry,
            'count': 0,
            'firstObservedAt': row.get('observedAt'),
            'lastObservedAt': row.get('observedAt'),
            'sequences': [],
        })
        group['count'] += 1
        group['lastObservedAt'] = row.get('observedAt')
        if len(group['sequences']) < 32:
            group['sequences'].append(row.get('sequence'))
        boundary_calls.append(row)

    report = {
        'capture': str(capture),
        'events': str(events),
        'callCounts': dict(sorted(call_counts.items())),
        'boundaryDrawGroups': list(draw_groups.values()),
        'boundaryCallCount': len(boundary_calls),
        'errors': errors,
    }
    print(json.dumps(report, indent=2) + '\n', end='')
    target = args.report or capture / 'native-surface-trace-summary.json'
    target.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
