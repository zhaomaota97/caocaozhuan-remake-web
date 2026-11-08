# Compare live unit-info control text with the Web state snapshot.

from __future__ import annotations

import argparse
import json
from pathlib import Path


ROOT=Path(__file__).resolve().parents[1]
DEFAULT_CAPTURE=ROOT/'analysis/live-startup-20261104-073724'
DEFAULT_LAYOUT=ROOT/'test-results/native-unit-info-slot1-layout.json'


def visible_controls(capture:Path)->dict[int,dict[int,dict]]:
    events=capture/'events.jsonl'
    if not events.is_file():
        raise SystemExit(f'missing native event log: {events}')
    pages={}
    for line in events.read_text(encoding='utf-8',errors='replace').splitlines():
        if 'unit-info-page-capture' not in line:
            continue
        event=json.loads(line)
        for state in event['page_states']:
            selected=int(state['selected'])
            pages[selected]={int(control['id']):control
                for control in state['children'] if control.get('visible')}
    missing=set(range(5)).difference(pages)
    if missing:
        raise SystemExit(f'missing native unit-info pages: {sorted(missing)}')
    return pages


def expected_web_text(layout:dict)->dict[int,dict[int,str]]:
    equipment=layout['equipment']
    traits=layout['classTraits']
    common={
        1002:layout['name'],1015:'[ \u6211\u519b ]',
        1016:layout['className'],1017:str(layout['level']),
        1323:'\u73b0\u91d1',
        1074:str(layout['money']),1443:layout['status'],
    }
    pages={page:dict(common) for page in range(5)}
    pages[0][1008]=layout['moveText']
    pages[1].update({
        1391:equipment[0]['name'],1392:str(equipment[0]['level']),
        1418:'Lv',1419:'Exp',1401:equipment[0]['effectText'],
        1394:equipment[1]['name'],1395:str(equipment[1]['level']),
        1420:'Lv',1421:'Exp',1400:equipment[1]['effectText'],
        1397:equipment[2]['name'],1402:equipment[2]['effectText'],
    })
    pages[3].update({
        1018:str(layout['baseStats'][0]),1377:str(layout['baseStats'][1]),
        1009:str(layout['baseStats'][2]),1378:str(layout['baseStats'][3]),
        1379:str(layout['baseStats'][4]),1486:layout['battleSummary'],
    })
    pages[4].update({
        1016:layout['className'],1448:traits['weaponType'],
        1447:traits['armorType'],1140:traits['attackRank'],
        1377:traits['spiritRank'],1009:traits['defenseRank'],
        1378:traits['agilityRank'],1379:traits['luckRank'],
        1380:str(traits['move']),
    })
    return pages


def main()->None:
    parser=argparse.ArgumentParser()
    parser.add_argument('--capture',type=Path,default=DEFAULT_CAPTURE)
    parser.add_argument('--layout',type=Path,default=DEFAULT_LAYOUT)
    parser.add_argument('--report',type=Path,
        default=ROOT/'analysis/native-unit-info-text-diff.json')
    args=parser.parse_args()
    capture=args.capture.resolve()
    layout=json.loads(args.layout.read_text(encoding='utf-8'))
    pages=visible_controls(capture)
    web_by_page=expected_web_text(layout)
    comparisons=[];failures=[]
    for page,controls in sorted(pages.items()):
        for control_id,expected in sorted(web_by_page[page].items()):
            control=controls.get(control_id)
            if control is None or not control.get('text'):
                continue
            row={'page':page,'controlId':control_id,
                'native':control['text'],'web':expected,
                'matches':control['text']==expected}
            comparisons.append(row)
            if not row['matches']:failures.append(row)
    for page,expected in ((3,layout['biography']),
                          (4,layout['classDescription'])):
        control=pages[page].get(1446)
        if control and control.get('text'):
            row={'page':page,'controlId':1446,'native':control['text'],
                'web':expected,'matches':control['text']==expected}
            comparisons.append(row)
            if not row['matches']:failures.append(row)

    report={'capture':str(capture.relative_to(ROOT)).replace('\\','/'),
        'layout':str(args.layout.resolve().relative_to(ROOT)).replace('\\','/'),
        'checked':len(comparisons),'failures':failures,
        'status':'verified' if not failures else 'open',
        'comparisons':comparisons}
    encoded=json.dumps(report,ensure_ascii=False,indent=2)+'\n'
    args.report.parent.mkdir(parents=True,exist_ok=True)
    args.report.write_text(encoded,encoding='utf-8')
    print(encoded,end='')
    if failures:
        raise SystemExit(f'{len(failures)} native/Web unit-info text mismatches')


if __name__=='__main__':main()
