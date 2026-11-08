import {defineNativeFunction} from '../registry';
import {
  nativeThunk47435f,nativeThunk47436e,nativeThunk47439e,nativeThunk4743ad,
  type NativeThunkDispatchHost
} from './thunks';

export const NATIVE_SOUND_NONE=0xffffffff;

export interface NativeSoundHost {
  stop():void;
  play(id:number,flags:number):boolean;
  wait(ticks:number):void;
}

export interface NativeSoundRecord {
  bytes:Uint8Array;
}

export interface NativeAudioSettings {
  bytes:Uint8Array;
}

function readAudioU16(settings:NativeAudioSettings,offset=0):number{
  if(offset+2>settings.bytes.length){
    throw new RangeError('Native audio settings record is truncated');
  }
  return settings.bytes[offset]!|(settings.bytes[offset+1]!<<8);
}

function readAudioU32(record:NativeAudioSettings,offset:number):number{
  if(offset<0||offset+4>record.bytes.length){
    throw new RangeError('Native audio record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

function writeAudioU8(
  settings:NativeAudioSettings,offset:number,value:number
):void{
  if(offset>=settings.bytes.length){
    throw new RangeError('Native audio settings record is truncated');
  }
  settings.bytes[offset]=value&255;
}

/** File selector embedded in 0x474777. */
export function nativeSoundFile(id:number):string|undefined{
  const value=id|0;
  if(value>=0&&value<=42)return`SE${String(value).padStart(2,'0')}.WAV`;
  if(value>=100&&value<=136){
    return`SE_M_${String(value-100).padStart(2,'0')}.WAV`;
  }
  if(value>=200&&value<=208){
    return`SE_E_${String(value-200).padStart(2,'0')}.WAV`;
  }
  return undefined;
}

function writeSoundU8(record:NativeSoundRecord,offset:number,value:number){
  if(offset>=record.bytes.length)throw new RangeError('Native sound record is truncated');
  record.bytes[offset]=value&255;
}

function writeSoundU32(record:NativeSoundRecord,offset:number,value:number){
  if(offset+4>record.bytes.length)throw new RangeError('Native sound record is truncated');
  for(let index=0;index<4;index++)record.bytes[offset+index]=value>>>(index*8);
}

function writeSoundU16(record:NativeSoundRecord,offset:number,value:number){
  writeSoundU8(record,offset,value);
  writeSoundU8(record,offset+1,value>>>8);
}

/** Original 0x474A70 active sound-record initializer. */
export const nativeInitializeActiveSoundRecord=defineNativeFunction(
  {address:'0x00474A70',name:'FUN_00474a70',evidence:'docs/native-main/pseudocode/00474a70.c'},
  (record:NativeSoundRecord):NativeSoundRecord=>{
    writeSoundU32(record,0,1);
    writeSoundU32(record,4,0xffffffff);
    writeSoundU8(record,8,0x44);
    writeSoundU32(record,0x0c,0);
    writeSoundU32(record,0x10,0);
    writeSoundU16(record,0x20,0xffff);
    return record;
  }
);

/** Original 0x474AC0 idle sound-record initializer. */
export const nativeInitializeIdleSoundRecord=defineNativeFunction(
  {address:'0x00474AC0',name:'FUN_00474ac0',evidence:'docs/native-main/pseudocode/00474ac0.c'},
  (record:NativeSoundRecord):NativeSoundRecord=>{
    writeSoundU32(record,0,0xffffffff);
    writeSoundU32(record,4,0);
    return record;
  }
);

export class NativeSoundState {
  currentId=NATIVE_SOUND_NONE;
  busy=false;
  private countFlag=0;
  constructor(
    private readonly host:NativeSoundHost,
    private readonly settings:NativeAudioSettings
  ){}

  /** Original 0x47467A wrapper: mode is 1 or 0xffff. */
  playWrapper(id:number,force=false):boolean{return this.play(id,force?0xffff:1);}

  /** Original 0x474777 control flow and state writes. */
  play(id:number,mode:number,retry=0):boolean{
    if((readAudioU16(this.settings)&0x1000)===0)return false;
    if(this.busy)return false;
    if(nativeSoundFile(id)===undefined)return false;
    if(mode===1){
      if(this.currentId===id||retry!==0){
        return this.host.play(id,0x13);
      }
      this.stop();this.currentId=id;return this.host.play(id,3);
    }
    if(mode===0xffff){this.stop();this.currentId=id;return this.host.play(id,3);}
    this.stop();this.currentId=id;
    if(mode===0)return this.host.play(id,0x0b);
    this.countFlag=0;
    do{
      if(this.host.play(id,0x13))this.countFlag++;
      this.host.wait(6);
    }while(this.countFlag<mode);
    this.currentId=NATIVE_SOUND_NONE;
    return true;
  }

  /** Original 0x474652. */
  stop():void{
    this.host.stop();
    this.currentId=NATIVE_SOUND_NONE;
    this.busy=false;
    this.countFlag=0;
  }

  /** Original 0x47471E conditional platform stop without record writes. */
  silenceIfBusy():void{
    if(this.busy)this.host.stop();
  }
}

/** Original 0x47467A force/retry flag adapter. */
export const nativePlaySoundWrapper=defineNativeFunction(
  {address:'0x0047467A',name:'FUN_0047467a',evidence:'docs/native-main/pseudocode/0047467a.c'},
  (state:NativeSoundState,id:number,force:number):void=>{
    state.play(id,force!==0?0xffff:1);
  }
);

/** Original 0x474777 sound dispatch over the single-channel state machine. */
export const nativeDispatchSound=defineNativeFunction(
  {address:'0x00474777',name:'FUN_00474777',evidence:'docs/native-main/pseudocode/00474777.c'},
  (state:NativeSoundState,id:number,mode:number,retry:number):boolean=>
    state.play(id,mode,retry)
);

/** Original 0x4746AD update wrapper; bit 1 always forces NOSTOP semantics. */
export const nativeSoundUpdateWrapper=defineNativeFunction(
  {
    address:'0x004746AD',
    name:'OnUpdateCharBold',
    evidence:'docs/native-main/pseudocode/004746ad.c'
  },
  (state:NativeSoundState,id:number):void=>{
    nativeDispatchSound(state,id,1,1);
  }
);

/** Original 0x465392 update the shared sound object with sound id zero. */
export const nativeRefreshSoundUi=defineNativeFunction(
  {
    address:'0x00465392',name:'FUN_00465392',
    evidence:'docs/native-main/pseudocode/00465392.c'
  },
  (state:NativeSoundState):void=>{
    nativeSoundUpdateWrapper(state,0);
  }
);

/** Original 0x4746CA starts a sound and marks the native record busy. */
export const nativePlaySoundAndSetBusy=defineNativeFunction(
  {
    address:'0x004746CA',
    name:'FUN_004746ca',
    evidence:'docs/native-main/pseudocode/004746ca.c'
  },
  (state:NativeSoundState,id:number):boolean=>{
    const played=nativeDispatchSound(state,id,0,0);
    if(played)state.busy=true;
    return played;
  }
);

/** Original 0x4746FF mode-forwarding wrapper. */
export const nativePlaySoundModeWrapper=defineNativeFunction(
  {
    address:'0x004746FF',
    name:'FUN_004746ff',
    evidence:'docs/native-main/pseudocode/004746ff.c'
  },
  (state:NativeSoundState,id:number,mode:number):void=>{
    nativeDispatchSound(state,id,mode,0);
  }
);

/** Original 0x474652 sound stop wrapper. */
export const nativeStopSound=defineNativeFunction(
  {address:'0x00474652',name:'FUN_00474652',evidence:'docs/native-main/pseudocode/00474652.c'},
  (state:NativeSoundState):void=>state.stop()
);

/** Original 0x47463F stop thunk. */
export const nativeStopSoundThunk=defineNativeFunction(
  {address:'0x0047463F',name:'FUN_0047463f',evidence:'docs/native-main/pseudocode/0047463f.c'},
  (state:NativeSoundState):void=>nativeStopSound(state)
);

/**
 * Original 0x40205E object sound refresh. It stops the shared sound state,
 * then starts sound id `record +0x10 + 100` with force flag one.
 */
export const nativeRefreshObjectSound=defineNativeFunction(
  {
    address:'0x0040205E',
    name:'FUN_0040205e',
    evidence:'docs/native-main/pseudocode/0040205e.c'
  },
  (record:{bytes:Uint8Array},state:NativeSoundState):void=>{
    if(record.bytes.length<=0x10){
      throw new RangeError('Native object sound record is truncated');
    }
    nativeStopSound(state);
    nativePlaySoundWrapper(
      state,(record.bytes[0x10]??0)+100,1
    );
  }
);

/** Original 0x474350 active sound-record initialization and callback entry. */
export const nativeInitializeSoundSystems=defineNativeFunction(
  {
    address:'0x00474350',
    name:'FUN_00474350',
    evidence:'docs/native-main/pseudocode/00474350.c'
  },
  (host:NativeThunkDispatchHost):void=>{
    nativeThunk47435f(host);
    nativeThunk47436e(host);
  }
);

/** Original 0x47438F idle sound-record initialization and callback entry. */
export const nativeInitializeIdleSoundSystems=defineNativeFunction(
  {
    address:'0x0047438F',
    name:'FUN_0047438f',
    evidence:'docs/native-main/pseudocode/0047438f.c'
  },
  (host:NativeThunkDispatchHost):void=>{
    nativeThunk47439e(host);
    nativeThunk4743ad(host);
  }
);

/** Original 0x47471E conditional stop of the active platform sound. */
export const nativeSilenceBusySound=defineNativeFunction(
  {
    address:'0x0047471E',
    name:'FUN_0047471e',
    evidence:'docs/native-main/pseudocode/0047471e.c'
  },
  (state:NativeSoundState):void=>state.silenceIfBusy()
);

/** Original 0x47473C replay of the pending native sound id. */
export const nativeReplayPendingSound=defineNativeFunction(
  {
    address:'0x0047473C',
    name:'FUN_0047473c',
    evidence:'docs/native-main/pseudocode/0047473c.c'
  },
  (state:NativeSoundState):boolean=>{
    if(!state.busy||state.currentId===NATIVE_SOUND_NONE)return true;
    state.busy=false;
    return nativePlaySoundAndSetBusy(state,state.currentId);
  }
);

/** Original 0x474A07 script sound dispatch. */
export const nativeScriptSoundCommand=defineNativeFunction(
  {
    address:'0x00474A07',
    name:'FUN_00474a07',
    evidence:'docs/native-main/pseudocode/00474a07.c'
  },
  (state:NativeSoundState,id:number,mode:number):void=>{
    if(mode===0){
      nativeStopSound(state);
      nativePlaySoundAndSetBusy(state,id);
      return;
    }
    if(mode===0xff){
      nativeStopSound(state);
      return;
    }
    if(mode===1){
      nativePlaySoundWrapper(state,id,1);
      return;
    }
    nativePlaySoundModeWrapper(state,id,mode);
  }
);

export interface NativeMusicHost {
  available():boolean;
  isPlaying():boolean;
  stopMusic():void;
  playTrack(track:number,mode:number):boolean;
}

export class NativeMusicState {
  currentTrack=0;
  constructor(
    private readonly host:NativeMusicHost,
    private readonly settings:NativeAudioSettings
  ){}

  /** Original 0x4745B1, including the pre-gate common-record write. */
  setTrack(track:number,mode=1):void{
    const value=track>>>0;
    if(value>=0x16)return;
    writeAudioU8(this.settings,4,value);
    if((readAudioU16(this.settings)&0x2000)===0)return;
    this.play(value,mode);
  }

  /** Original 0x474458 after the CD drive-letter gate. */
  play(track:number,mode:number):boolean{
    if(!this.host.available())return false;
    if(this.host.isPlaying()){
      if(this.currentTrack===track)return true;
      this.stop();
    }
    if(!this.host.playTrack(track,mode))return false;
    this.currentTrack=track;
    return true;
  }

  /** Original 0x4744D4. */
  stop():void{
    this.host.stopMusic();
    this.currentTrack=0;
  }

  /** Original 0x474531 query over the CD-audio host. */
  isPlaying():boolean{
    return this.host.isPlaying();
  }
}

/** Original 0x47443F CD-audio stop followed by platform termination. */
export interface NativeCdAudioTerminateHost {
  terminate():void;
}

export const nativeTerminateMusic=defineNativeFunction(
  {
    address:'0x0047443F',
    name:'FUN_0047443f',
    evidence:'docs/native-main/pseudocode/0047443f.c'
  },
  (state:NativeMusicState,host:NativeCdAudioTerminateHost):void=>{
    nativeStopMusic(state);
    host.terminate();
  }
);

/** Original 0x4743CE forwarding termination wrapper. */
export const nativeTerminateMusic4743ce=defineNativeFunction(
  {
    address:'0x004743CE',
    name:'FUN_004743ce',
    evidence:'docs/native-main/pseudocode/004743ce.c'
  },
  (
    state:NativeMusicState,host:NativeCdAudioTerminateHost
  ):void=>nativeTerminateMusic(state,host)
);

export interface NativeCdAudioDeviceRecord extends NativeAudioSettings {}

export interface NativeCdAudioDeviceHost {
  pause(deviceId:number):void;
  resume(deviceId:number):void;
  trackCount(deviceId:number):number;
}

/** Original 0x4744FB CDAudioPause forwarding over object field +0x04. */
export const nativePauseCdAudio=defineNativeFunction(
  {
    address:'0x004744FB',
    name:'FUN_004744fb',
    evidence:'docs/native-main/pseudocode/004744fb.c'
  },
  (record:NativeCdAudioDeviceRecord,host:NativeCdAudioDeviceHost):void=>{
    host.pause(readAudioU32(record,4));
  }
);

/** Original 0x474516 CDAudioResume forwarding over object field +0x04. */
export const nativeResumeCdAudio=defineNativeFunction(
  {
    address:'0x00474516',
    name:'FUN_00474516',
    evidence:'docs/native-main/pseudocode/00474516.c'
  },
  (record:NativeCdAudioDeviceRecord,host:NativeCdAudioDeviceHost):void=>{
    host.resume(readAudioU32(record,4));
  }
);

/** Original 0x474596 CDAudioGetNumTracks forwarding over object field +0x04. */
export const nativeGetCdAudioTrackCount=defineNativeFunction(
  {
    address:'0x00474596',
    name:'FUN_00474596',
    evidence:'docs/native-main/pseudocode/00474596.c'
  },
  (record:NativeCdAudioDeviceRecord,host:NativeCdAudioDeviceHost):void=>{
    host.trackCount(readAudioU32(record,4));
  }
);

/** Original 0x474531 CD-audio playback query. */
export const nativeQueryMusicPlaying=defineNativeFunction(
  {
    address:'0x00474531',
    name:'FUN_00474531',
    evidence:'docs/native-main/pseudocode/00474531.c'
  },
  (state:NativeMusicState):boolean=>state.isPlaying()
);

/** Original 0x4744D4 CD-audio stop and current-track reset. */
export const nativeStopMusic=defineNativeFunction(
  {
    address:'0x004744D4',
    name:'FUN_004744d4',
    evidence:'docs/native-main/pseudocode/004744d4.c'
  },
  (state:NativeMusicState):void=>state.stop()
);

/** Original 0x474458 CD-audio track controller. */
export const nativePlayMusicTrack=defineNativeFunction(
  {
    address:'0x00474458',
    name:'FUN_00474458',
    evidence:'docs/native-main/pseudocode/00474458.c'
  },
  (state:NativeMusicState,track:number,mode:number):boolean=>
    state.play(track,mode)
);

/** Original 0x4745B1 music-selection gate and common-record write. */
export const nativeSetMusicTrack=defineNativeFunction(
  {
    address:'0x004745B1',
    name:'FUN_004745b1',
    evidence:'docs/native-main/pseudocode/004745b1.c'
  },
  (state:NativeMusicState,track:number,mode:number):void=>{
    state.setTrack(track,mode);
  }
);

/** Original 0x4745FE one-shot music selection wrapper. */
export const nativeSelectMusicTrack=defineNativeFunction(
  {
    address:'0x004745FE',
    name:'FUN_004745fe',
    evidence:'docs/native-main/pseudocode/004745fe.c'
  },
  (state:NativeMusicState,track:number):void=>{
    nativeSetMusicTrack(state,track,1);
  }
);

/** Original 0x43F38B movement sound selector. */
export const nativeMovementSound=defineNativeFunction(
  {address:'0x0043F38B',name:'FUN_0043F38B',evidence:'data/mappings/movement-sounds.json'},
  (movementType:number,terrain:number):number|undefined=>{
    if(movementType===20)return undefined;
    switch(terrain){
      case 2:return 27;
      case 7:return 26;
      case 9:
      case 13:return 29;
      case 10:return 28;
      default:
        switch(movementType){
          case 0:
          case 3:
          case 4:
          case 11:
          case 13:return 24;
          case 5:
          case 21:
          case 22:return 25;
          default:return 23;
        }
    }
  }
);

