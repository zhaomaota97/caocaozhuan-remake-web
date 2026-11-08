#!/usr/bin/env python3
'''Verify a fresh-game native pointer run reaches the action-menu oracle.'''

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
from typing import Any

from PIL import Image


def unwrap(event: dict[str, Any]) -> dict[str, Any]:
    payload = event.get('payload')
    return payload if isinstance(payload, dict) else event


def read_events(path: Path) -> list[dict[str, Any]]:
    with path.open(encoding='utf-8') as source:
        return [unwrap(json.loads(line)) for line in source if line.strip()]


def last_event(events: list[dict[str, Any]], kind: str) -> dict[str, Any]:
    for event in reversed(events):
        if event.get('event') == kind:
            return event
    raise AssertionError(f'missing event: {kind}')


def verify(trace: Path, actor_oracle: Path) -> dict[str, Any]:
    events = read_events(trace)
    selected = last_event(events, 'new-game-player-selected')
    selection_gate = next(
        (event for event in reversed(events)
         if event.get('event') == 'new-game-selection-gate'),
        None,
    )
    if int(selected.get('clickAttempts', 0)) != 1:
        raise AssertionError('fresh-game pointer oracle must use one click')
    if int(str(selected.get('inputWindow', 0)), 0) == 0:
        raise AssertionError('selection was not sent to the native input window')
    point = selected.get('point') or {}
    if int(point.get('slot', -1)) != 16 or int(point.get('status', -1)) != 2:
        raise AssertionError('selected native actor is not fresh-game slot 16')
    if [int(point.get('x', -1)), int(point.get('y', -1))] != [8, 5]:
        raise AssertionError('fresh-game slot 16 is not settled at (8,5)')

    actor_table = bytes.fromhex(str(
        selected.get('actorTable', selected.get('actor_table', ''))
    ))
    if len(actor_table) != 0x73 * 0x24:
        raise AssertionError('selected event does not contain the native actor table')
    actor = actor_table[16 * 0x24:17 * 0x24]
    if int.from_bytes(actor[0:4], 'little') & 0xfff != 3:
        raise AssertionError('selected actor slot does not contain unit 3')
    if [actor[6], actor[7], actor[0x0c]] != [8, 5, 2]:
        raise AssertionError('selected actor record is not settled slot 16')
    oracle_table = actor_oracle.read_bytes()
    if len(oracle_table) != 0x73 * 0x24:
        raise AssertionError('actor oracle is not a 115 x 36-byte native table')
    if selection_gate is None:
        raise AssertionError('fresh-game selection gate was not recorded')
    gate_table = bytes.fromhex(str(selection_gate.get('actorTable', '')))
    comparable_table = (
        gate_table if len(gate_table) == 0x73 * 0x24 else actor_table
    )
    if len(comparable_table) != 0x73 * 0x24:
        raise AssertionError('no native actor table available for comparison')
    for slot in (15, 16, 17):
        start = slot * 0x24
        if (comparable_table[start:start + 0x24]
                != oracle_table[start:start + 0x24]):
            raise AssertionError(
                f'player roster slot {slot} differs from the settled oracle'
            )
    final_ready = last_event(events, 'new-game-player-final-ready')
    if selection_gate is not None:
        if (selection_gate.get('actionMenu') or {}).get('visible'):
            raise AssertionError('resource-279 menu existed before selection')
        if selection_gate.get('actorTableMatchesOracle') is not True:
            raise AssertionError('selection gate did not match the settled actor table')
        if float(selection_gate['observedAt']) < float(final_ready['observedAt']):
            raise AssertionError('selection gate ran before the final player snapshot')

    action_entries = [
        event for event in events
        if event.get('event') == 'native-action-path-enter'
    ]
    if any(
        float(event['observedAt']) <= float(final_ready['observedAt'])
        for event in action_entries
    ):
        raise AssertionError('native action path ran before explicit unit selection')
    labels = {str(event.get('label')) for event in action_entries}
    required = {'45bba0', '45bc05', '46d098'}
    if not required.issubset(labels):
        raise AssertionError(f'native action-menu path missing: {required-labels}')
    resource = [
        event for event in action_entries
        if event.get('label') == '46d098'
    ][-1]
    if int(str(resource.get('arg0')), 0) != 0x117:
        raise AssertionError('native action menu did not request resource 0x117')

    menu_controls = None
    for event in events:
        ids = {
            int(control.get('id', -1))
            for control in event.get('controls', [])
        }
        if {1287, 1288, 1289, 1291}.issubset(ids):
            menu_controls = event
    if menu_controls is None:
        raise AssertionError('resource-279 action controls were not observed')
    pre_selection_menu_controls = [
        event for event in events
        if float(event.get('observedAt', 0)) <= float(selected['observedAt'])
        and {1287, 1288, 1289, 1291}.issubset({
            int(control.get('id', -1)) for control in event.get('controls', [])
        })
    ]
    if pre_selection_menu_controls:
        raise AssertionError('resource-279 controls existed before explicit selection')
    control_map = {
        int(control.get('id', -1)): control
        for control in menu_controls.get('controls', [])
    }
    for control_id in (1287, 1288, 1289, 1291, 2):
        control = control_map.get(control_id)
        if control is None or not control.get('visible'):
            raise AssertionError(f'action-menu control {control_id} is not visible')
    parent = int(menu_controls['parent'])
    menu_window = None
    for event in reversed(events):
        if event.get('event') != 'windows':
            continue
        candidates = event.get('windows', [])
        menu_window = next(
            (row for row in candidates if int(row.get('hwnd', 0)) == parent),
            None,
        )
        if menu_window is not None:
            break
    if menu_window is None or menu_window.get('class_name') != '#32770':
        raise AssertionError('resource 279 is not a native #32770 dialog')
    rect = menu_window.get('rect') or []
    if len(rect) != 4 or [rect[2]-rect[0], rect[3]-rect[1]] != [89, 122]:
        raise AssertionError(f'resource 279 outer geometry changed: {rect}')

    capture_name = 'window-{}-2.png'.format(menu_controls['seconds'])
    capture_path = trace.parent / capture_name
    if not capture_path.exists():
        raise AssertionError(f'missing resource-279 capture: {capture_name}')
    with Image.open(capture_path) as image:
        if image.size != (89, 122):
            raise AssertionError(f'resource-279 capture is {image.size}, not 89x122')

    transitions = [
        event for event in events
        if event.get('event') == 'battle-phase-transition'
    ]
    if not any(int(event.get('enemy', -1)) == 0 for event in transitions):
        raise AssertionError('player phase transition is missing')

    return {
        'trace': str(trace),
        'selectedSlot': point.get('slot'),
        'selectedCell': [point.get('x'), point.get('y')],
        'selectedStatus': point.get('status'),
        'inputWindow': selected.get('inputWindow'),
        'clickAttempts': selected.get('clickAttempts'),
        'selectionGateObserved': selection_gate is not None,
        'selectionGateObservedAt': (selection_gate.get('observedAt')
                                    if selection_gate is not None else None),
        'actorOracleMatched': True,
        'actorOracle': str(actor_oracle),
        'selectedActorTableSha256': hashlib.sha256(actor_table).hexdigest(),
        'actionMenuResource': 0x117,
        'actionMenuOuterSize': [89, 122],
        'actionMenuWindowRect': rect,
        'actionMenuControlCount': len(control_map),
        'actionMenuControls': [1287, 1288, 1289, 1291],
        'controllerEvidence': sorted(required),
        'capture': capture_name,
        'phaseTransitions': transitions,
        'scope': (
            'Fresh S00 native pointer selection from the settled player phase '
            'through the resource-279 action menu. This verifies the host probe '
            'and menu boundary; it does not replace later target/menu actions.'
        ),
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        'trace',
        nargs='?',
        default='analysis/live-startup-20261030-215024/events.jsonl',
    )
    parser.add_argument(
        '--actor-oracle',
        default=(
            'analysis/live-startup-20261030-211552/'
            'settled-fresh-player-actor-records.bin'
        ),
    )
    parser.add_argument(
        '--expect-invalid',
        action='store_true',
        help='record the expected rejection of a revoked pointer trace',
    )
    parser.add_argument(
        '--scan-analysis',
        help='audit every live-startup events.jsonl that contains a selection',
    )
    parser.add_argument('--output')
    args = parser.parse_args()
    if args.scan_analysis:
        traces=[]
        for trace in sorted(Path(args.scan_analysis).glob(
                'live-startup-*/events.jsonl'
        )):
            if 'new-game-player-selected' not in trace.read_text(
                    encoding='utf-8'):
                continue
            try:
                verified=verify(trace, Path(args.actor_oracle))
                traces.append({
                    'trace': str(trace),
                    'valid': True,
                    'selectedCell': verified.get('selectedCell'),
                })
            except AssertionError as error:
                traces.append({
                    'trace': str(trace),
                    'valid': False,
                    'rejection': str(error),
                })
        result={
            'traceCount': len(traces),
            'passingCount': sum(row['valid'] for row in traces),
            'traces': traces,
        }
        text=json.dumps(result, ensure_ascii=False, indent=2) + chr(10)
        if args.output:
            Path(args.output).write_text(text, encoding='utf-8')
        print(text, end='')
        return
    try:
        result = verify(Path(args.trace), Path(args.actor_oracle))
    except AssertionError as error:
        if not args.expect_invalid:
            raise
        result = {
            'trace': str(Path(args.trace)),
            'valid': False,
            'expectedInvalid': True,
            'rejection': str(error),
        }
    text = json.dumps(result, ensure_ascii=False, indent=2) + chr(10)
    if args.output:
        Path(args.output).write_text(text, encoding='utf-8')
    print(text, end='')


if __name__ == '__main__':
    main()
