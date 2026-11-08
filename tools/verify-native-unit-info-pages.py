"""Verify the live resource-166 page-switch evidence captured by the observer."""
from __future__ import annotations

import argparse
import json
from pathlib import Path


ROOT=Path(__file__).resolve().parents[1]
PAGE_RESOURCES=[178,179,200,205,284]
PAGE_NAMES=[f'native-unit-info-page-dialog-{index}.png' for index in range(5)]


def load_page_event(capture:Path)->dict:
    events=capture/'events.jsonl'
    if not events.exists():
        raise FileNotFoundError(events)
    for line in events.read_text(encoding='utf-8').splitlines():
        try:
            row=json.loads(line)
        except json.JSONDecodeError:
            continue
        if row.get('event')=='unit-info-page-capture':
            return row
    raise RuntimeError('unit-info-page-capture event is missing')


def relative_rect(rect:list[int],origin:list[int])->list[int]:
    return [
        rect[0]-origin[0],rect[1]-origin[1],
        rect[2]-rect[0],rect[3]-rect[1]
    ]


def main()->None:
    parser=argparse.ArgumentParser()
    parser.add_argument(
        'capture',type=Path,
        help='analysis/live-startup-* directory containing events.jsonl'
    )
    args=parser.parse_args()
    capture=args.capture.resolve()
    page_event=load_page_event(capture)

    errors=[]
    captures=page_event.get('captures',[])
    if captures!=PAGE_NAMES:
        errors.append(f'capture names {captures!r} != {PAGE_NAMES!r}')
    states=page_event.get('page_states',[])
    if len(states)!=5:
        errors.append(f'page state count {len(states)} != 5')
        states=states[:5]

    templates=json.loads(
        (ROOT/'data/mappings/native-ui-templates.json').read_text(
            encoding='utf-8'
        )
    )
    dialogs={
        row['resourceId']:row for row in templates['dialogs']
        if row.get('resourceId') in PAGE_RESOURCES
    }

    for index,(state,resource_id) in enumerate(zip(states,PAGE_RESOURCES)):
        if state.get('selected')!=index or state.get('current')!=index:
            errors.append(
                f'page {index}: selected/current {state.get("selected")}/'
                f'{state.get("current")}'
            )
        children=state.get('children',[])
        page_windows=[
            child for child in children
            if child.get('visible') and child.get('class')=='#32770'
        ]
        if not page_windows:
            errors.append(f'page {index}: visible child dialog is missing')
            continue
        page_rect=page_windows[0]['rect']
        if relative_rect(page_rect,page_rect) != [0,0,144,231]:
            errors.append(f'page {index}: child size is not 144x231')

        visible={}
        for child in children:
            control_id=child.get('id')
            if not child.get('visible') or control_id in (-1,0,65535):
                continue
            visible.setdefault(control_id,[]).append(child)

        for control in dialogs[resource_id]['controls']:
            control_id=control['id']
            expected=control.get('nativeRectPixels')
            if control_id in (-1,65535,4294967295) or not expected:
                continue
            found=visible.get(control_id)
            if not found:
                errors.append(
                    f'page {index} resource {resource_id}: control '
                    f'{control_id} is not visible'
                )
                continue
            actual=relative_rect(found[0]['rect'],page_rect[:2])
            if resource_id==179 and control_id in (1410,1411,1412):
                expected=[expected[0],expected[1],34,34]
            elif resource_id==284 and control.get('nativeResolvedRectPixels'):
                expected=control['nativeResolvedRectPixels']
            if actual!=expected:
                errors.append(
                    f'page {index} resource {resource_id}: control '
                    f'{control_id} {actual} != {expected}'
                )

    if errors:
        for error in errors:
            print(f'ERROR: {error}')
        raise SystemExit(1)
    print(
        'Verified 5 native unit-info page switches, 144x231 child geometry '
        'and all uniquely identifiable control rectangles.'
    )


if __name__=='__main__':
    main()
