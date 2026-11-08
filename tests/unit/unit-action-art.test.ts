import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {nativeUnitActionFrameSpec}
  from '../../src/native/functions/unitActionArt';
import {
  nativeAttackAtlasFrameOffset,nativeAttackBankSelection
} from '../../src/native/functions/animation';

function fnv1a(value:Uint8Array):number{
  let hash=0x811c9dc5;
  for(const byte of value){
    hash^=byte;
    hash=Math.imul(hash,0x01000193)>>>0;
  }
  return hash;
}

function actionSourceHash(
  action:number,offset:number,callIndex=0
):number{
  const spec=nativeUnitActionFrameSpec(action,offset,callIndex);
  if(!spec)throw new Error(`Missing action ${action} offset ${offset}`);
  const folder={spc:'Unit_spc',mov:'Unit_mov',atk:'Unit_atk'}[spec.kind];
  const side=spec.kind==='atk'?64:48;
  const raw=readFileSync(
    `public/assets/native-extracted/${folder}/resource_0135.bin`
  );
  const size=side*side;
  const source=raw.subarray(spec.frame*size,(spec.frame+1)*size);
  if(!spec.mirrored)return fnv1a(source);
  const mirrored=new Uint8Array(size);
  for(let row=0;row<side;row++){
    for(let column=0;column<side;column++){
      mirrored[row*side+column]=source[row*side+side-1-column]!;
    }
  }
  return fnv1a(mirrored);
}

describe('native unit action art mapping',()=>{
  it('maps captured Unit_spc action frames',()=>{
    expect(nativeUnitActionFrameSpec(1,0x4000)).toEqual(
      {kind:'spc',frame:4}
    );
    expect([0,1,2,3].map(direction=>
      nativeUnitActionFrameSpec(2,0x4000,0,direction)
    )).toEqual([
      {kind:'spc',frame:1,mirrored:false},
      {kind:'spc',frame:2,mirrored:true},
      {kind:'spc',frame:0,mirrored:false},
      {kind:'spc',frame:2,mirrored:false}
    ]);
    expect(nativeUnitActionFrameSpec(3,0x4000)).toEqual(
      {kind:'spc',frame:3}
    );
    expect(nativeUnitActionFrameSpec(10,0x4000)).toEqual(
      {kind:'spc',frame:3}
    );
  });

  it('preserves the 0x45778F action-2 east-facing mirror transform',()=>{
    expect(nativeUnitActionFrameSpec(2,0)).toEqual({
      kind:'spc',frame:1,mirrored:false
    });
    expect(nativeUnitActionFrameSpec(2,0,0,1)).toMatchObject({
      kind:'spc',frame:2,mirrored:true
    });
  });

  it('maps captured Unit_mov action frames',()=>{
    expect(nativeUnitActionFrameSpec(4,0x4000)).toEqual(
      {kind:'mov',frame:9}
    );
    expect(nativeUnitActionFrameSpec(8,0)).toEqual(
      {kind:'mov',frame:4,mirrored:true}
    );
    expect(nativeUnitActionFrameSpec(8,0x900)).toEqual(
      {kind:'mov',frame:5,mirrored:true}
    );
    expect(nativeUnitActionFrameSpec(8,0x1200)).toEqual(
      {kind:'mov',frame:4,mirrored:false}
    );
    expect(nativeUnitActionFrameSpec(8,0x1b00)).toEqual(
      {kind:'mov',frame:5,mirrored:false}
    );
    expect([
      nativeUnitActionFrameSpec(8,0,8),
      nativeUnitActionFrameSpec(8,0x900,9),
      nativeUnitActionFrameSpec(8,0x1200,12),
      nativeUnitActionFrameSpec(8,0x1b00,13)
    ]).toEqual([
      {kind:'mov',frame:2,mirrored:false},
      {kind:'mov',frame:3,mirrored:false},
      {kind:'mov',frame:0,mirrored:false},
      {kind:'mov',frame:1,mirrored:false}
    ]);
    expect(nativeUnitActionFrameSpec(9,0x4000)).toEqual(
      {kind:'mov',frame:9}
    );
    expect(nativeUnitActionFrameSpec(9,0x4900)).toEqual(
      {kind:'mov',frame:10}
    );
  });

  it('maps captured Unit_atk action frames',()=>{
    expect(nativeUnitActionFrameSpec(5,0)).toEqual(
      {kind:'atk',frame:0}
    );
    for(let frame=0;frame<4;frame++){
      expect(nativeUnitActionFrameSpec(6,frame*0x1000)).toEqual(
        {kind:'atk',frame}
      );
      expect(nativeUnitActionFrameSpec(7,frame*0x1000)).toEqual(
        {kind:'atk',frame}
      );
    }
  });

  it('maps the captured composed action 11 and 12 surfaces',()=>{
    expect([
      nativeUnitActionFrameSpec(11,0),
      nativeUnitActionFrameSpec(11,0x1000),
      nativeUnitActionFrameSpec(11,0x2000),
      nativeUnitActionFrameSpec(11,0x3000),
      nativeUnitActionFrameSpec(11,0x4000)
    ]).toEqual([
      {kind:'mov',frame:6,mirrored:false},
      {kind:'mov',frame:8,mirrored:false},
      {kind:'mov',frame:7,mirrored:false},
      {kind:'mov',frame:8,mirrored:true},
      {kind:'spc',frame:4,mirrored:false}
    ]);
    expect([
      nativeUnitActionFrameSpec(12,0),
      nativeUnitActionFrameSpec(12,0x1000),
      nativeUnitActionFrameSpec(12,0x2000),
      nativeUnitActionFrameSpec(12,0x3000)
    ]).toEqual([
      {kind:'mov',frame:6,mirrored:false},
      {kind:'mov',frame:8,mirrored:false},
      {kind:'mov',frame:7,mirrored:false},
      {kind:'mov',frame:8,mirrored:true}
    ]);
  });

  it('matches the captured native action source-buffer hashes',()=>{
    expect([0,0x900,0x1200,0x1b00].map(offset=>
      actionSourceHash(8,offset)
    )).toEqual([
      0x5999fc0e,0x11ca598c,0x2aee8c3c,0x5d08ed22
    ]);
    expect([0,0x900,0x1200,0x1b00].map((offset,index)=>
      actionSourceHash(8,offset,8+index)
    )).toEqual([
      0x157c9244,0x437dde54,0x9e831245,0x9a4fec30
    ]);
    expect([0,0x1000,0x2000,0x3000,0x4000].map(offset=>
      actionSourceHash(11,offset)
    )).toEqual([
      0xeedfb61c,0x8ed7cf3d,0xe8d61710,0xb961fa61,0x1e99c176
    ]);
    expect([0,0x1000,0x2000,0x3000].map(offset=>
      actionSourceHash(12,offset)
    )).toEqual([
      0xeedfb61c,0x8ed7cf3d,0xe8d61710,0xb961fa61
    ]);
  });

  it('matches unit 33 action 5/6 complete native blit buffers',()=>{
    const raw=readFileSync(
      'public/assets/native-extracted/Unit_atk/resource_0126.bin'
    );
    const bank=nativeAttackBankSelection(126,3).bank;
    const action5=readFileSync(
      'analysis/live-startup-20261103-121730/'
      +'native-unit-action-blit-33-5-0081.bin'
    );
    expect(action5).toEqual(raw.subarray(
      nativeAttackAtlasFrameOffset(bank,0),
      nativeAttackAtlasFrameOffset(bank,0)+0x1000
    ));
    for(let frame=0;frame<4;frame++){
      const captured=readFileSync(
        'analysis/live-startup-20261103-122618/'
        +`native-unit-action-blit-33-6-${String(81+frame).padStart(4,'0')}.bin`
      );
      expect(captured).toEqual(raw.subarray(
        nativeAttackAtlasFrameOffset(bank,frame),
        nativeAttackAtlasFrameOffset(bank,frame)+0x1000
      ));
    }
  });
});
