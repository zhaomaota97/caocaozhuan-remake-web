import {defineNativeFunction} from '../registry';
import {
  nativeSetRuntimeWord02,type NativeRecord
} from '../functions/recordFields';

/** Original 0x415B0F opcode 9 wait command. */
export const nativeEexWaitHandler=defineNativeFunction(
  {address:'0x00415B0F',name:'FUN_00415b0f',evidence:'docs/native-main/pseudocode/00415b0f.c'},
  (ticks:number):{status:1|5;ticks?:number}=>{
    const value=ticks>>>0;
    if(value===0x80000000)return {status:5};
    // 0x415B0F calls 0x42C522 -> 0x42C4CB, which doubles the requested
    // count before scheduling the native 0x403340 wait.
    return {status:1,ticks:(value<<1)>>>0};
  }
);

/** Original 0x4142B2 opcode 11 script flag write. */
export const nativeEexFlagHandler=defineNativeFunction(
  {address:'0x004142B2',name:'FUN_004142b2',evidence:'docs/native-main/pseudocode/004142b2.c'},
  (index:number,value:number):{status:1|5;index?:number;value?:number}=>{
    if((index>>>0)===0x80000000||(value&0xffff)===0x8000)return {status:5};
    return {status:1,index,value:(value&0xffff)!==0?1:0};
  }
);

export interface NativeTerrainCommandResult {
  x:number;
  y:number;
  variant:number;
  modeA:number;
  modeB:number;
}

/** Original 0x413EFB opcode 33 terrain write. */
export const nativeEexTerrainHandler=defineNativeFunction(
  {address:'0x00413EFB',name:'FUN_00413efb',evidence:'docs/native-main/pseudocode/00413efb.c'},
  (
    values:readonly number[],runtimeModeThree:boolean
  ):{status:1|5;command?:NativeTerrainCommandResult}=>{
    if((values[0]>>>0)===0x80000000||(values[1]>>>0)===0x80000000
      ||(values[2]&0xffff)===0x8000||(values[3]&0xffff)===0x8000
      ||(values[4]&0xffff)===0x8000)return {status:5};
    if(!runtimeModeThree)return {status:1};
    return {
      status:1,
      command:{
        x:values[0]&255,y:values[1]&255,variant:values[2]&0xffff,
        modeA:(values[3]&0xffff)===0xffff?0:values[3]&0xffff,
        modeB:(values[4]&0xffff)===0xffff?0:values[4]&0xffff
      }
    };
  }
);

/** Original 0x4157B4 opcode 35 script sound dispatch. */
export const nativeEexSoundHandler=defineNativeFunction(
  {address:'0x004157B4',name:'FUN_004157b4',evidence:'docs/native-main/pseudocode/004157b4.c'},
  (id:number,mode:number):{status:1|5;id?:number;mode?:number}=>{
    if((id&0xffff)===0x8000||(mode>>>0)===0x80000000)return {status:5};
    return {status:1,id:id&0xffff,mode:mode>>>0};
  }
);

/** Original 0x41581C opcode 36 native music selection (+2, FF stops). */
export const nativeEexMusicHandler=defineNativeFunction(
  {address:'0x0041581C',name:'FUN_0041581c',evidence:'docs/native-main/pseudocode/0041581c.c'},
  (value:number):{status:1|5;track?:number}=>{
    if((value&0xffff)===0x8000)return {status:5};
    return {status:1,track:(value&0xffff)===0xff?0:(value&0xffff)+2};
  }
);

/** Original 0x41431E opcode 8 config/scene mode write. */
export const nativeEexScriptModeHandler=defineNativeFunction(
  {address:'0x0041431E',name:'FUN_0041431e',evidence:'docs/native-main/pseudocode/0041431e.c'},
  (
    value:number,common:NativeRecord,runtimeMode:NativeRecord,
    refreshModeTwo:()=>void
  ):{status:1|5;mode?:number}=>{
    if((value&0xffff)===0x8000)return {status:5};
    const mode=value&0xffff;
    nativeSetRuntimeWord02(common,mode,runtimeMode,refreshModeTwo);
    return {status:1,mode};
  }
);

/**
 * Original 0x4172BB opcode 43 story-portrait dismissal. The native branch
 * calls 0x433070 with the unit id; it does not select a battle actor.
 */
export const nativeEexActorSelectionHandler=defineNativeFunction(
  {address:'0x004172BB',name:'FUN_004172bb',evidence:'docs/native-main/pseudocode/004172bb.c'},
  (unitId:number):{status:0|1|5;dismissUnitId?:number}=>{
    if((unitId&0xffff)===0x8000)return {status:5};
    return (unitId&0xffff)<0x200
      ?{status:1,dismissUnitId:unitId&0xffff}
      :{status:0};
  }
);
