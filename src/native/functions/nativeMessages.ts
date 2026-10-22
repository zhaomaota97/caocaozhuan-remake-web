import {defineNativeFunction} from '../registry';
import {
  nativeFormatLegacyMessage,nativeFormatTextVarargs,
  type NativeFormatArgument
} from './textFormat';
import type {NativeTextState} from './textState';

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

export interface NativeFixedResourceConfirmHost
  extends NativeConfirmResourceHost {
  confirmParent():unknown;
}

/**
 * Original 0x474AF0 fixed-parent confirmation wrapper. The native body does
 * not modify EAX after 0x474B0F, so its boolean return value is observable by
 * caller 0x474BA7 even though Ghidra labels this function void.
 */
export const nativeShowFixedResourceConfirm=defineNativeFunction(
  {
    address:'0x00474AF0',name:'FUN_00474af0',
    evidence:'docs/native-main/pseudocode/00474af0.c; Ekd5.exe:0x474AF0'
  },
  (
    param1:unknown,param2:unknown,param3:unknown,
    host:NativeFixedResourceConfirmHost
  ):boolean=>nativeShowResourceConfirm(
    host.confirmParent(),param1,param2,param3,host
  )
);

/** Original 0x474B59 fixed-parent notice wrapper. */
export const nativeShowFixedResourceNotice=defineNativeFunction(
  {
    address:'0x00474B59',name:'FUN_00474b59',
    evidence:'docs/native-main/pseudocode/00474b59.c'
  },
  (
    param1:unknown,param2:unknown,param3:unknown,
    host:NativeFixedResourceConfirmHost
  ):void=>nativeShowResourceNotice(
    host.confirmParent(),param1,param2,param3,host
  )
);

export interface NativeFormattedMessageHost {
  drainMessages():void;
  flushMessages():void;
  showNotice(text:Uint8Array,param2:number,param3:number):void;
  showConfirm(text:Uint8Array,param2:number,param3:number):boolean;
  showCentered(text:Uint8Array):void;
  sendLeftButtonUp():void;
}

/** Original 0x42F699 formatted message dispatch and message-pump ordering. */
export const nativeShowFormattedNativeMessage=defineNativeFunction(
  {
    address:'0x0042F699',name:'FUN_0042f699',
    evidence:'docs/native-main/pseudocode/0042f699.c'
  },
  (
    mode:number,state:NativeTextState,format:Uint8Array,
    args:readonly NativeFormatArgument[],host:NativeFormattedMessageHost
  ):number=>{
    nativeFormatLegacyMessage(state,format,args);
    host.drainMessages();
    host.flushMessages();
    if(mode===0){
      host.showNotice(state.bytes,0,1);
      host.sendLeftButtonUp();
      return 1;
    }
    if(mode===1){
      const result=host.showConfirm(state.bytes,0,1);
      host.sendLeftButtonUp();
      return result?1:0;
    }
    if(mode===2){
      host.showCentered(state.bytes);
      host.sendLeftButtonUp();
    }
    return 1;
  }
);
