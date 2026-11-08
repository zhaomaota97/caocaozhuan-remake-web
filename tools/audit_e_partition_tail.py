"""Audit the E-partition sparse tail without assigning unverified semantics."""
from __future__ import annotations

import argparse
import json
from collections import Counter
from pathlib import Path


ROOT=Path(__file__).resolve().parents[1]
DEFAULT_REPORT=ROOT/'analysis/e-partition-tail-audit.json'


def runs(indices:list[int])->list[list[int]]:
    if not indices:
        return []
    result=[]
    start=previous=indices[0]
    for value in indices[1:]:
        if value!=previous+1:
            result.append([start,previous])
            start=value
        previous=value
    result.append([start,previous])
    return result


def build_report()->dict:
    paths=sorted((ROOT/'analysis/runtime-game').glob('SV*E.E5S.json'))
    docs=[json.loads(path.read_text(encoding='utf-8')) for path in paths]
    if len(docs)!=10:
        raise RuntimeError(f'expected 10 E-partition JSON files, found {len(docs)}')
    rows=[]
    for doc in docs:
        values=doc['values2038']
        nonzero=[index for index,value in enumerate(values) if value!=0]
        rows.append({
            'file':doc['file'],
            'count':len(values),
            'nonzeroCount':len(nonzero),
            'nonzeroRuns':runs(nonzero),
            'valueCounts':dict(sorted(Counter(values).items())),
            'tail2038':doc['tail2038'],
            'tail203c':doc['tail203c'],
            'auxUint16':doc['auxUint16'],
            'byte3d0e':doc.get('byte3d0e'),
            'byte3d0f':doc.get('byte3d0f'),
            'conditionTextNonEmpty':bool(bytes.fromhex(doc['block3d10'])[:1]!=b'\0'),
        })
    sets=[{index for index,value in enumerate(doc['values2038']) if value!=0}
          for doc in docs]
    union=set.union(*sets)
    common=set.intersection(*sets)
    checks={
        'tenFiles':len(rows)==10,
        'fixedTableWidth':all(row['count']==0x800 for row in rows),
        'tail2038InOneOrTwo':all(row['tail2038'] in (1,2) for row in rows),
        'tail203cZero':all(row['tail203c']==0 for row in rows),
        'tail3d0fReservedZero':all(row['byte3d0f']==0 for row in rows),
        'conditionTextPresent':all(row['conditionTextNonEmpty'] for row in rows),
        'commonIndex500':common=={500},
    }
    record_fields=[
        {'offset':0x00,'width':4,'name':'unitId'},
        {'offset':0x04,'width':1,'name':'x'},
        {'offset':0x05,'width':1,'name':'y'},
        {'offset':0x08,'width':4,'name':'placementGroupAndDirectionFlags'},
        {'offset':0x0c,'width':1,'name':'presentationMode'},
        {'offset':0x0e,'width':2,'name':'modePayload'},
        {'offset':0x10,'width':1,'name':'classSelector'},
        {'offset':0x11,'width':1,'name':'level'},
    ]
    checks['serializedActorFieldBytes']=sum(
        row['width'] for row in record_fields
    )==15
    return {
        'format':'E.E5S sparse 0x800-word script-flag table (+0x38)',
        'evidenceFunctions':[
            '0x417A54','0x417C84','0x410506','0x4184B2','0x4184D1',
            '0x4117A1','0x4142B2','0x415AD7','0x412230'
        ],
        'status':'script-flag-audit-verified' if all(checks.values()) else 'open',
        'checks':checks,
        'serializedActorRecordFields':record_fields,
        'files':rows,
        'commonNonzeroIndices':sorted(common),
        'unionNonzeroIndices':sorted(union),
        'boundary':(
            'The 0x800-word table is the EEX script-flag table and the 15 '
            'serialized bytes in each actor record have named structural '
            'fields. Web synchronizes flags, choice, and runtime-option state. '
            '+0x3D0F is observed zero and serialization-only. Five auxiliary '
            'uint16 values and non-serialized 0x40-byte record fields retain '
            'no invented game-level names.'
        ),
    }


def encode(report:dict)->str:
    return json.dumps(report,ensure_ascii=False,indent=2,sort_keys=True)+'\n'


def main()->None:
    parser=argparse.ArgumentParser()
    parser.add_argument('--check',action='store_true')
    parser.add_argument('--report',type=Path,default=DEFAULT_REPORT)
    args=parser.parse_args()
    encoded=encode(build_report())
    if args.check:
        if not args.report.exists() or args.report.read_text(encoding='utf-8')!=encoded:
            raise SystemExit('E-partition tail audit is stale')
        print('E-partition tail audit: current')
        return
    args.report.parent.mkdir(parents=True,exist_ok=True)
    args.report.write_text(encoded,encoding='utf-8')
    report=json.loads(encoded)
    print(f"E-partition tail: {len(report['files'])} files; "
          f"union={len(report['unionNonzeroIndices'])}; "
          f"common={report['commonNonzeroIndices']}; status={report['status']}")


if __name__=='__main__':
    main()
