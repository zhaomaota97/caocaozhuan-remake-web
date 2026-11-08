"""Match native unit-action blit buffers to raw animation resource frames."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path


ROOT=Path(__file__).resolve().parents[1]


def fnv1a(data:bytes)->int:
    value=0x811c9dc5
    for byte in data:
        value^=byte
        value=(value*0x01000193)&0xffffffff
    return value


def rows(path:Path):
    for line in path.read_text(encoding='utf-8',errors='replace').splitlines():
        try:row=json.loads(line)
        except json.JSONDecodeError:continue
        yield row.get('payload',row)


def frames(kind:str,path:Path,width:int,height:int):
    data=path.read_bytes()
    size=width*height
    result=[]
    for frame in range(len(data)//size):
        source=data[frame*size:(frame+1)*size]
        mirrored=b''.join(
            source[row*width:(row+1)*width][::-1]
            for row in range(height)
        )
        for pixels,is_mirrored in ((source,False),(mirrored,True)):
            result.append({
                'digest':fnv1a(pixels),
                'kind':kind,'resource':path.stem,'frame':frame,
                'mirrored':is_mirrored,
                'sha256':hashlib.sha256(pixels).hexdigest()
            })
    return result


def main()->None:
    parser=argparse.ArgumentParser()
    parser.add_argument('capture',type=Path)
    parser.add_argument('--art',type=int,default=135)
    parser.add_argument('--report',type=Path)
    args=parser.parse_args()
    capture=args.capture.resolve()
    events=list(rows(capture/'events.jsonl'))
    starts=[r for r in events if r.get('event')=='invoke-unit-action-start']
    returns=[r for r in events if r.get('event')=='invoke-unit-action-return']
    resources={}
    for kind,width,height in (('Unit_spc',48,48),('Unit_mov',48,48),('Unit_atk',64,64)):
        path=ROOT/f'public/assets/native-extracted/{kind}/resource_{args.art:04d}.bin'
        if path.is_file():
            for match in frames(kind,path,width,height):
                digest=match.pop('digest')
                resources.setdefault(digest,[]).append(match)
    actions=[]
    for occurrence,start_row in enumerate(starts):
        action=int(start_row['action'])
        unit_id=start_row.get('unitId')
        direction=start_row.get('direction')
        start=float(start_row['observedAt'])
        end=next((float(row['observedAt']) for row in returns
            if row.get('unitId')==unit_id and row.get('action')==action
            and row.get('direction')==direction
            and float(row.get('observedAt',0))>=start),start+10)
        frame_events=[r for r in events
            if r.get('event')=='native-unit-action-frame'
            and start<=r.get('observedAt',0)<=end
            and r.get('surfaceOffset') is not None]
        matches=[]
        action_source_index=0
        source_rows=[]
        for row in events:
            if row.get('event')=='native-unit-action-frame' and row.get('hash') is not None:
                source_rows.append(row)
            elif row.get('event')=='native-unit-action-blit-source':
                source_rows.append(row)
        for row in source_rows:
            if not(start<=row.get('observedAt',0)<=end):continue
            backtrace=row.get('backtrace') or []
            # 0x45137C drains through 0x51739. Map refreshes triggered by the
            # surrounding action loop drain through 0x378F and previously
            # leaked unrelated scene pixels into the report. The action-loop
            # 0x4036F9 inner redraw also reaches 0x51739, but returns through
            # the scene draw at 0x3EC16; direct action draws return to the
            # 0x45778F switch body itself.
            if (row.get('event')=='native-unit-action-blit-source'
                    and backtrace and '0x51739' not in backtrace):continue
            if backtrace and len(backtrace)>3 and backtrace[3]=='0x3ec16':
                continue
            source_frame=min(frame_events,key=lambda candidate:
                abs(candidate.get('observedAt',0)-row.get('observedAt',0)),
                default=None)
            if source_frame and abs(
                source_frame.get('observedAt',0)-row.get('observedAt',0)
            )>0.08:source_frame=None
            found=resources.get(row.get('hash'),[])
            for match in found:
                matches.append({
                    'x':row.get('x'),'y':row.get('y'),
                    'width':row.get('width'),'height':row.get('height'),
                    'sourceIndex':action_source_index,
                    'surfaceOffset':source_frame.get('surfaceOffset')
                        if source_frame else None,
                    **match,
                })
            action_source_index+=1
        actions.append({
            'occurrence':occurrence,'unitId':unit_id,'action':action,
            'direction':direction,'matches':matches
        })
    report={'capture':str(capture),'art':args.art,'actions':actions}
    print(json.dumps(report,indent=2)+'\n',end='')
    target=args.report or capture/'native-unit-action-source-matches.json'
    target.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')


if __name__=='__main__':main()
