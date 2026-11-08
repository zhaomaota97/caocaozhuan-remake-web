# Reject the premature campaign player boundary that precedes deployment.
from __future__ import annotations

import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SUCCESS = ROOT / 'analysis/live-startup-20261108-102149'
PREMATURE = ROOT / 'analysis/live-startup-20261108-173036'
REPORT = ROOT / 'analysis/campaign-player-readiness-gate-validation.json'
ACTOR_SIZE = 0x24
ACTOR_COUNT = 0x73


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def pending_scenario_rows(data: bytes) -> list[dict[str, int]]:
    if len(data) != ACTOR_SIZE * ACTOR_COUNT:
        raise ValueError(f'unexpected actor table size: {len(data)}')
    rows: list[dict[str, int]] = []
    for slot in range(ACTOR_COUNT):
        row = data[slot * ACTOR_SIZE:(slot + 1) * ACTOR_SIZE]
        hp = int.from_bytes(row[0x10:0x14], 'little')
        if row[0x0C] != 1 or hp <= 0:
            continue
        rows.append({
            'slot': slot,
            'identity': int.from_bytes(row[0:4], 'little') & 0xFFF,
            'x': row[6],
            'y': row[7],
            'hp': hp,
            'actionMode': row[0x0E],
        })
    return rows


def ready_actor_table(capture: Path) -> bytes:
    table = None
    with (capture / 'events.jsonl').open(encoding='utf-8') as events:
        for line in events:
            event = json.loads(line)
            payload = event.get('payload', event)
            if payload.get('event') != 'campaign-player-ready':
                continue
            table = payload.get('actorTable')
    if not table:
        raise ValueError(
            f'campaign-player-ready actor table missing in {capture}'
        )
    return bytes.fromhex(table)


def control_window_summary(capture: Path) -> dict[str, int]:
    toolbar_turn_rows = 0
    non_toolbar_rows = 0
    with (capture / 'events.jsonl').open(encoding='utf-8') as events:
        for line in events:
            event = json.loads(line)
            payload = event.get('payload', event)
            if payload.get('event') != 'controls':
                continue
            controls = payload.get('controls', [])
            toolbar = any(
                row.get('kind') == 'ToolbarWindow32'
                and row.get('visible')
                for row in controls
            )
            turn = any(
                row.get('kind') == 'HexTurnName'
                and row.get('visible')
                for row in controls
            )
            if toolbar and turn:
                toolbar_turn_rows += 1
            elif not toolbar:
                non_toolbar_rows += 1
    return {
        'toolbarTurnRows': toolbar_turn_rows,
        'nonToolbarRows': non_toolbar_rows,
    }


def main() -> None:
    success = ready_actor_table(SUCCESS)
    premature = ready_actor_table(PREMATURE)
    success_pending = pending_scenario_rows(success)
    premature_pending = pending_scenario_rows(premature)
    if success_pending:
        raise SystemExit(
            'successful player boundary still contains status-one actors: '
            f'{success_pending}'
        )
    if not premature_pending:
        raise SystemExit(
            'premature capture no longer reproduces pending deployment rows'
        )
    if (SUCCESS / 'load-slot6-snapshot-loaded-actors.bin').read_bytes() != (
            PREMATURE / 'load-slot6-snapshot-loaded-actors.bin').read_bytes():
        raise SystemExit('the two captures did not start from identical actors')
    success_windows = control_window_summary(SUCCESS)
    premature_windows = control_window_summary(PREMATURE)
    if (min(success_windows.values()) < 2
            or min(premature_windows.values()) < 2):
        raise SystemExit('expected alternating toolbar and child window controls')
    report = {
        'completionClaim': False,
        'predicate': 'status[+0x0C] == 1 and HP[+0x10] > 0',
        'success': {
            'capture': str(SUCCESS.relative_to(ROOT)),
            'readyActorSha256': digest(success),
            'controlWindows': success_windows,
            'pendingScenarioRows': success_pending,
            'accepted': True,
        },
        'premature': {
            'capture': str(PREMATURE.relative_to(ROOT)),
            'readyActorSha256': digest(premature),
            'controlWindows': premature_windows,
            'pendingScenarioRows': premature_pending,
            'accepted': False,
        },
        'loadedActorTablesIdentical': True,
        'readinessWindowIsolation': 'visible ToolbarWindow32 only',
        'passed': True,
    }
    REPORT.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    print(
        'Campaign player readiness gate: '
        f'success pending={len(success_pending)}, '
        f'premature pending={len(premature_pending)}, report={REPORT}'
    )


if __name__ == '__main__':
    main()
