import {defineNativeFunction} from '../registry';

/** Original 0x4121ED opcode 34 UI parameter write. */
export const nativeEexUiParameterHandler=defineNativeFunction(
  {address:'0x004121ED',name:'FUN_004121ed',evidence:'docs/native-main/pseudocode/004121ed.c'},
  (value:number):{status:1|5;value?:number}=>{
    if((value&0xffff)===0x8000)return {status:5};
    return {status:1,value:value&0xffff};
  }
);

/** Original 0x414D15 opcode 82 actor status byte write. */
export const nativeEexActorStatusHandler=defineNativeFunction(
  {address:'0x00414D15',name:'FUN_00414d15',evidence:'docs/native-main/pseudocode/00414d15.c'},
  (unitValue:number,statusValue:number):{
    status:1|5;command?:{unitId:number;status:number}
  }=>{
    if((unitValue&0xffff)===0x8000||(statusValue&0xffff)===0x8000)return {status:5};
    return {status:1,command:{unitId:unitValue&0xffff,status:statusValue&255}};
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
