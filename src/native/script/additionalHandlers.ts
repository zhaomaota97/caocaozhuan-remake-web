import {defineNativeFunction} from '../registry';
import {nativePartyIdentity} from './partySelectionCommand';

export interface NativeScriptTextResult {
  status:1|5;
  text?:Uint8Array;
}

/** Original 0x413AB4 opcode 23 alternate text display. */
export const nativeEexAlternateTextHandler=defineNativeFunction(
  {address:'0x00413AB4',name:'FUN_00413ab4',evidence:'docs/native-main/pseudocode/00413ab4.c'},
  (text:number|Uint8Array):NativeScriptTextResult=>
    typeof text==='number'?{status:5}:{status:1,text}
);

export interface NativeBattleActorIdentity {
  slot:number;
  unitId:number;
  statusClass:number;
  affiliation?:number;
}

/** Original 0x477ADC unit identity to battle actor slot lookup. */
export const nativeActorSlotForUnit=defineNativeFunction(
  {address:'0x00477ADC',name:'FUN_00477adc',evidence:'docs/native-main/pseudocode/00477adc.c'},
  (
    unitId:number,actors:readonly NativeBattleActorIdentity[],
    runtimeModeIsThree=true
  ):number=>{
    if(!runtimeModeIsThree)return 0xff;
    const identity=unitId&0xfff;
    for(let slot=0;slot<0x73;slot++){
      const actor=actors.find(row=>row.slot===slot);
      if(actor&&actor.statusClass!==0&&nativePartyIdentity(actor.unitId)===identity)return slot;
    }
    return 0xff;
  }
);

/** Original 0x418CB0 actor visibility/state dword at +0x20. */
export const nativeActorVisibilityState=defineNativeFunction(
  {address:'0x00418CB0',name:'FUN_00418cb0',evidence:'docs/native-main/pseudocode/00418cb0.c'},
  (visible:boolean):number=>visible?1:0
);

export interface NativeVisibilityCommand {
  unitId:number;
  visible:boolean;
}

/** Original 0x413C56 opcode 27 unit visibility command. */
export const nativeEexUnitVisibilityHandler=defineNativeFunction(
  {
    address:'0x00413C56',
    name:'FUN_00413c56',
    evidence:'docs/native-main/pseudocode/00413c56.c'
  },
  (unitValue:number,visibleValue:number,predicate:boolean,
    actors:readonly NativeBattleActorIdentity[]):{
    status:1|5;command?:NativeVisibilityCommand
  }=>{
    if((unitValue&0xffff)===0x8000||(visibleValue&0xffff)===0x8000)return {status:5};
    if(!predicate)return {status:1};
    const unitId=unitValue&0xffff;
    if(nativeActorSlotForUnit(unitId,actors)===0xff)return {status:1};
    return {
      status:1,
      command:{
        unitId,
        visible:nativeActorVisibilityState((visibleValue&0xffff)!==0)===1
      }
    };
  }
);

/** Original 0x413EE2 opcode 29 presentation flush. */
export const nativeEexFlushPresentationHandler=defineNativeFunction(
  {address:'0x00413EE2',name:'FUN_00413ee2',evidence:'docs/native-main/pseudocode/00413ee2.c'},
  ():1=>1
);

export interface NativeCursorCommand {x:number;y:number;}

/** Original 0x414257 opcode 31 cursor cell command. */
export const nativeEexCursorHandler=defineNativeFunction(
  {address:'0x00414257',name:'FUN_00414257',evidence:'docs/native-main/pseudocode/00414257.c'},
  (x:number,y:number):{status:1|5;command?:NativeCursorCommand}=>{
    if((x>>>0)===0x80000000||(y>>>0)===0x80000000)return {status:5};
    return {status:1,command:{x:x&255,y:y&255}};
  }
);

export interface NativeCleanupActor {
  slot:number;
  statusClass:number;
  state10:number;
}

/** Original 0x44CC03 defeated actor selection. */
export const nativeSelectBattleCleanupActors=defineNativeFunction(
  {address:'0x0044CC03',name:'FUN_0044cc03',evidence:'docs/native-main/pseudocode/0044cc03.c'},
  (actors:readonly NativeCleanupActor[]):number[]=>actors
    .filter(actor=>actor.statusClass===2&&actor.state10===0)
    .map(actor=>actor.slot)
);

/** Original 0x416DFA opcode 106 conditional battle-flag clear. */
export const nativeEexClearBattleFlagHandler=defineNativeFunction(
  {address:'0x00416DFA',name:'FUN_00416dfa',evidence:'docs/native-main/pseudocode/00416dfa.c'},
  (predicate:boolean):{status:1;clear:boolean}=>({status:1,clear:predicate})
);

/** Original 0x415C67 opcode 17 mode-9 interpreter command. */
export const nativeEexModeNineHandler=defineNativeFunction(
  {address:'0x00415C67',name:'FUN_00415c67',evidence:'docs/native-main/pseudocode/00415c67.c'},
  (value:number):{status:5}|{status:9;configByte4:number}=>
    (value&0xffff)===0x8000?{status:5}:{status:9,configByte4:value&255}
);
