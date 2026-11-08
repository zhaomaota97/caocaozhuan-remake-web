import {defineNativeFunction} from '../registry';
import {
  nativeReadInterpreterWord40fce2,
  type NativeTextInterpreterRecord
} from '../functions/textInterpreter';

const NATIVE_EEX_HANDLER_TARGETS=(()=>{
  const values=`
    0 0 411fdc 4112df 411748 4117a1 415b45 415c46 41431e 415b0f
    415ad7 4142b2 4143a4 4143ae 415890 4158af 41590d 415c67
    411db9 411fa5 413661 413911 413a5a 413ab4 413b07 413bd1
    413c0e 413c56 413ebd 413ee2 413ef1 414257 416fd8 413efb
    4121ed 4157b4 41581c 411b50 411c36 413d13 414361 417143
    4171ff 4172bb 417315 4119e7 411a54 413652 413010 41311c
    4132d4 4134c9 413567 4135de 4112e9 4118d4 412006 414b62
    4149f7 4148fe 415cbf 4143c2 416319 411652 4116ee 41149d
    411d63 411d8e 412230 4122f1 4125c5 4129a4 412dd6 415795
    415d92 415e31 414f42 4150e7 4146d4 415f65 416129 41626a
    414d15 41557b 415771 41591c 414f03 414ec4 4166eb 41688b
    416c97 416cbb 416e17 417068 4174a2 4175e8 4175fc 4176a8
    4176bc 417701 4177b6 417826 4178c6 413b3d 417535 413a05
    416dfa 41405b
  `.trim().split(/\s+/).map(value=>value==='0'?undefined:
    `0x${value.padStart(8,'0')}`);
  if(values.length!==0x6c)throw new Error('Native EEX dispatch table is invalid');
  return values;
})();

const NATIVE_EEX_PASSES_INTERPRETER=(()=>{
  const values=`
    0 0 2 1 2 2 2 1 2 2 2 2 1 1 1 2 1 2 2 2 2 2 2 2
    2 2 2 2 1 1 1 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 1
    2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2 2
    2 1 2 2 2 2 2 2 2 1 2 2 1 2 2 2 2 2 1 2 2 2 2 1
    2 1 2 2 2 2 2 2 2 2 1 2
  `.trim().split(/\s+/).map(Number);
  if(values.length!==0x6c)throw new Error('Native EEX argument table is invalid');
  return values;
})();

export interface NativeEexDispatchHost {
  dispatch(
    target:string,interpreter:NativeTextInterpreterRecord|undefined
  ):number;
}

/**
 * Original 0x4109EF EEX opcode dispatcher.
 *
 * Opcode zero returns three and opcode one returns four without a handler.
 * Opcodes 2 through 0x6B dispatch through the complete native jump table;
 * handlers marked by the second table receive the interpreter pointer. Every
 * other opcode returns five.
 */
export const nativeDispatchEexHandler4109ef=defineNativeFunction(
  {
    address:'0x004109EF',
    name:'FUN_004109ef',
    evidence:
      'docs/native-main/pseudocode/004109ef.c; complete 0x6C-target table ' +
      'and interpreter-argument mask'
  },
  (
    interpreter:NativeTextInterpreterRecord,
    host:NativeEexDispatchHost
  ):number=>{
    const opcode=nativeReadInterpreterWord40fce2(interpreter)&0xffff;
    if(opcode===0)return 3;
    if(opcode===1)return 4;
    const target=NATIVE_EEX_HANDLER_TARGETS[opcode];
    if(!target)return 5;
    return host.dispatch(
      target,
      NATIVE_EEX_PASSES_INTERPRETER[opcode]===2?interpreter:undefined
    )|0;
  }
);
