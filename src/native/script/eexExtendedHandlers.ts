import {defineNativeFunction} from '../registry';

/** Original 0x411FDC opcode 2: validates a string argument without display. */
export const nativeEexStringValidationHandler=defineNativeFunction(
  {address:'0x00411FDC',name:'FUN_00411fdc',evidence:'docs/native-main/pseudocode/00411fdc.c'},
  (value:number|Uint8Array):{status:1|5;text?:Uint8Array}=>
    typeof value==='number'?{status:5}:{status:1,text:value}
);

/** Original 0x411748 opcode 4: compares a word with the native selector. */
export const nativeEexSelectionEqualsHandler=defineNativeFunction(
  {address:'0x00411748',name:'FUN_00411748',evidence:'docs/native-main/pseudocode/00411748.c'},
  (expected:number,selected:number):boolean|5=>
    (expected&0xffff)===0x8000?5:(expected&0xffff)===(selected&0xffff)
);

/** Original 0x415C46 opcode 7: consume the pending event flag. */
export const nativeEexConsumeEventFlagHandler=defineNativeFunction(
  {address:'0x00415C46',name:'FUN_00415c46',evidence:'docs/native-main/pseudocode/00415c46.c'},
  (flag:number):{consumed:boolean;next:0}=>({
    consumed:(flag>>>0)!==0,
    next:0
  })
);

/** Original 0x415AD7 opcode 10: clear all 256 interpreter dwords. */
export const nativeEexClearInterpreterTableHandler=defineNativeFunction(
  {address:'0x00415AD7',name:'FUN_00415ad7',evidence:'docs/native-main/pseudocode/00415ad7.c'},
  (table:Uint32Array):1=>{
    table.fill(0,0,256);
    return 1;
  }
);

/** Original 0x41590D opcode 16: refresh scene state and return 1. */
export const nativeEexSceneRefreshHandler=defineNativeFunction(
  {address:'0x0041590D',name:'FUN_0041590d',evidence:'docs/native-main/pseudocode/0041590d.c'},
  ():1=>1
);

/** Original 0x411FA5 opcode 19: compare a dword against native runtime state. */
export const nativeEexDwordEqualsHandler=defineNativeFunction(
  {address:'0x00411FA5',name:'FUN_00411fa5',evidence:'docs/native-main/pseudocode/00411fa5.c'},
  (expected:number,actual:number):boolean|5=>
    (expected>>>0)===0x80000000?5:expected>>>0===actual>>>0
);

export interface NativeEexTextResult {
  status:1|5;
  text?:Uint8Array;
}

/** Original 0x413A5A opcode 22 fixed-position text handler. */
export const nativeEexPositionedTextHandler=defineNativeFunction(
  {address:'0x00413A5A',name:'FUN_00413a5a',evidence:'docs/native-main/pseudocode/00413a5a.c'},
  (text:number|Uint8Array):NativeEexTextResult=>
    typeof text==='number'?{status:5}:{status:1,text}
);

/** Original 0x413B07 opcode 24 alternate battle text handler. */
export const nativeEexBattleTextAltHandler=defineNativeFunction(
  {address:'0x00413B07',name:'FUN_00413b07',evidence:'docs/native-main/pseudocode/00413b07.c'},
  (text:number|Uint8Array):NativeEexTextResult=>
    typeof text==='number'?{status:5}:{status:1,text}
);

/** Original 0x413BD1 opcode 25 scenario-text buffer write. */
export const nativeEexScenarioTextHandler=defineNativeFunction(
  {address:'0x00413BD1',name:'FUN_00413bd1',evidence:'docs/native-main/pseudocode/00413bd1.c'},
  (text:number|Uint8Array):NativeEexTextResult=>
    typeof text==='number'?{status:5}:{status:1,text}
);

/** Original 0x413C0E opcode 26 conditional battle message. */
export const nativeEexConditionalTextHandler=defineNativeFunction(
  {address:'0x00413C0E',name:'FUN_00413c0e',evidence:'docs/native-main/pseudocode/00413c0e.c'},
  (text:number|Uint8Array,predicate:boolean):NativeEexTextResult=>{
    if(typeof text==='number')return {status:5};
    return predicate?{status:1,text}:{status:1};
  }
);

/** Original 0x413EBD opcode 28 scene-mode refresh and return 1. */
export const nativeEexSceneModeRefreshHandler=defineNativeFunction(
  {address:'0x00413EBD',name:'FUN_00413ebd',evidence:'docs/native-main/pseudocode/00413ebd.c'},
  ():1=>1
);

/** Original 0x413652 opcode 47 presentation table clear and return 1. */
export const nativeEexClearPresentationHandler=defineNativeFunction(
  {address:'0x00413652',name:'FUN_00413652',evidence:'docs/native-main/pseudocode/00413652.c'},
  ():1=>1
);
