'''Validate the real slot-9 scene-object selector commit and EEX continuation.'''

from __future__ import annotations

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def load_send_payloads(path: Path) -> list[dict]:
    payloads: list[dict] = []
    for line in path.read_text(encoding='utf-8').splitlines():
        try:
            row = json.loads(line)
        except json.JSONDecodeError:
            continue
        payload = row.get('payload')
        if row.get('type') == 'send' and isinstance(payload, dict):
            payloads.append(payload)
    return payloads


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        '--input', type=Path,
        default=ROOT / 'analysis/live-slot9-real-commit-20261108-0930.json',
    )
    parser.add_argument(
        '--events', type=Path,
        default=ROOT / 'analysis/live-startup-20261108-092401/events.jsonl',
    )
    parser.add_argument(
        '--output', type=Path,
        default=ROOT / 'analysis/live-slot9-selector-commit-validation.json',
    )
    args = parser.parse_args()

    document = json.loads(args.input.read_text(encoding='utf-8'))
    payloads = load_send_payloads(args.events)
    counts = document.get('counts') or {}
    scene_calls = document.get('sceneCalls') or []
    hover_events = document.get('hoverEvents') or []
    force_events = document.get('forceEvents') or []

    cleanup = next(
        (row for row in scene_calls
         if row.get('selector') == 0
         and row.get('identity') in (0xff, 0xffff)),
        None,
    )
    commit = next(
        (row for row in scene_calls
         if row.get('selector') == 1 and row.get('identity') == 6),
        None,
    )
    hover = next(
        (row for row in hover_events
         if row.get('selectedIndex') == 4
         and (row.get('record4') or {}).get('identity') == 0x1006),
        None,
    )
    row_write = next(
        (row.get('event') for row in force_events
         if row.get('kind') == 'scene-controller-story-row-writer'
         and row.get('event')),
        None,
    )

    commit_time = None
    if commit:
        commit_time = commit.get('monotonicMs', 0) / 1000
    predicate_candidates = [
        row for row in payloads
        if row.get('event') == 'story-eex-opcode'
        and row.get('opcode') == 45
        and row.get('cursorDelta') == 5664
        and commit_time is not None
        and float(row.get('observedAt', 0)) >= commit_time
        and float(row.get('observedAt', 0)) - commit_time < 1.0
    ]
    predicate_cursor = min(
        predicate_candidates,
        key=lambda row: float(row.get('observedAt', 0)) - commit_time,
        default=None,
    )
    predicate_result = next(
        (row for row in payloads
         if row.get('event') == 'story-opcode45-result'
         and row.get('result') == 1
         and predicate_cursor is not None
         and row.get('observedAt') == predicate_cursor.get('observedAt')),
        None,
    )
    predicate_input = next(
        (row for row in payloads
         if row.get('event') == 'story-opcode45'
         and row.get('expected') == 6
         and row.get('row1Value') == 6
         and predicate_cursor is not None
         and row.get('observedAt') == predicate_cursor.get('observedAt')),
        None,
    )
    branch_body = next(
        (row for row in payloads
         if row.get('event') == 'story-eex-opcode'
         and row.get('opcode') == 20
         and row.get('cursorDelta') == 5674
         and predicate_cursor is not None
         and float(row.get('observedAt', 0))
             >= float(predicate_cursor.get('observedAt', 0))),
        None,
    )

    hover_inside = bool(
        hover
        and 376 <= int(hover.get('inputX', -1)) <= 424
        and 232 <= int(hover.get('inputY', -1)) <= 296
    )
    counts_passed = bool(
        counts.get('41a0a4', 0) >= 1
        and counts.get('429d71', 0) >= 1
        and counts.get('42896a', 0) >= 1
        and counts.get('4181dd', 0) == 1
        and counts.get('410077', 0) == 1
    )
    cleanup_passed = bool(
        cleanup and cleanup.get('returnAddress') == '0x29998'
    )
    commit_passed = bool(
        commit and commit.get('returnAddress') == '0x29ad0'
    )
    row_passed = bool(
        row_write
        and row_write.get('rowIndex') == 1
        and row_write.get('sourceValue') == 6
        and row_write.get('rowBefore') == 0xffffffff
        and row_write.get('rowAfter') == 6
        and row_write.get('commonBefore') == row_write.get('commonAfter')
    )
    predicate_passed = bool(predicate_cursor and predicate_input
                            and predicate_result)
    body_passed = branch_body is not None

    result = {
        'scope': 'live slot-9 real scene-object selector commit',
        'input': str(args.input.relative_to(ROOT)).replace('\\', '/'),
        'events': str(args.events.relative_to(ROOT)).replace('\\', '/'),
        'counts': {
            name: counts.get(name, 0)
            for name in ('41a0a4', '429d71', '42896a',
                         '4181dd', '410077')
        },
        'hover': hover,
        'hoverInsideRecord': hover_inside,
        'cleanupCall': cleanup,
        'commitCall': commit,
        'rowWrite': row_write,
        'predicateCursor': predicate_cursor,
        'predicateInput': predicate_input,
        'predicateResult': predicate_result,
        'branchBody': branch_body,
        'checks': {
            'counts': counts_passed,
            'hover': hover_inside,
            'selector0Cleanup': cleanup_passed,
            'selector1Commit': commit_passed,
            'rowWriter': row_passed,
            'predicate': predicate_passed,
            'branchBody': body_passed,
        },
    }
    result['passed'] = all(result['checks'].values())
    args.output.write_text(
        json.dumps(result, indent=2, ensure_ascii=False) + '\n',
        encoding='utf-8',
    )
    print('slot-9 selector commit:', 'passed' if result['passed'] else 'FAILED')
    if not result['passed']:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
