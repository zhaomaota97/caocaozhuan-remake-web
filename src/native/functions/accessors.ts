import {defineNativeFunction} from '../registry';
import {nativeConfigSetByte01} from './recordFields';
import type {NativeRecord} from './recordFields';

export interface NativeByteRecord {
  bytes:Uint8Array;
}

function nativeByte(record:NativeByteRecord,offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined)throw new RangeError(`Native record byte +0x${offset.toString(16)} is missing`);
  return value;
}

/** Original 0x418C90 record accessor at +0x0C. */
export const nativeRecordByte0c=defineNativeFunction(
  {address:'0x00418C90',name:'FUN_00418c90',evidence:'docs/native-main/pseudocode/00418c90.c'},
  (record:NativeByteRecord):number=>nativeByte(record,0x0c)
);

/** Original 0x425AB0 effect accessor at +0x0B. */
export const nativeEffectRelation=defineNativeFunction(
  {address:'0x00425AB0',name:'FUN_00425ab0',evidence:'docs/native-main/pseudocode/00425ab0.c'},
  (record:NativeByteRecord):number=>nativeByte(record,0x0b)
);

/** Original 0x425AD0 effect/runtime accessor at +0x0E. */
export const nativeRecordByte0e=defineNativeFunction(
  {address:'0x00425AD0',name:'FUN_00425ad0',evidence:'docs/native-main/pseudocode/00425ad0.c'},
  (record:NativeByteRecord):number=>nativeByte(record,0x0e)
);

/** Original 0x425B50 effect accessor at +0x0D. */
export const nativeEffectShape=defineNativeFunction(
  {address:'0x00425B50',name:'FUN_00425b50',evidence:'docs/native-main/pseudocode/00425b50.c'},
  (record:NativeByteRecord):number=>nativeByte(record,0x0d)
);

/** Original 0x406610 class/unit accessor at +0x2B. */
export const nativeUnitByte2b=defineNativeFunction(
  {address:'0x00406610',name:'FUN_00406610',evidence:'docs/native-main/pseudocode/00406610.c'},
  (record:NativeByteRecord):number=>nativeByte(record,0x2b)
);

/** Original 0x4066E0 masked state query at +0x1E. */
export const nativeUnitStateMask=defineNativeFunction(
  {address:'0x004066E0',name:'FUN_004066e0',evidence:'docs/native-main/pseudocode/004066e0.c'},
  (record:NativeByteRecord,mask:number):number=>nativeByte(record,0x1e)&(mask&255)
);

/** Original 0x425AF0 masked flag query at +0x0D. */
export const nativeUnitFlagMask=defineNativeFunction(
  {address:'0x00425AF0',name:'FUN_00425af0',evidence:'docs/native-main/pseudocode/00425af0.c'},
  (record:NativeByteRecord,mask:number):boolean=>{
    const value=mask&255;
    return (nativeByte(record,0x0d)&value)===value;
  }
);

/** Original 0x40B922: DAT_004AC63C is the runtime display-mode byte. */
export const nativeRuntimeModeIsThree=defineNativeFunction(
  {address:'0x0040B922',name:'FUN_0040b922',evidence:'docs/native-main/pseudocode/0040b922.c'},
  (runtimeMode:NativeByteRecord):boolean=>nativeByte(runtimeMode,0)===3
);

/**
 * Original 0x455FFD configuration gate. Runtime mode three allows the byte
 * write to configuration +1 and returns one; other modes return -1 unchanged.
 */
export const nativeConfigureRuntimeMode=defineNativeFunction(
  {
    address:'0x00455FFD',
    name:'FUN_00455ffd',
    evidence:'docs/native-main/pseudocode/00455ffd.c'
  },
  (
    runtimeMode:NativeByteRecord,config:NativeRecord,value:number
  ):1|-1=>{
    if(!nativeRuntimeModeIsThree(runtimeMode))return -1;
    nativeConfigSetByte01(config,value);
    return 1;
  }
);
