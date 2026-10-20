import {defineNativeFunction} from '../registry';

export interface NativeActorMoveCommand {
  unitId:number;
  x:number;
  y:number;
  direction:number;
}

export interface NativeActorMoveContext {
  battleStateIsThree:boolean;
  actorIdAtSlot(slot:number):number|undefined;
  statusClassAtSlot(slot:number):number|undefined;
}

export interface NativeActorMoveResult {
  status:0|1|5;
  command?:NativeActorMoveCommand;
}

/**
 * Original 0x41591C scripted actor movement target resolution.
 *
 * The EEX parameter reader preserves missing parameters as 0x8000/0x80000000,
 * so those values must reach this function instead of being defaulted.
 */
export const nativeEexActorMoveCommand=defineNativeFunction(
  {
    address:'0x0041591C',
    name:'FUN_0041591c',
    evidence:'docs/native-main/pseudocode/0041591c.c'
  },
  (modeValue:number,actorValue:number,actorIndexValue:number,
    x:number,y:number,direction:number,context:NativeActorMoveContext):
    NativeActorMoveResult=>{
    if((modeValue&0xffff)===0x8000
      ||(actorValue&0xffff)===0x8000
      ||(x>>>0)===0x80000000
      ||(y>>>0)===0x80000000
      ||(direction>>>0)===0x80000000
      ||(actorIndexValue&0xffff)===0x8000){
      return {status:5};
    }

    const mode=(modeValue&0xffff)===0xffff?0:modeValue&0xffff;
    const targetDirection=(direction&0xffff)===0xffff?2:direction&255;
    if(!context.battleStateIsThree)return {status:1};

    let unitId=0xffff;
    if(mode===1&&(actorIndexValue>>>0)<15){
      if(context.statusClassAtSlot(actorIndexValue)===3){
        unitId=context.actorIdAtSlot(actorIndexValue)??0xffff;
      }
    }else if(mode===0){
      unitId=actorValue&0xffff;
    }

    if(unitId===0xffff)return {status:1};
    return {
      status:1,
      command:{unitId,x:x&255,y:y&255,direction:targetDirection}
    };
  }
);
