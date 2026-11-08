import {describe,expect,it} from 'vitest';
import {
  nativeApplyCheckerboardMask430948,
  nativeBeginBattleOpening433310,
  nativeResetBattleOpening43327a
} from '../../src/native/functions/battleOpeningState';

describe('native battle opening state',()=>{
  it('applies the 0x430948 checkerboard without changing transparent pixels',()=>{
    const pixels=Uint8Array.of(0,1,2,3,4,5);
    nativeApplyCheckerboardMask430948(pixels,3,2,0,9);
    expect(Array.from(pixels)).toEqual([0,1,9,3,9,5]);
    nativeApplyCheckerboardMask430948(pixels,3,2,1,9);
    expect(Array.from(pixels)).toEqual([0,1,0,3,0,5]);
  });

  it('resets the eight opening records and runs 0x433310',()=>{
    const state={
      bytes:new Uint8Array(0x6c).fill(0xaa),
      interruptFlag:7
    };
    const calls:string[]=[];
    expect(nativeBeginBattleOpening433310(state,{
      call:(address:string)=>{
        calls.push(address);return 0;
      }
    })).toBe(0);
    const view=new DataView(state.bytes.buffer);
    expect(Array.from({length:8},(_,index)=>
      [view.getInt32(index*12,true),view.getInt32(index*12+4,true)]
    )).toEqual(Array.from({length:8},()=>[0xffff,0]));
    expect(view.getInt32(0x60,true)).toBe(8);
    expect(view.getInt32(0x64,true)).toBe(0x170);
    expect(view.getInt32(0x68,true)).toBe(1);
    expect(calls).toEqual(['40bc37','40bba8']);
  });

  it('preserves the direct 0x43327A reset entry',()=>{
    const state={bytes:new Uint8Array(0x6c),interruptFlag:3};
    nativeResetBattleOpening43327a(state);
    expect(state.interruptFlag).toBe(0);
  });
});
