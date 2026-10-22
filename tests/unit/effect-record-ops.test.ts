import {expect,it} from 'vitest';
import {
  nativeAdjustEffectBounds4281c7,nativeInitializeEffectRecord428c1e
} from '../../src/native/functions/effectRecordOps';

it('adjusts 0x4281C7 effect position by direction and footprint',()=>{
  const position={x:10,y:10};
  expect(nativeAdjustEffectBounds4281c7(
    position,2,3,1,{dimension:(kind)=>kind===2?20:20}
  )).toBe(1);
  expect(position).toEqual({x:11,y:10});
  expect(nativeAdjustEffectBounds4281c7(
    {x:0,y:0},4,4,3,{dimension:(kind)=>kind===2?10:10}
  )).toBe(0);
});

it('initializes all 0x428C1E effect record fields in order',()=>{
  const record={bytes:new Uint8Array(0x40)};
  const terrain=new Uint8Array(0x100);
  terrain[9*9+1]=7;
  const state={effectIndex:0xffff};
  const address=0x0049cf68+5*0x40;
  expect(nativeInitializeEffectRecord428c1e(
    0x1000,2,3,4,5,6,7,8,9,record,state,{
      recordAddress:()=>address,
      terrainTable:terrain
    }
  )).toBe(5);
  const view=new DataView(record.bytes.buffer);
  expect([
    view.getUint16(0x1e,true),view.getUint16(0x20,true),
    view.getUint16(0x22,true),view.getUint16(0x24,true),
    view.getUint16(0x28,true),view.getUint16(0x2a,true),
    view.getUint16(0x2c,true),view.getUint16(0x2e,true),
    view.getUint16(0x30,true)
  ]).toEqual([
    0xffff,0xffff,0xffff,0xffff,1,7,9,9,4
  ]);
  expect(view.getUint32(0x34,true)).toBe(0x0048b920+9*9);
  expect(state.effectIndex).toBe(5);
});

it('stores a roster effect index for a non-pointer identity',()=>{
  const record={bytes:new Uint8Array(0x40)};
  const state={effectIndex:0xffff};
  nativeInitializeEffectRecord428c1e(
    0x2000,0,0,0,0,0,0,0,0,record,state,{
      recordAddress:()=>0x0049cf68+7*0x40,
      terrainTable:new Uint8Array(0x100)
    }
  );
  expect(state.effectIndex).toBe(0xffff);
});
