'''Verify live slot 8 resumes a battle without indirect story render entry.'''
from __future__ import annotations
import argparse,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
HOOKS=('40b913','4298b6','429908','4299bd','4181dd','4182a4','429733',
       '427ff2','427a94','428160','4281b3','427f8e')

def rows(path:Path)->list[dict]:
    out=[]
    for line in (path/'events.jsonl').read_text(encoding='utf-8').splitlines():
        try: item=json.loads(line)
        except json.JSONDecodeError: continue
        payload=item.get('payload',item)
        if isinstance(payload,dict): out.append(payload)
    return out

def main()->None:
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--observation',type=Path,
        default=ROOT/'analysis/live-slot8-render-entry-early-observation.json')
    parser.add_argument('--evidence',type=Path,
        default=ROOT/'analysis/live-startup-20261108-032641')
    parser.add_argument('--output',type=Path,
        default=ROOT/'analysis/live-slot8-direct-battle-resume-validation.json')
    args=parser.parse_args()
    observation=json.loads(args.observation.read_text(encoding='utf-8'))
    late=json.loads((ROOT/'analysis/live-slot8-render-entry-observation.json')
                    .read_text(encoding='utf-8'))
    events=rows(args.evidence)
    counts=observation.get('counts') or {}
    late_counts=late.get('counts') or {}
    load=next((row for row in events if row.get('event')=='complete-load-runtime'
               and row.get('slot')==8),None)
    s31=next((row for row in events if row.get('event')=='file-open'
              and str(row.get('path','')).upper().endswith('S_31.EEX')),None)
    story=[row.get('path') for row in events if row.get('event')=='file-open'
           and str(row.get('path','')).upper().endswith('.EEX')
           and Path(str(row.get('path',''))).name.upper().startswith('R_')]
    result={
      'scope':'live slot-8 direct battle resume boundary',
      'observation':args.observation.resolve().relative_to(ROOT).as_posix(),
      'evidence':args.evidence.resolve().relative_to(ROOT).as_posix(),
      'counts':counts,
      'lateCounts':late_counts,
      'renderTraceZero':(
        all(counts.get(name,0)==0 for name in HOOKS)
        and all(late_counts.get(name,0)==0 for name in HOOKS)),
      'load':load,
      'loadPassed':bool(load and (load.get('result') or {}).get('mode')==3
                        and (load.get('result') or {}).get('map')==31),
      's31Open':s31,
      'storyOpens':story,
      'directResumePassed':bool(s31) and not story,
    }
    result['passed']=(result['renderTraceZero'] and result['loadPassed']
                      and result['directResumePassed'])
    args.output.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    print('live slot-8 direct battle resume:',
          'passed' if result['passed'] else 'FAILED')
    if not result['passed']: raise SystemExit(1)

if __name__=='__main__': main()
