import {defineNativeFunction} from '../registry';

export const NATIVE_SOUND_NONE=0xffffffff;

export interface NativeSoundHost {
  stop():void;
  playNoStop(id:number):boolean;
  play(id:number):boolean;
  wait(ticks:number):void;
}

export interface NativeSoundRecord {
  bytes:Uint8Array;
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
  private countFlag=0;
  constructor(private readonly host:NativeSoundHost){}

  /** Original 0x47467A wrapper: mode is 1 or 0xffff. */
  playWrapper(id:number,force=false):boolean{return this.play(id,force?0xffff:1);}

  /** Original 0x474777 control flow and state writes. */
  play(id:number,mode:number):boolean{
    if(mode===1){
      if(this.currentId===id){this.host.playNoStop(id);return true;}
      this.stop();this.currentId=id;return this.host.play(id);
    }
    if(mode===0xffff){this.stop();this.currentId=id;return this.host.play(id);}
    this.stop();this.currentId=id;
    if(mode===0)return this.host.play(id);
    this.countFlag=0;
    do{
      if(this.host.playNoStop(id))this.countFlag++;
      this.host.wait(6);
    }while(this.countFlag<mode);
    this.currentId=NATIVE_SOUND_NONE;
    return true;
  }

  /** Original 0x474652. */
  stop():void{
    this.host.stop();
    this.currentId=NATIVE_SOUND_NONE;
    this.countFlag=0;
  }
}

/** Original 0x47467A force/retry flag adapter. */
export const nativePlaySoundWrapper=defineNativeFunction(
  {address:'0x0047467A',name:'FUN_0047467a',evidence:'docs/native-main/pseudocode/0047467a.c'},
  (state:NativeSoundState,id:number,force:number):boolean=>
    state.play(id,force!==0?0xffff:1)
);

/** Original 0x474777 sound dispatch over the single-channel state machine. */
export const nativeDispatchSound=defineNativeFunction(
  {address:'0x00474777',name:'FUN_00474777',evidence:'docs/native-main/pseudocode/00474777.c'},
  (state:NativeSoundState,id:number,mode:number,retry:number):boolean=>{
    void retry;
    return state.play(id,mode);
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

/** Original 0x474A07 script sound dispatch. */
export const nativeScriptSoundCommand=defineNativeFunction(
  {
    address:'0x00474A07',
    name:'FUN_00474a07',
    evidence:'docs/native-main/pseudocode/00474a07.c'
  },
  (state:NativeSoundState,id:number,mode:number):boolean=>{
    const value=mode&255;
    if(value===0)return state.play(id&255,0);
    if(value===0xff){state.stop();return true;}
    if(value===1)return state.play(id&255,1);
    return state.play(id&255,value);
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

