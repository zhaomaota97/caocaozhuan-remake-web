import {defineNativeFunction} from '../registry';
import {nativeActorClassByte5Empty} from './ai';

export interface NativeTargetResourcePanel450984 {
  branch:'detail'|'compact';
  /** 0x450036 projects 4x3; the inline 0x450984 path projects 4x2. */
  frameWidth:4;
  frameHeight:2|3;
  drawsStatus:boolean;
  drawsItemGrowth:boolean;
  valueFrameCount:5;
  itemFrameCount:0|4;
  finalWait:4|8;
}

/**
 * Original 0x450984 target-resource dispatch.
 *
 * The native outer guard skips the presentation when all five requested
 * changes are zero. `0x43FF54(actor)` then selects the full `0x450036`
 * detail routine for actor byte `+0x05 == 0`; every nonzero value uses the
 * inline compact `0x450984` path.
 */
export const nativeSelectTargetResourcePanel450984=defineNativeFunction(
  {
    address:'0x00450984',
    name:'FUN_00450984',
    evidence:
      'docs/native-main/pseudocode/00450984.c; ' +
      '0x43FF54 actor +0x05 dispatch; 0x44FC4B 4x2 or 4x3 projection'
  },
  (
    actor:{bytes:Uint8Array},
    hpChange:number,mpChange:number,statusChange:number,
    itemGrowth0:number,itemGrowth1:number,finalFlag:number
  ):NativeTargetResourcePanel450984|undefined=>{
    if(
      (hpChange|0)===0&&(mpChange|0)===0
      &&(statusChange>>>0)===0&&(itemGrowth0>>>0)===0
      &&(itemGrowth1>>>0)===0
    )return undefined;
    const compact=!nativeActorClassByte5Empty(actor);
    return compact
      ?{
        branch:'compact',frameWidth:4,frameHeight:2,
        drawsStatus:false,drawsItemGrowth:false,
        valueFrameCount:5,itemFrameCount:0,
        finalWait:(finalFlag>>>0)===0?4:8
      }
      :{
        branch:'detail',frameWidth:4,frameHeight:3,
        drawsStatus:true,drawsItemGrowth:true,
        valueFrameCount:5,itemFrameCount:4,
        finalWait:(finalFlag>>>0)===0?4:8
      };
  }
);
