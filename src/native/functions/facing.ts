import {defineNativeFunction} from '../registry';

export interface FacingActor {slot?:number;x:number;y:number;direction:number;}

export interface NativeFacingModeHost {
  renderMode(slot:number):number;
}

/**
 * Original 0x4351DA. It returns the cardinal/diagonal facing selected from
 * the two actor positions. The two write flags in the native signature are
 * applied by the caller; state writes remain explicit.
 */
export const nativeFacingBetween=defineNativeFunction(
  {address:'0x004351DA',name:'FUN_004351DA',evidence:'docs/native-main/pseudocode/004351da.c'},
  (
    actor:FacingActor,target:FacingActor,diagonal=false,
    host?:NativeFacingModeHost
  ):number=>{
    if(actor.slot!==undefined&&target.slot!==undefined){
      if(actor.slot===target.slot){
        return host?.renderMode(actor.slot)??0;
      }
      if(actor.slot===0xff){
        return host?.renderMode(target.slot)??0;
      }
      if(target.slot===0xff){
        return host?.renderMode(actor.slot)??0;
      }
    }
    const x1=actor.x&255,y1=actor.y&255,x2=target.x&255,y2=target.y&255;
    if(y2<y1){
      if(x1===x2)return 0;
      if(x2<x1)return (x1-x2)<(y1-y2)?(diagonal?7:0):(diagonal?7:3);
      return (x2-x1)<(y1-y2)?(diagonal?4:0):(diagonal?4:1);
    }
    if(y1<y2){
      if(x1===x2)return 2;
      if(x2<x1)return (x1-x2)<(y2-y1)?(diagonal?6:2):(diagonal?3:3);
      return (x2-x1)<(y2-y1)?(diagonal?5:2):(diagonal?3:1);
    }
    return x2<x1?3:1;
  }
);

