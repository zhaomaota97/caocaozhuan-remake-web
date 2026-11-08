#!/usr/bin/env python3
'''Verify native action-menu commands and post-command controller state.'''

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


def unwrap(event: dict[str, Any]) -> dict[str, Any]:
    payload = event.get('payload')
    return payload if isinstance(payload, dict) else event


def verify(trace: Path) -> dict[str, Any]:
    opened = command = snapshot = command_dialogs = None
    returns: dict[str, list[int]] = {}
    enters: set[str] = set()
    dialog_resources: list[int] = []
    with trace.open(encoding='utf-8') as source:
        for line in source:
            if not line.strip():
                continue
            event = unwrap(json.loads(line))
            kind = event.get('event')
            if kind == 'action-menu-opened' and opened is None:
                opened = event
            elif kind == 'action-menu-command' and command is None:
                command = event
            elif kind == 'action-menu-command-snapshot' and snapshot is None:
                snapshot = event
            elif kind == 'action-menu-command-dialogs' and command_dialogs is None:
                command_dialogs = event.get('dialogs') or []
            elif kind == 'native-action-path-return':
                returns.setdefault(str(event.get('label')), []).append(
                    int(event.get('value', -1))
                )
            elif kind == 'native-action-path-enter':
                enters.add(str(event.get('label')))
                if event.get('label') == '46d098':
                    dialog_resources.append(int(str(event.get('arg0')), 0))

    if opened is None or command is None or snapshot is None:
        raise AssertionError('native action-menu command trace is incomplete')
    window = opened.get('window') or {}
    if window.get('class_name') != '#32770':
        raise AssertionError('resource 279 was not a native dialog')
    if window.get('capture', [None, None])[:2] != [83, 116]:
        raise AssertionError('native action-menu client is not 83x116')
    command_id = int(command.get('command', -1))
    if command_id not in (1287, 1288, 1291) or not command.get('queued'):
        raise AssertionError('unsupported native action-menu command trace')
    if 1 not in returns.get('43d538', []):
        raise AssertionError('0x43D538 did not return success')
    if '43dde3' not in enters:
        raise AssertionError('0x43DDE3 was not entered')
    if command_id == 1291 and 1 not in returns.get('43dde3', []):
        raise AssertionError('0x43DDE3 did not return success after Wait')
    if command_id == 1287 and '43dde3' in returns:
        raise AssertionError('Attack command left the target-selection loop')
    strategy_dialog = None
    if command_id == 1288:
        if 0x11A not in dialog_resources:
            raise AssertionError('Strategy command did not open resource 282')
        if '43dde3' in returns:
            raise AssertionError('Strategy command left the selection loop')
        strategy_dialogs=[
            dialog for dialog in (command_dialogs or [])
            if {1313,1380,1485,1002}.issubset({
                control.get('id')
                for control in dialog.get('controls',[])
            })
        ]
        if len(strategy_dialogs)!=1:
            raise AssertionError('Strategy popup control tree is missing')
        strategy_dialog=strategy_dialogs[0]
        if strategy_dialog.get('rect') != [413,447,661,605]:
            raise AssertionError('Strategy popup window rectangle changed')
        if strategy_dialog.get('capture', [None, None])[:2] != [242,152]:
            raise AssertionError('Strategy popup client is not 242x152')
        strategy_list=next(
            control for control in strategy_dialog.get('controls',[])
            if control.get('id')==1313
        )
        selected_item=strategy_list.get('selectedItem')
        focused_item=strategy_list.get('focusedItem')
        if selected_item==0xffffffff:
            selected_item=-1
        if focused_item==0xffffffff:
            focused_item=-1
        if selected_item != -1:
            raise AssertionError('Strategy list must open without a selected row')
        if focused_item != -1:
            raise AssertionError('Strategy list must open without a focused row')
        if strategy_list.get('itemStates') != [0]:
            raise AssertionError('Strategy row zero must not carry LVIS state bits')
    if snapshot.get('command_state') != 0:
        raise AssertionError('command state did not return to zero')

    actor = bytes.fromhex(snapshot['actor0'])
    if len(actor) != 0x24:
        raise AssertionError('actor snapshot is truncated')
    expected_flags = 6 if command_id == 1291 else 4
    if actor[0x0c] != 2 or actor[0x0d] != expected_flags:
        raise AssertionError(
            f'command {command_id} did not preserve status 2 and flags '
            f'{expected_flags}'
        )

    prefix = f'action-menu-command-{command_id}-'
    for suffix in (
        'snapshot-actors.bin', 'snapshot-state.bin', 'snapshot-roster.bin'
    ):
        artifact = trace.parent / f'{prefix}{suffix}'
        if not artifact.exists():
            raise AssertionError(f'missing command snapshot {artifact.name}')

    return {
        'trace': str(trace),
        'menuWindow': window,
        'command': command_id,
        'actionControllerReturn': {
            1287: 'pending-target-selection',
            1288: 'pending-strategy-selection',
            1291: 1,
        }[command_id],
        'commandState': snapshot.get('command_state'),
        'actorStatusClass': actor[0x0c],
        'actorFlags': actor[0x0d],
        'rngState': snapshot.get('rng_state'),
        'dialogResources': dialog_resources,
        'strategyDialog': strategy_dialog,
        'strategyListViewState': {
            'selectedItem': selected_item,
            'focusedItem': focused_item,
            'itemStates': strategy_list.get('itemStates'),
        } if command_id == 1288 else None,
        'snapshots': [
            f'{prefix}{suffix}' for suffix in (
                'snapshot-actors.bin', 'snapshot-state.bin',
                'snapshot-roster.bin'
            )
        ],
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        'trace',
        nargs='?',
        default='analysis/live-startup-20261028-193539/events.jsonl',
    )
    parser.add_argument('--output')
    args = parser.parse_args()
    result = verify(Path(args.trace))
    text = json.dumps(result, ensure_ascii=False, indent=2) + '\n'
    if args.output:
        Path(args.output).write_text(text, encoding='utf-8')
    print(text, end='')


if __name__ == '__main__':
    main()
