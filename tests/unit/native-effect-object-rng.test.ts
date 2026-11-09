import {describe,expect,it} from 'vitest';
import {advanceNativeEffectSequences,createNativeEffectObjectRuntime}
  from '../../src/host/nativeEffectObjectBind';
import {NativeGameRng} from '../../src/native/functions/rng';
import {NativeMemory} from '../../src/native/memory';

describe('native effect-object RNG binding',()=>{
  it('uses the live 0x48ECD4 RNG instance supplied by the session',()=>{
    const rng=new NativeGameRng(0x12345678);
    const runtime=createNativeEffectObjectRuntime({
      effectTable:[],memory:new NativeMemory(0x00400000,0x00100000),
      pmapObject:new Uint8Array(0),width:20,height:20,rng
    });
    expect(runtime.state.rng).toBe(rng);
    expect(runtime.state.rng.draw()).toBe(2929);
    expect(rng.state).toBe(0x0b719151);
  });

  it('releases active non-state-two records in the 0x429C95 branch',()=>{
    const bytes=new Uint8Array(0x40);
    const view=new DataView(bytes.buffer);
    view.setUint16(0x28,0x8000,true);
    view.setUint16(0x30,5,true);
    view.setUint16(0x3c,2,true);
    const directionFlags={value:0xffffffff};
    const results=advanceNativeEffectSequences({
      effectTable:[{bytes}],
      memory:new NativeMemory(0x00400000,0x00100000),
      pmapObject:new Uint8Array(0),width:20,height:20,
      rng:new NativeGameRng(1),pathArena:new Uint8Array(0x100),
      directionFlags
    });
    expect(results).toEqual([{
      index:0,status:0,released:true,pathBit:2
    }]);
    expect(view.getUint16(0x30,true)).toBe(4);
    expect(view.getUint16(0x3c,true)).toBe(0xffff);
    expect(directionFlags.value&4).toBe(0);
  });
});
