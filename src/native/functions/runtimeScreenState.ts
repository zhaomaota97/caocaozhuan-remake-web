import {defineNativeFunction} from '../registry';
import {nativeRuntimeModeIsThree} from './accessors';
import {
  nativeConfigSetByte00,nativeConfigSetByte01
} from './recordFields';
import {
  nativeDestroyItemDescriptor,nativeInitializeItemDescriptor,
  type NativeItemDescriptorLifecycleHost,
  type NativeItemDescriptorRecord
} from './itemRecordLifecycle';
import {nativeOpenIndexedDialog} from './modalDialog';
import type {NativeMenuDialogOpenHost} from './menuDialog';

export interface NativeRuntimeModeState {
  runtimeMode:{bytes:Uint8Array};
  flags:{value:number};
}

/**
 * Original 0x40BBD0: store the requested mode bytes and mark the runtime
 * state refreshed. Mode three forces the second byte to 0xFF.
 */
export const nativeSetRuntimeScreenMode40bbd0=defineNativeFunction(
  {
    address:'0x0040BBD0',name:'FUN_0040bbd0',
    evidence:'docs/native-main/pseudocode/0040bbd0.c'
  },
  (state:NativeRuntimeModeState,first:number,second:number):void=>{
    nativeConfigSetByte00(state.runtimeMode,first);
    if(nativeRuntimeModeIsThree(state.runtimeMode)){
      nativeConfigSetByte01(state.runtimeMode,0xff);
    }else{
      nativeConfigSetByte01(state.runtimeMode,second);
    }
    state.flags.value=(state.flags.value|2)|0;
  }
);

export interface NativeDescriptorDialogHost
  extends NativeItemDescriptorLifecycleHost,NativeMenuDialogOpenHost {
  mainWindow():unknown;
}

/**
 * Original 0x40BEF7: construct the 0x40-byte descriptor object, open indexed
 * dialog 0xA7 and destroy the object in native order.
 */
export const nativeOpenDescriptorDialog40bef7=defineNativeFunction(
  {
    address:'0x0040BEF7',name:'FUN_0040bef7',
    evidence:'docs/native-main/pseudocode/0040bef7.c'
  },
  (
    parent:unknown,index:number,first:number,second:number,
    host:NativeDescriptorDialogHost
  ):void=>{
    const record:NativeItemDescriptorRecord={bytes:new Uint8Array(0x40)};
    nativeInitializeItemDescriptor(record,host);
    nativeOpenIndexedDialog(
      record,parent,index>>>0,first,second,host
    );
    nativeDestroyItemDescriptor(record,host);
  }
);

/** Original 0x40BED8 main-window wrapper for 0x40BEF7. */
export const nativeOpenMainDescriptorDialog40bed8=defineNativeFunction(
  {
    address:'0x0040BED8',name:'FUN_0040bed8',
    evidence:'docs/native-main/pseudocode/0040bed8.c'
  },
  (
    index:number,first:number,second:number,
    host:NativeDescriptorDialogHost
  ):void=>{
    nativeOpenDescriptorDialog40bef7(
      host.mainWindow(),index,first,second,host
    );
  }
);
