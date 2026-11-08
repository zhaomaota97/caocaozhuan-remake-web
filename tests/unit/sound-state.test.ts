import {describe,expect,it} from 'vitest';
import {
  NativeMusicState,
  NativeSoundState,nativeDispatchSound,nativeGetCdAudioTrackCount,
  nativeInitializeActiveSoundRecord,nativeInitializeIdleSoundRecord,
  nativeInitializeIdleSoundSystems,nativeInitializeSoundSystems,
  nativePauseCdAudio,nativePlayMusicTrack,nativePlaySoundAndSetBusy,
  nativePlaySoundWrapper,nativeQueryMusicPlaying,nativeReplayPendingSound,
  nativeResumeCdAudio,nativeSelectMusicTrack,nativeRefreshSoundUi,
  nativeRefreshObjectSound,
  nativeSetMusicTrack,nativeSilenceBusySound,nativeSoundFile,
  nativeSoundUpdateWrapper,nativeStopMusic,nativeStopSound,
  nativeStopSoundThunk,nativeTerminateMusic,
  nativeTerminateMusic4743ce,
  type NativeCdAudioDeviceHost,type NativeMusicHost,type NativeSoundHost
} from '../../src/native/functions/sound';
import type {
  NativeThunkDispatchHost
} from '../../src/native/functions/thunks';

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

  it('preserves 0x40205E object sound stop and +0x10 plus 100 playback',()=>{
    const events:string[]=[];
    const state=new NativeSoundState({
      stop(){events.push('stop');},
      play(id,flags){events.push(`play:${id}:${flags}`);return true;},
      wait(){}
    },{bytes:Uint8Array.of(0,0x10)});
    nativeRefreshObjectSound({bytes:Uint8Array.from({length:0x11},(_,i)=>
      i===0x10?5:0
    )},state);
    expect(events).toEqual(['stop','stop','play:105:3']);
  });

  it('preserves the 0x474350 and 0x47438F initialization call order',()=>{
    const calls:string[]=[];
    const host:NativeThunkDispatchHost={call:(address,...args)=>{
      calls.push(`${address}:${args.join(',')}`);
      return 1;
    },appendCallback:(callback)=>{
      calls.push(callback.toString(16));return true;
    }};
    nativeInitializeSoundSystems(host);
    nativeInitializeIdleSoundSystems(host);
    expect(calls).toEqual([
      '474a70:4942264','474380',
      '474ac0:4942256','4743bf'
    ]);
  });

  it('preserves 0x47471E record fields and 0x47473C replay ordering',()=>{
    const events:string[]=[];
    const host:NativeSoundHost={
      stop(){events.push('stop');},
      play(id,flags){events.push(`play:${id}:${flags}`);return true;},
      wait(ticks){events.push(`wait:${ticks}`);}
    };
    const state=new NativeSoundState(host,{bytes:Uint8Array.of(0,0x10)});
    expect(nativeReplayPendingSound(state)).toBe(true);
    expect(events).toEqual([]);

    state.currentId=24;
    state.busy=true;
    nativeSilenceBusySound(state);
    expect(state.currentId).toBe(24);
    expect(state.busy).toBe(true);
    expect(events).toEqual(['stop']);

    expect(nativeReplayPendingSound(state)).toBe(true);
    expect(events).toEqual(['stop','stop','play:24:11']);
    expect(state.currentId).toBe(24);
    expect(state.busy).toBe(true);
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

  it('preserves CD termination before platform teardown',()=>{
    const events:string[]=[];
    const host={
      available:()=>true,
      isPlaying:()=>true,
      stopMusic(){events.push('stop-music');},
      playTrack(){events.push('play-track');return true;},
      terminate(){events.push('terminate');}
    };
    const state=new NativeMusicState(host,{bytes:new Uint8Array(5)});
    state.currentTrack=7;
    nativeTerminateMusic(state,host);
    expect(events).toEqual(['stop-music','terminate']);
    expect(state.currentTrack).toBe(0);
  });

  it('forwards 0x4743CE through the 0x47443F termination chain',()=>{
    const events:string[]=[];
    const host={
      available:()=>true,
      isPlaying:()=>true,
      stopMusic(){events.push('stop');},
      playTrack(){return true;},
      terminate(){events.push('terminate');}
    };
    const state=new NativeMusicState(host,{bytes:new Uint8Array(5)});
    state.currentTrack=9;
    nativeTerminateMusic4743ce(state,host);
    expect(events).toEqual(['stop','terminate']);
    expect(state.currentTrack).toBe(0);
  });

  it('forwards object +0x04 through the three CDAudio wrappers',()=>{
    const calls:string[]=[];
    const record={bytes:new Uint8Array(0x10)};
    new DataView(record.bytes.buffer).setUint32(4,0x12345678,true);
    const host:NativeCdAudioDeviceHost={
      pause:id=>calls.push(`pause:${id}`),
      resume:id=>calls.push(`resume:${id}`),
      trackCount:id=>{calls.push(`tracks:${id}`);return 14;}
    };
    nativePauseCdAudio(record,host);
    nativeResumeCdAudio(record,host);
    nativeGetCdAudioTrackCount(record,host);
    expect(calls).toEqual([
      'pause:305419896','resume:305419896','tracks:305419896'
    ]);
  });
});
