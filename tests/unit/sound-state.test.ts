import {describe,expect,it} from 'vitest';
import {
  NativeMusicState,
  NativeSoundState,nativeDispatchSound,nativeInitializeActiveSoundRecord,
  nativeInitializeIdleSoundRecord,nativePlayMusicTrack,nativePlaySoundAndSetBusy,
  nativePlaySoundWrapper,nativeQueryMusicPlaying,nativeSelectMusicTrack,
  nativeRefreshSoundUi,nativeSetMusicTrack,nativeSoundFile,
  nativeSoundUpdateWrapper,nativeStopMusic,nativeStopSound,
  nativeStopSoundThunk,
  type NativeMusicHost,type NativeSoundHost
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
      play(id,flags){events.push(`play:${id}:${flags}`);return true;},
      wait(ticks){events.push(`wait:${ticks}`);}
    };
    const state=new NativeSoundState(host,{bytes:Uint8Array.of(0,0x10)});
    expect(nativePlaySoundWrapper(state,24,0)).toBeUndefined();
    expect(nativeDispatchSound(state,24,1,0)).toBe(true);
    expect(nativeStopSound(state)).toBeUndefined();
    expect(nativeStopSoundThunk(state)).toBeUndefined();
    expect(events).toEqual([
      'stop','play:24:3','play:24:19','stop','stop'
    ]);
  });

  it('preserves sound ranges, config gates, busy state and native flags',()=>{
    expect(nativeSoundFile(0)).toBe('SE00.WAV');
    expect(nativeSoundFile(42)).toBe('SE42.WAV');
    expect(nativeSoundFile(43)).toBeUndefined();
    expect(nativeSoundFile(100)).toBe('SE_M_00.WAV');
    expect(nativeSoundFile(136)).toBe('SE_M_36.WAV');
    expect(nativeSoundFile(200)).toBe('SE_E_00.WAV');
    expect(nativeSoundFile(208)).toBe('SE_E_08.WAV');
    expect(nativeSoundFile(209)).toBeUndefined();

    const events:string[]=[];
    const host:NativeSoundHost={
      stop(){events.push('stop');},
      play(id,flags){events.push(`play:${id}:${flags}`);return true;},
      wait(ticks){events.push(`wait:${ticks}`);}
    };
    const settings={bytes:Uint8Array.of(0,0)};
    const state=new NativeSoundState(host,settings);
    expect(nativeDispatchSound(state,24,0xffff,0)).toBe(false);
    settings.bytes[0]=0;
    settings.bytes[1]=0x10;
    expect(nativeDispatchSound(state,43,0xffff,0)).toBe(false);
    expect(nativePlaySoundAndSetBusy(state,24)).toBe(true);
    expect(state.busy).toBe(true);
    expect(nativeDispatchSound(state,24,0xffff,0)).toBe(false);
    nativeStopSound(state);
    nativeSoundUpdateWrapper(state,20);
    expect(events).toEqual([
      'stop','play:24:11','stop','play:20:19'
    ]);
  });

  it('preserves the bounded retry loop and 0xFFFF idle write',()=>{
    const events:string[]=[];
    let attempts=0;
    const host:NativeSoundHost={
      stop(){events.push('stop');},
      play(id,flags){
        events.push(`play:${id}:${flags}`);
        attempts++;
        return attempts>=2;
      },
      wait(ticks){events.push(`wait:${ticks}`);}
    };
    const state=new NativeSoundState(host,{bytes:Uint8Array.of(0,0x10)});
    expect(nativeDispatchSound(state,24,2,0)).toBe(true);
    expect(events).toEqual([
      'stop','play:24:19','wait:6',
      'play:24:19','wait:6',
      'play:24:19','wait:6'
    ]);
    expect(state.currentId).toBe(0xffffffff);
  });

  it('preserves the 0x465392 sound-zero UI update',()=>{
    const events:string[]=[];
    const state=new NativeSoundState({
      stop(){events.push('stop');},
      play(id,flags){events.push(`play:${id}:${flags}`);return true;},
      wait(){}
    },{bytes:Uint8Array.of(0,0x10)});
    nativeRefreshSoundUi(state);
    expect(events).toEqual(['play:0:19']);
  });
});

describe('native CD-audio controller',()=>{
  it('writes the common track byte before the music gate and resets state',()=>{
    const events:string[]=[];
    let playing=false;
    const host:NativeMusicHost={
      available:()=>true,
      isPlaying:()=>playing,
      stopMusic(){events.push('stop');playing=false;},
      playTrack(track,mode){
        events.push(`play:${track}:${mode}`);playing=true;return true;
      }
    };
    const settings={bytes:Uint8Array.of(0,0x20,0,0,0xff)};
    const state=new NativeMusicState(host,settings);
    nativeSelectMusicTrack(state,7);
    expect(settings.bytes[4]).toBe(7);
    expect(nativeQueryMusicPlaying(state)).toBe(true);
    expect(nativeSelectMusicTrack(state,7)).toBeUndefined();
    expect(nativeSetMusicTrack(state,22,1)).toBeUndefined();
    expect(settings.bytes[4]).toBe(7);
    settings.bytes[1]=0;
    nativeSetMusicTrack(state,8,1);
    expect(settings.bytes[4]).toBe(8);
    settings.bytes[1]=0x20;
    expect(nativePlayMusicTrack(state,9,1)).toBe(true);
    nativeStopMusic(state);
    expect(state.currentTrack).toBe(0);
    expect(events).toEqual([
      'play:7:1','stop','play:9:1','stop'
    ]);
  });
});
