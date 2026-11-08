import {defineNativeFunction} from '../registry';
import {
  nativeReadFirstDwordActor,nativeSetStatusMask
} from './miscNativeFunctions';
import {nativeClearStatusMask1e} from './recordFields';
import {nativeActorClassFiltered} from './ai';
import {nativeEffectStatusGroup} from './effects';

export interface NativeActorStatusRecord {
  bytes:Uint8Array;
}

function readByte(record:NativeActorStatusRecord,offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined)throw new RangeError(`Native status byte +0x${offset.toString(16)} is missing`);
  return value;
}

function writeByte(record:NativeActorStatusRecord,offset:number,value:number):void{
  if(offset>=record.bytes.length)throw new RangeError(`Native status byte +0x${offset.toString(16)} is missing`);
  record.bytes[offset]=value&255;
}

/** Original 0x43F98E indexed status-level setter. */
export const nativeSetActorStatusLevel=defineNativeFunction(
  {
    address:'0x0043F98E',
    name:'FUN_0043f98e',
    evidence:'docs/native-main/pseudocode/0043f98e.c'
  },
  (record:NativeActorStatusRecord,index:number,setLevel:number):void=>{
    const offset=0x18+(index&255);
    if(offset>0x1d)return;
    const current=readByte(record,offset),on=(setLevel!==0?1:0);
    let value=0;
    if(current<4){
      value=current===3?(on?6:0):(on?3:0);
    }else{
      value=(on?3:0)+3;
    }
    writeByte(record,offset,value);
  }
);

export interface NativeStatusMaskDependencies {
  refresh(actorIndex:number):void;
}

/** Original 0x420E25 status-mask application. */
export const nativeApplyActorStatusMask=defineNativeFunction(
  {
    address:'0x00420E25',
    name:'FUN_00420e25',
    evidence:
      'docs/native-main/pseudocode/00420e25.c; exact mask cases and ' +
      '0x45F670/0x479A01 refresh order'
  },
  (effectId:number,targetSlot:number,battleRecords:readonly NativeActorStatusRecord[],deps:NativeStatusMaskDependencies):void=>{
    const record=battleRecords[targetSlot&255];
    if(!record)throw new RangeError(`Missing native battle record ${targetSlot&255}`);
    const effect=effectId&255;
    if(effect===0x1f||effect===0x20)nativeSetStatusMask(record,8);
    else if(effect===0x21||effect===0x22)nativeSetStatusMask(record,0x10);
    else if(effect===0x23||effect===0x24)nativeSetStatusMask(record,2);
    else if(effect===0x25)nativeSetStatusMask(record,4);
    else if(effect===0x2e||effect===0x2f||effect===0x43){
      nativeClearStatusMask1e(record,0x1e);
    }
    deps.refresh(nativeReadFirstDwordActor(record));
  }
);

export interface NativeStatusControllerInput {
  effectId:number;
  targetSlot:number;
  battleRecords:readonly NativeActorStatusRecord[];
  classIds:readonly number[];
  dependencies:NativeStatusMaskDependencies;
}

/** Original 0x420CB2 effect-to-status controller. */
export const nativeApplyEffectStatus=defineNativeFunction(
  {
    address:'0x00420CB2',
    name:'FUN_00420cb2',
    evidence:
      'docs/native-main/pseudocode/00420cb2.c; pure 0x420BBD byte reads, ' +
      '0x43FFED class branch and status write/refresh order'
  },
  (input:NativeStatusControllerInput):void=>{
    const effect=input.effectId&255,slot=input.targetSlot&255;
    const record=input.battleRecords[slot];
    if(!record)throw new RangeError(`Missing native battle record ${slot}`);
    const filtered=nativeActorClassFiltered(input.classIds[slot]??0);
    nativeEffectStatusGroup({
      effectId:effect,
      targetStateBytes:{
        byte18:readByte(record,0x18),byte19:readByte(record,0x19),
        byte1a:readByte(record,0x1a),byte1b:readByte(record,0x1b),
        byte1c:readByte(record,0x1c),byte1d:readByte(record,0x1d)
      },
      targetClassFiltered:filtered
    });
    if(effect===0x17||effect===0x18)nativeSetActorStatusLevel(record,3,0);
    else if(effect===0x19||effect===0x1a)nativeSetActorStatusLevel(record,4,0);
    else if(effect===0x1b||effect===0x1c)nativeSetActorStatusLevel(record,filtered?2:0,0);
    else if(effect===0x1d||effect===0x1e)nativeSetActorStatusLevel(record,1,0);
    else if(effect===0x30)nativeSetActorStatusLevel(record,5,1);
    else if(effect===0x31||effect===0x32)nativeSetActorStatusLevel(record,3,1);
    else if(effect===0x33||effect===0x34)nativeSetActorStatusLevel(record,4,1);
    else if(effect===0x35||effect===0x36)nativeSetActorStatusLevel(record,filtered?2:0,1);
    else if(effect===0x37||effect===0x38)nativeSetActorStatusLevel(record,1,1);
    input.dependencies.refresh(nativeReadFirstDwordActor(record));
  }
);
