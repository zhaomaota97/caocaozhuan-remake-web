import {describe,expect,it} from 'vitest';
import {
  NativeSoundState,nativeDispatchSound,nativeInitializeActiveSoundRecord,
  nativeInitializeIdleSoundRecord,nativePlaySoundWrapper,nativeStopSound,nativeStopSoundThunk,
  type NativeSoundHost
} from '../../src/native/functions/sound';

describe('native sound record and dispatch',()=>{
  it('initializes both captured sound records at their native offsets',()=>{
    const active={bytes:new Uint8Array(0x24)};
    expect(nativeInitializeActiveSoundRecord(active)).toBe(active);
    const activeView=new DataView(active.bytes.buffer);
    expect(activeView.getUint32(0,true)).toBe(1);
    expect(activeView.getUint32(4,true)).toBe(0xffffffff);
    expect(active.bytes[8]).toBe(0x44);
    expect(activeView.getUint32(0x0c,true)).toBe(0);
    expect(activeView.getUint32(0x10,true)).toBe(0);
    expect(activeView.getUint16(0x20,true)).toBe(0xffff);
    const idle={bytes:new Uint8Array(0x24)};
    nativeInitializeIdleSoundRecord(idle);
    const idleView=new DataView(idle.bytes.buffer);
    expect(idleView.getUint32(0,true)).toBe(0xffffffff);
    expect(idleView.getUint32(4,true)).toBe(0);
  });

  it('routes dispatch and both stop functions through one state machine',()=>{
    const events:string[]=[];
    const host:NativeSoundHost={
      stop(){events.push('stop');},
      playNoStop(id){events.push(`nostop:${id}`);return true;},
      play(id){events.push(`play:${id}`);return true;},
      wait(ticks){events.push(`wait:${ticks}`);}
    };
    const state=new NativeSoundState(host);
    expect(nativePlaySoundWrapper(state,24,0)).toBe(true);
    expect(nativeDispatchSound(state,24,1,0)).toBe(true);
    expect(nativeStopSound(state)).toBeUndefined();
    expect(nativeStopSoundThunk(state)).toBeUndefined();
    expect(events).toEqual(['stop','play:24','nostop:24','stop','stop']);
  });
});
