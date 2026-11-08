'''Validate native duplicate-identity resolution through 0x42896A.'''

from __future__ import annotations

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        '--input', type=Path,
        default=ROOT / 'analysis/live-slot9-duplicate-identity-20261108-0950.json',
    )
    parser.add_argument(
        '--output', type=Path,
        default=ROOT / 'analysis/live-slot9-duplicate-identity-validation.json',
    )
    parser.add_argument(
        '--case', choices=('active', 'inactive'), default='active',
        help='whether the earlier duplicate remains active',
    )
    args = parser.parse_args()
    args.input = args.input.resolve()
    args.output = args.output.resolve()
    document = json.loads(args.input.read_text(encoding='utf-8'))
    counts = document.get('counts') or {}
    calls = document.get('sceneCalls') or []
    hover = next(
        (row for row in document.get('hoverEvents') or []
         if row.get('inputX') == 448 and row.get('inputY') == 240),
        None,
    )
    candidates = [
        row for row in document.get('hoverProbeEvents') or []
        if row.get('kind') == 'candidate' and row.get('identity') == 0x1006
    ]
    commit = next(
        (row for row in calls
         if row.get('selector') == 1 and row.get('identity') == 6),
        None,
    )
    row_writes = [
        row.get('event') for row in document.get('forceEvents') or []
        if row.get('kind') == 'scene-controller-story-row-writer'
        and row.get('event')
    ]
    row_write = row_writes[0] if row_writes else None
    click = document.get('clickResult') or {}
    target = click.get('target') or {}
    expected_index = 4 if args.case == 'active' else 5
    inactive_override = document.get('overrideFlagsResult') or {}
    checks = {
        'clickedLaterObject': bool(
            target.get('index') == 5
            and target.get('identity') == 0x1006
            and target.get('screenX') == 424
            and target.get('screenY') == 208
        ),
        'duplicateCandidates': bool(
            len(candidates) >= 2
            and {row.get('screenX') for row in candidates}
            >= {376, 424}
        ),
        'firstActiveIndex': bool(
            hover
            and hover.get('selectedIndex') == expected_index
            and hover.get('expectedIndex') == expected_index
        ),
        'inactiveEarlierRecord': bool(
            args.case == 'active'
            or (
                inactive_override.get('index') == 4
                and inactive_override.get('flagsAfter') == 1
                and any(
                    row.get('identity') == 0x1006
                    and row.get('flags') == 1
                    and row.get('screenX') == 376
                    for row in candidates
                )
            )
        ),
        'commit': bool(commit and commit.get('returnAddress') == '0x29ad0'),
        'rowWriter': bool(
            row_write
            and row_write.get('rowIndex') == 1
            and row_write.get('sourceValue') == 6
            and row_write.get('rowBefore') == 0xffffffff
            and row_write.get('rowAfter') == 6
        ),
        'hooks': bool(
            counts.get('429d71', 0) >= 1
            and counts.get('42896a', 0) >= 1
            and counts.get('4181dd', 0) == 1
            and counts.get('410077', 0) == 1
        ),
    }
    result = {
        'scope': 'live slot-9 duplicate identity resolution',
        'case': args.case,
        'expectedSelectedIndex': expected_index,
        'input': str(args.input.relative_to(ROOT)).replace('\\', '/'),
        'clickTarget': target,
        'hover': hover,
        'duplicateCandidates': candidates,
        'commit': commit,
        'rowWrite': row_write,
        'checks': checks,
        'passed': all(checks.values()),
    }
    args.output.write_text(
        json.dumps(result, indent=2, ensure_ascii=False) + '\n',
        encoding='utf-8',
    )
    print(
        'slot-9 duplicate identity:',
        'passed' if result['passed'] else 'FAILED',
    )
    if not result['passed']:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
