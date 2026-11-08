import {describe,expect,it} from 'vitest';
import {createNativeEffectObjectRuntime}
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
});
