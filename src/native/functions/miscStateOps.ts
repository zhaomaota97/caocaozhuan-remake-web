import {defineNativeFunction} from '../registry';
import {
  nativeForwardThreadStatus,type NativeThreadHost,
  type NativeThreadState
} from './threadState';
import {nativePumpWindowMessages} from './windowMessages';
import {
  nativeThunk449a9f,nativeThunk449aae,type NativeThunkDispatchHost
} from './thunks';

export interface NativeThreadWaitHost
  extends NativeThreadHost {pumpOne():void;}

/** Original 0x44C36B wait until the worker thread reports completion. */
export const nativeWaitForWorkerThread44c36b=defineNativeFunction(
  {
    address:'0x0044C36B',name:'FUN_0044c36b',
    evidence:'docs/native-main/pseudocode/0044c36b.c'
  },
  (state:NativeThreadState,host:NativeThreadWaitHost):void=>{
    while(!nativeForwardThreadStatus(state,host)){
      nativePumpWindowMessages(host);
    }
  }
);

export interface NativeBattleWindowState {
  bytes:Uint8Array;
}

export interface NativeBattleWindowHost {
  showWindow(window:unknown,command:number):void;
}

/** Original 0x44A3F6 battle-window hide state. */
export const nativeHideBattleWindow44a3f6=defineNativeFunction(
  {
    address:'0x0044A3F6',name:'FUN_0044a3f6',
    evidence:'docs/native-main/pseudocode/0044a3f6.c'
  },
  (
    state:NativeBattleWindowState,window:unknown,
    host:NativeBattleWindowHost
  ):void=>{
    if(state.bytes.length<0x19){
      throw new RangeError('Native battle-window state is truncated');
    }
    const view=new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    );
    view.setUint32(0x14,1,true);
    state.bytes[0x18]=0;
    host.showWindow(window,0);
  }
);

/** Original 0x449A90 two-thunk resource operation. */
export const nativeRunThunks449a90=defineNativeFunction(
  {
    address:'0x00449A90',name:'FUN_00449a90',
    evidence:'docs/native-main/pseudocode/00449a90.c'
  },
  (host:NativeThunkDispatchHost):void=>{
    nativeThunk449a9f(host);
    nativeThunk449aae(host);
  }
);
