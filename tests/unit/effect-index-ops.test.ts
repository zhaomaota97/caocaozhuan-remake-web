import {expect,it} from 'vitest';
import {
  nativeClearEffectIndex428b22,nativeResolveEffectPosition4289f8,
  nativeResolveEffectType428a69
} from '../../src/native/functions/effectIndexOps';

function tableAndRecords(key=0x1234,type=2){
  const table=Array.from({length:128},()=>({
    bytes:new Uint8Array(0x40)
  }));
  const target={bytes:new Uint8Array(0x40)};
  const view=new DataView(target.bytes.buffer);
  view.setUint16(0x28,0x8000,true);
  view.setUint16(0x3a,key,true);
  view.setUint16(0x2e,type,true);
  view.setUint16(0x1e,11,true);
  view.setUint16(0x20,22,true);
  table[2]=target;
  return {
    table,target,
    host:{
      effectTable:table,
      record:(pointer:number)=>{
        const index=Math.trunc((pointer-0x0049cf68)/0x40);
        return table[index]!;
      }
    }
  };
}

it('resolves 0x4289F8 effect positions',()=>{
  const fixture=tableAndRecords();
  expect(nativeResolveEffectPosition4289f8(
    {bytes:Uint8Array.of(0x34,0x12)},fixture.host
  )).toEqual({x:11,y:22});
});

it('classifies 0x428A69 effect types',()=>{
  for(const [type,expected] of [[0,1],[1,1],[2,3],[3,3],[4,0xff]] as const){
    const fixture=tableAndRecords(0x1234,type);
    expect(nativeResolveEffectType428a69(
      {bytes:Uint8Array.of(0x34,0x12)},fixture.host
    )).toBe(expected);
  }
});

it('clears 0x428B22 effect records and the 0x1000 selection',()=>{
  const fixture=tableAndRecords(0x1000,2);
  const state={effectIndex:2};
  expect(nativeClearEffectIndex428b22(
    0x1000,state,fixture.host
  )).toBe(0);
  expect(new DataView(fixture.target.bytes.buffer).getUint16(0x28,true))
    .toBe(0);
  expect(state.effectIndex).toBe(0xffff);
  expect(nativeClearEffectIndex428b22(
    0x2222,state,fixture.host
  )).toBe(0xffff);
});
