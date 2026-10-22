import {defineNativeFunction} from '../registry';
import {
  nativeFormatTextVarargs,type NativeFormatArgument
} from './textFormat';

export const NATIVE_ERROR_MESSAGE_TITLE='\u4e09\u56fd\u5fd7\u66f9\u64cd\u4f20 '
  +'\u6267\u884c\u9519\u8bef';
export const NATIVE_ERROR_MESSAGE_FLAGS=0x2030;

export interface NativeMessageBoxHost {
  mainWindow():unknown;
  showMessageBox(
    window:unknown,text:string,title:string,flags:number
  ):number;
}

/** Original 0x474BD7 formatted native error MessageBox wrapper. */
export const nativeShowErrorMessage=defineNativeFunction(
  {
    address:'0x00474BD7',name:'FUN_00474bd7',
    evidence:'docs/native-main/pseudocode/00474bd7.c; Ekd5.exe:0x48E894'
  },
  (
    format:Uint8Array,args:readonly NativeFormatArgument[],
    host:NativeMessageBoxHost
  ):number=>{
    const bytes=nativeFormatTextVarargs(format,args);
    const text=new TextDecoder('gbk').decode(bytes);
    return host.showMessageBox(
      host.mainWindow(),text,NATIVE_ERROR_MESSAGE_TITLE,
      NATIVE_ERROR_MESSAGE_FLAGS
    );
  }
);

export interface NativeConfirmResourceHost {
  prepare():unknown;
  showConfirm(
    state:unknown,parent:unknown,param2:unknown,
    text:unknown,resource:number,param4:unknown
  ):number;
}

/** Original 0x474B0F resource-0x154 confirmation wrapper. */
export const nativeShowResourceConfirm=defineNativeFunction(
  {
    address:'0x00474B0F',name:'FUN_00474b0f',
    evidence:'docs/native-main/pseudocode/00474b0f.c'
  },
  (
    parent:unknown,param2:unknown,text:unknown,param4:unknown,
    host:NativeConfirmResourceHost
  ):boolean=>{
    const state=host.prepare();
    const result=host.showConfirm(
      state,parent,param2,text??0x0048e848,0x154,param4
    );
    return result===6;
  }
);

/** Original 0x474B78 resource-0x153 confirmation wrapper. */
export const nativeShowResourceNotice=defineNativeFunction(
  {
    address:'0x00474B78',name:'FUN_00474b78',
    evidence:'docs/native-main/pseudocode/00474b78.c'
  },
  (
    parent:unknown,param2:unknown,text:unknown,param4:unknown,
    host:NativeConfirmResourceHost
  ):void=>{
    const state=host.prepare();
    host.showConfirm(
      state,parent,param2,text,0x153,param4
    );
  }
);
