import {defineNativeFunction} from '../registry';

export const NATIVE_SOUND_NONE=0xffffffff;

export interface NativeSoundHost {
  stop():void;
  playNoStop(id:number):boolean;
  play(id:number):boolean;
  wait(ticks:number):void;
}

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

