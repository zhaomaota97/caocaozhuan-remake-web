import {defineNativeFunction} from '../registry';
import {nativeDispatchEffect,NATIVE_EFFECT_RECORD_COUNT} from '../functions/effectDispatch';
import {nativeCopyEexText} from './eex';
import type {NativeRecord} from '../functions/recordFields';
import {
  nativeBattleCellMatchesActor,
  type NativeBattleCellActorHost
} from '../functions/battleActorUtility';

/** Original 0x4121ED opcode 34 UI parameter write. */
export const nativeEexUiParameterHandler=defineNativeFunction(
  {address:'0x004121ED',name:'FUN_004121ed',evidence:'docs/native-main/pseudocode/004121ed.c'},
  (value:number):{status:1|5;value?:number}=>{
    if((value&0xffff)===0x8000)return {status:5};
    return {status:1,value:value&0xffff};
  }
);

/**
 * Original 0x414D15 opcode 82 character class-byte write. The native target
 * is character-record byte +0x2B, not the battle actor status class at +0x0C.
 */
export const nativeEexActorClassHandler=defineNativeFunction(
  {address:'0x00414D15',name:'FUN_00414d15',evidence:'docs/native-main/pseudocode/00414d15.c'},
  (unitValue:number,statusValue:number):{
    status:1|5;command?:{unitId:number;classId:number}
  }=>{
    if((unitValue&0xffff)===0x8000||(statusValue&0xffff)===0x8000)return {status:5};
    return {status:1,command:{unitId:unitValue&0xffff,classId:statusValue&255}};
  }
);

/** Original 0x414F03 opcode 86 config byte +0x11 write. */
export const nativeEexConfigByte11Handler=defineNativeFunction(
  {address:'0x00414F03',name:'FUN_00414f03',evidence:'docs/native-main/pseudocode/00414f03.c'},
  (value:number):{status:1|5;value?:number}=>{
    if((value&0xffff)===0x8000)return {status:5};
    return {status:1,value:value&255};
  }
);

/** Original 0x414EC4 opcode 87 config byte +0x04 write. */
export const nativeEexConfigByte04Handler=defineNativeFunction(
  {address:'0x00414EC4',name:'FUN_00414ec4',evidence:'docs/native-main/pseudocode/00414ec4.c'},
  (value:number):{status:1|5;value?:number}=>{
    if((value&0xffff)===0x8000)return {status:5};
    return {status:1,value:value&255};
  }
);

/** Original 0x416E17 opcode 92 actor flash target resolution. */
export const nativeEexFlashActorHandler=defineNativeFunction(
  {address:'0x00416E17',name:'FUN_00416e17',evidence:'docs/native-main/pseudocode/00416e17.c'},
  (unitId:number,predicate:boolean):{status:0|1|5;unitId?:number}=>{
    if((unitId&0xffff)===0x8000)return {status:5};
    const id=unitId&0xffff;
    return !predicate||id===0xffff||id>=0x200?{status:0}:{status:1,unitId:id};
  }
);

export interface NativeConfigTextCommand {
  index:number;
  text:Uint8Array;
}

/** Original 0x413B3D opcode 103 config index/text write. */
export const nativeEexConfigTextHandler=defineNativeFunction(
  {address:'0x00413B3D',name:'FUN_00413b3d',evidence:'docs/native-main/pseudocode/00413b3d.c'},
  (indexValue:number,text:number|Uint8Array):{
    status:1|5;command?:NativeConfigTextCommand
  }=>{
    if((indexValue&0xffff)===0x8000||typeof text==='number')return {status:5};
    return {status:1,command:{index:indexValue&255,text}};
  }
);

/** Original 0x4116EE opcode 64 config byte equality predicate. */
export const nativeEexConfigByteEqualsHandler=defineNativeFunction(
  {address:'0x004116EE',name:'FUN_004116ee',evidence:'docs/native-main/pseudocode/004116ee.c'},
  (expected:number,predicate:boolean,actual:number):0|1|5=>{
    if((expected&0xffff)===0x8000)return 5;
    return predicate&&(actual&255)===(expected&255)?1:0;
  }
);

export interface NativeActorCoordinateCommand {
  unitId:number;
  x:number;
  y:number;
}

/** Original 0x411B50 opcode 37 actor coordinate query. */
export const nativeEexActorCoordinateHandler=defineNativeFunction(
  {address:'0x00411B50',name:'FUN_00411b50',evidence:'docs/native-main/pseudocode/00411b50.c'},
  (
    unitId:number,x:number,y:number,predicate:boolean,
    actorHost?:NativeBattleCellActorHost
  ):{
    status:0|1|5;command?:NativeActorCoordinateCommand
  }=>{
    if((unitId&0xffff)===0x8000||(x>>>0)===0x80000000||(y>>>0)===0x80000000){
      return {status:5};
    }
    const id=unitId&0xffff;
    if(!predicate||(id>=0x201&&!(id>0x3ff&&id<0x403)))return {status:0};
    if(actorHost){
      return nativeBattleCellMatchesActor(
        id,x&255,y&255,actorHost
      )!==0?{status:1,command:{unitId:id,x:x&255,y:y&255}}:{status:0};
    }
    return {status:1,command:{unitId:id,x:x&255,y:y&255}};
  }
);

export interface NativeActorRectangleCommand extends NativeActorCoordinateCommand {
  width:number;
  height:number;
}

/** Original 0x411C36 opcode 38 actor rectangle query. */
export const nativeEexActorRectangleHandler=defineNativeFunction(
  {address:'0x00411C36',name:'FUN_00411c36',evidence:'docs/native-main/pseudocode/00411c36.c'},
  (unitId:number,x:number,y:number,width:number,height:number,predicate:boolean):{
    status:0|1|5;command?:NativeActorRectangleCommand
  }=>{
    if((unitId&0xffff)===0x8000||(x>>>0)===0x80000000
      ||(y>>>0)===0x80000000||(width>>>0)===0x80000000
      ||(height>>>0)===0x80000000)return {status:5};
    const id=unitId&0xffff;
    if(!predicate||(id>=0x201&&!(id>0x3ff&&id<0x403)))return {status:0};
    return {
      status:1,
      command:{unitId:id,x:x&255,y:y&255,width:width&255,height:height&255}
    };
  }
);

export interface NativeActorValueCommand {
  unitId:number;
  first:number;
  second:number;
}

/** Original 0x417143 opcode 41 actor value command. */
export const nativeEexActorValueHandler=defineNativeFunction(
  {address:'0x00417143',name:'FUN_00417143',evidence:'docs/native-main/pseudocode/00417143.c'},
  (unitId:number,first:number,second:number):{
    status:0|1|5;command?:NativeActorValueCommand
  }=>{
    if((unitId&0xffff)===0x8000||(first&0xffff)===0x8000
      ||(second&0xffff)===0x8000)return {status:5};
    return (unitId&0xffff)<0x200
      ?{status:1,command:{unitId:unitId&0xffff,first:first&0xffff,second:second&0xffff}}
      :{status:0};
  }
);

/** Original 0x4171FF opcode 42 actor value command. */
export const nativeEexActorValueAltHandler=defineNativeFunction(
  {address:'0x004171FF',name:'FUN_004171ff',evidence:'docs/native-main/pseudocode/004171ff.c'},
  (unitId:number,first:number,second:number):{
    status:0|1|5;command?:NativeActorValueCommand
  }=>{
    if((unitId&0xffff)===0x8000||(first&0xffff)===0x8000
      ||(second&0xffff)===0x8000)return {status:5};
    return (unitId&0xffff)<0x200
      ?{status:1,command:{unitId:unitId&0xffff,first:first&0xffff,second:second&0xffff}}
      :{status:0};
  }
);

export interface NativeActorTextCommand extends NativeActorValueCommand {
  text:Uint8Array;
}

/** Original 0x417315 opcode 44 actor text command. */
export const nativeEexActorTextHandler=defineNativeFunction(
  {address:'0x00417315',name:'FUN_00417315',evidence:'docs/native-main/pseudocode/00417315.c'},
  (text:number|Uint8Array,first:number,second:number,third:number):{
    status:1|5;command?:NativeActorTextCommand & {third:number}
  }=>{
    if(typeof text==='number'||(first&0xffff)===0x8000
      ||(second&0xffff)===0x8000||(third&0xffff)===0x8000)return {status:5};
    return {
      status:1,
      command:{
        text:nativeCopyEexText(text),
        unitId:0,
        first:(first&0xffff)===0xffff?0:first&0xffff,
        second:(second&0xffff)===0xffff?0:second&0xffff,
        third:(third&0xffff)===0xffff?0:third&0xffff
      }
    };
  }
);

/** Original 0x415F65 opcode 79 orientation command. */
export const nativeEexOrientationHandler=defineNativeFunction(
  {address:'0x00415F65',name:'FUN_00415f65',evidence:'docs/native-main/pseudocode/00415f65.c'},
  (values:readonly number[]):{
    status:1|5;command?:{dialogId:number;actorId:number;mode:number;flags:number[]}
  }=>{
    for(const value of values){
      if((value&0xffff)===0x8000)return {status:5};
    }
    return {
      status:1,
      command:{
        dialogId:values[0]&0xffff,actorId:values[1]&0xffff,mode:values[2]&255,
        flags:[
          (values[3]&0xffff)===0xffff?0:values[3]&0xffff,
          (values[4]&0xffff)===0xffff?1:values[4]&0xffff,
          (values[5]&0xffff)===0xffff?1:values[5]&0xffff
        ].map(value=>value===1?1:0)
      }
    };
  }
);

/** Original 0x416129 opcode 80 actor animation command. */
export const nativeEexActorActionHandler=defineNativeFunction(
  {address:'0x00416129',name:'FUN_00416129',evidence:'docs/native-main/pseudocode/00416129.c'},
  (unitId:number,action:number,waitBefore:number,waitAfter:number):{
    status:1|5;command?:{unitId:number;action?:number;waitBefore:boolean;waitAfter:boolean}
  }=>{
    if((unitId&0xffff)===0x8000||(action&0xffff)===0x8000
      ||(waitBefore&0xffff)===0x8000||(waitAfter&0xffff)===0x8000)return {status:5};
    if((action&0xffff)===0xffff)return {status:1};
    return {
      status:1,
      command:{
        unitId:unitId&0xffff,action:action&255,
        waitBefore:((waitBefore&0xffff)===0xffff?1:waitBefore&0xffff)===1,
        waitAfter:((waitAfter&0xffff)===0xffff?1:waitAfter&0xffff)===1
      }
    };
  }
);

/** Original 0x4174A2 opcode 94 distinct non-sentinel unit pair predicate. */
export const nativeEexUnitPairHandler=defineNativeFunction(
  {address:'0x004174A2',name:'FUN_004174a2',evidence:'docs/native-main/pseudocode/004174a2.c'},
  (first:number,second:number):0|1|5=>{
    if((first&0xffff)===0x8000||(second&0xffff)===0x8000)return 5;
    const a=first&0xffff,b=second&0xffff;
    return a<0x200&&b<0x200&&a!==b?1:0;
  }
);

/** Original 0x4118D4 opcode 55 config value comparison. */
export const nativeEexConfigCompareHandler=defineNativeFunction(
  {address:'0x004118D4',name:'FUN_004118d4',evidence:'docs/native-main/pseudocode/004118d4.c'},
  (field:number,value:number,operator:number,actual:number):0|1|5=>{
    if((field&0xffff)===0x8000||(value>>>0)===0x80000000
      ||(operator&0xffff)===0x8000)return 5;
    const target=value>>>0;
    if((operator&0xffff)===0)return actual<target?0:1;
    if((operator&0xffff)===1)return actual<target?1:0;
    return actual===target?1:0;
  }
);

export interface NativeActorStatCommand {
  unitId:number;
  attribute:number;
  operation:number;
  value:number;
}

/** Original 0x412006 opcode 56 character attribute mutation. */
export const nativeEexActorStatHandler=defineNativeFunction(
  {address:'0x00412006',name:'FUN_00412006',evidence:'docs/native-main/pseudocode/00412006.c'},
  (unitValue:number,attributeValue:number,operationValue:number,value:number):{
    status:0|1|5;command?:NativeActorStatCommand
  }=>{
    if((unitValue&0xffff)===0x8000||(attributeValue&0xffff)===0x8000
      ||(operationValue&0xffff)===0x8000||(value>>>0)===0x80000000)return {status:5};
    const unitId=unitValue&0xffff,attribute=attributeValue&0xffff;
    const operation=operationValue&0xffff;
    if(unitId===0xffff||unitId>0x200||attribute>=7||operation>2)return {status:0};
    return {status:1,command:{unitId,attribute,operation,value:value|0}};
  }
);

export interface NativeCharacterFlagCommand {
  unitId:number;
  field:number;
  value:number;
}

/** Original 0x4148FE opcode 59 character attribute-slot write. */
export const nativeEexCharacterFlagHandler=defineNativeFunction(
  {address:'0x004148FE',name:'FUN_004148fe',evidence:'docs/native-main/pseudocode/004148fe.c'},
  (
    unitValue:number,fieldValue:number,valueValue:number,
    runtimeModeThree:boolean
  ):{
    status:1|5;command?:NativeCharacterFlagCommand
  }=>{
    if((unitValue&0xffff)===0x8000||(fieldValue&0xffff)===0x8000
      ||(valueValue&0xffff)===0x8000)return {status:5};
    if((unitValue&0xffff)===0xffff)return {status:1};
    if(runtimeModeThree)return {status:1};
    return {
      status:1,
      command:{
        unitId:unitValue&0xffff,
        field:(fieldValue&0xffff)===0xffff?0xff:fieldValue&0xffff,
        value:(valueValue&0xffff)===0xffff?0:valueValue&0xffff
      }
    };
  }
);

/** Original 0x415CBF opcode 60 character byte comparison. */
export const nativeEexCharacterByteCompareHandler=defineNativeFunction(
  {address:'0x00415CBF',name:'FUN_00415cbf',evidence:'docs/native-main/pseudocode/00415cbf.c'},
  (unitValue:number,expectedValue:number,invertValue:number,actual:number):0|1|5=>{
    if((unitValue&0xffff)===0x8000||(expectedValue&0xffff)===0x8000
      ||(invertValue&0xffff)===0x8000)return 5;
    const matches=(actual&255)===(expectedValue&0xffff);
    const invert=(invertValue&0xffff)!==0;
    return matches!==invert?1:0;
  }
);

/** Original 0x4134C9 opcode 51 character flag+value command. */
export const nativeEexCharacterValueHandler=defineNativeFunction(
  {address:'0x004134C9',name:'FUN_004134c9',evidence:'docs/native-main/pseudocode/004134c9.c'},
  (
    unitId:number,field:number,value:number,
    table:NativeRecord[],resourceDefinitions:Uint8Array,commit:()=>void
  ):{
    status:1|5;dispatchResult?:number
  }=>{
    if((unitId&0xffff)===0x8000||(field&0xffff)===0x8000
      ||(value&0xffff)===0x8000)return {status:5};
    return {
      status:1,
      dispatchResult:nativeDispatchEffect(
        ((unitId&0xffff)|0x1000)&0xffff,
        (field<<16)>>16,
        (value<<16)>>16,
        table,
        resourceDefinitions,
        commit
      )
    };
  }
);

/** Original 0x413567 opcode 52 keyed record dispatch with third argument -1. */
export const nativeEexCharacterValueAltHandler=defineNativeFunction(
  {address:'0x00413567',name:'FUN_00413567',evidence:'docs/native-main/pseudocode/00413567.c'},
  (
    keyValue:number,
    secondValue:number,
    table:NativeRecord[],
    resourceDefinitions:Uint8Array,
    commit:()=>void
  ):{
    status:1|5;dispatchResult?:number
  }=>{
    if((keyValue&0xffff)===0x8000||(secondValue&0xffff)===0x8000)return {status:5};
    if(table.length<NATIVE_EFFECT_RECORD_COUNT){
      throw new RangeError('Native opcode 52 requires the complete 128-entry table');
    }
    return {
      status:1,
      dispatchResult:nativeDispatchEffect(
        ((keyValue&0xffff)|0x1000)&0xffff,
        (secondValue<<16)>>16,
        -1,
        table,
        resourceDefinitions,
        commit
      )
    };
  }
);

/** Original 0x4135DE opcode 53 character byte +0x02 write. */
export const nativeEexCharacterByteHandler=defineNativeFunction(
  {address:'0x004135DE',name:'FUN_004135de',evidence:'docs/native-main/pseudocode/004135de.c'},
  (unitId:number,value:number):{status:1|5;unitId?:number;value?:number}=>{
    if((unitId&0xffff)===0x8000||(value&0xffff)===0x8000)return {status:5};
    return {status:1,unitId:unitId&0xffff,value:value&255};
  }
);

/** Original 0x4119E7 opcode 45 config mode and value predicate. */
export const nativeEexConfigModePredicateHandler=defineNativeFunction(
  {address:'0x004119E7',name:'FUN_004119e7',evidence:'docs/native-main/pseudocode/004119e7.c'},
  (expected:number,configEnabled:boolean,actual:number):0|1|5=>{
    if((expected&0xffff)===0x8000)return 5;
    return configEnabled&&(actual&0xffff)===(expected&0xffff)?1:0;
  }
);

/** Original 0x411A54 opcode 46 battle actor relation predicate. */
export const nativeEexActorRelationHandler=defineNativeFunction(
  {address:'0x00411A54',name:'FUN_00411a54',evidence:'docs/native-main/pseudocode/00411a54.c'},
  (first:number,second:number,relationValue:number,predicate:boolean):0|1|5=>{
    if((first&0xffff)===0x8000||(second&0xffff)===0x8000
      ||(relationValue&0xffff)===0x8000)return 5;
    if((first&0xffff)===0xffff||(second&0xffff)===0xffff||!predicate)return 0;
    const relation=(relationValue&0xffff)===0xffff?0:relationValue&0xffff;
    return ((first&0xffff)<35)===(second&0xffff)<35?
      (relation===0?0:1):(relation===1?0:1);
  }
);

/** Original 0x4158AF opcode 15 scene mode command. */
export const nativeEexSceneModeHandler=defineNativeFunction(
  {address:'0x004158AF',name:'FUN_004158af',evidence:'docs/native-main/pseudocode/004158af.c'},
  (value:number):{status:1|5;mode?:number}=>{
    if((value&0xffff)===0x8000)return {status:5};
    return {status:1,mode:value&255};
  }
);

/** Original 0x414361 opcode 40 scenario runtime-option command. */
export const nativeEexRuntimeOptionHandler=defineNativeFunction(
  {address:'0x00414361',name:'FUN_00414361',evidence:'docs/native-main/pseudocode/00414361.c'},
  (value:number):{status:1|5;value?:number}=>{
    if((value&0xffff)===0x8000)return {status:5};
    return {status:1,value:value&0xffff};
  }
);

/** Original 0x412230 opcode 68 reset script flags and actor-id table. */
export const nativeEexResetActorTableHandler=defineNativeFunction(
  {address:'0x00412230',name:'FUN_00412230',evidence:'docs/native-main/pseudocode/00412230.c'},
  (
    scriptFlags:Uint8Array,actorIds:Int32Array,actorFlags:Uint16Array,
    rosterIds:readonly number[]
  ):1=>{
    scriptFlags.fill(0,0,256);
    actorIds.fill(-1,0,0x73);
    actorFlags.fill(0,0,0x73);
    for(let index=0;index<rosterIds.length&&rosterIds[index]!==0xffff;index++){
      actorIds[index]=rosterIds[index]&0xffff;
    }
    return 1;
  }
);

export interface NativeMapObjectCommand {
  index:number;
  x:number;
  y:number;
  mode:number;
  flag:number;
}

/** Original 0x415E31 opcode 75 map-object placement command. */
export const nativeEexMapObjectHandler=defineNativeFunction(
  {address:'0x00415E31',name:'FUN_00415e31',evidence:'docs/native-main/pseudocode/00415e31.c'},
  (values:readonly number[]):{status:1|5;command?:NativeMapObjectCommand}=>{
    for(const value of values){
      if((value>>>0)===0x80000000||(value&0xffff)===0x8000)return {status:5};
    }
    return {
      status:1,
      command:{
        index:values[0]&0xffff,x:values[1]&255,y:values[2]&255,
        mode:values[3]&255,
        flag:(values[4]&0xffff)===0xffff
          ?0:((values[4]&0xffff)!==0?1:0)
      }
    };
  }
);

export interface NativeMapEffectCommand {
  first:number;
  second:number;
  third:number;
  x:number;
  y:number;
  from:number;
  to:number;
}

/** Original 0x4166EB opcode 88 map effect command. */
export const nativeEexMapEffectCommandHandler=defineNativeFunction(
  {address:'0x004166EB',name:'FUN_004166eb',evidence:'docs/native-main/pseudocode/004166eb.c'},
  (values:readonly number[]):{status:1|5;command?:NativeMapEffectCommand}=>{
    for(const value of values){
      if((value>>>0)===0x80000000||(value&0xffff)===0x8000)return {status:5};
    }
    return {
      status:1,
      command:{
        first:values[0]&255,second:values[1]&0xffff,third:values[2]&255,
        x:values[3]&255,y:values[4]&255,
        from:(values[5]&0xffff)===0xffff?0:values[5]&0xffff,
        to:(values[6]&0xffff)===0xffff?0:values[6]&0xffff
      }
    };
  }
);
