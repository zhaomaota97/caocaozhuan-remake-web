import {defineNativeFunction} from '../registry';
import {nativeInitializeGlobalVectorValue} from './recordLeaves';
import {nativePumpWindowMessages} from './windowMessages';
import {
  nativeThunk47c626,type NativeThunkDispatchHost
} from './thunks';

export interface NativeThreadState {
  bytes:Uint8Array;
}

function readThreadDword(state:NativeThreadState,offset:number):number{
  if(offset+4>state.bytes.length){
    throw new RangeError('Native thread state is truncated');
  }
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).getInt32(offset,true);
}

function writeThreadDword(
  state:NativeThreadState,offset:number,value:number
):void{
  if(offset+4>state.bytes.length){
    throw new RangeError('Native thread state is truncated');
  }
  new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).setInt32(offset,value|0,true);
}

export interface NativeThreadHost {
  getExitCodeThread(handle:number):number;
  terminateThread(handle:number):void;
  pumpMessage():void;
  exitThread(code:number):void;
}

/** Original 0x47C32A worker-thread completion predicate. */
export const nativeGetThreadStatus=defineNativeFunction(
  {
    address:'0x0047C32A',
    name:'FUN_0047c32a',
    evidence:'docs/native-main/pseudocode/0047c32a.c'
  },
  (state:NativeThreadState,host:NativeThreadHost):0|1=>{
    const handle=readThreadDword(state,0);
    if(handle===0)return 1;
    return host.getExitCodeThread(handle)===0x103?0:1;
  }
);

/** Original 0x47C521 forwarding wrapper over 0x47C32A. */
export const nativeForwardThreadStatus=defineNativeFunction(
  {
    address:'0x0047C521',
    name:'FUN_0047c521',
    evidence:'docs/native-main/pseudocode/0047c521.c'
  },
  (state:NativeThreadState,host:NativeThreadHost):0|1=>
    nativeGetThreadStatus(state,host)
);

/** Original 0x47C434 terminate-thread and clear state. */
export const nativeTerminateWorkerThread=defineNativeFunction(
  {
    address:'0x0047C434',
    name:'FUN_0047c434',
    evidence:'docs/native-main/pseudocode/0047c434.c'
  },
  (state:NativeThreadState,host:NativeThreadHost):void=>{
    const handle=readThreadDword(state,0);
    if(handle===0)return;
    host.terminateThread(handle);
    writeThreadDword(state,0,0);
    writeThreadDword(state,8,0);
  }
);

/** Original 0x47C468 graceful worker shutdown and message pumping. */
export const nativeShutdownWorkerThread=defineNativeFunction(
  {
    address:'0x0047C468',
    name:'FUN_0047c468',
    evidence:'docs/native-main/pseudocode/0047c468.c'
  },
  (state:NativeThreadState,host:NativeThreadHost):void=>{
    if(readThreadDword(state,0)===0)return;
    writeThreadDword(state,0xc,1);
    if(readThreadDword(state,8)===0){
      nativeTerminateWorkerThread(state,host);
    }
    while(readThreadDword(state,0)!==0)host.pumpMessage();
  }
);

export type NativeThreadExitResult='exited'|'drained'|'idle';

/** Original 0x47C3CC worker entry exit/drain path. */
export const nativeExitWorkerThread=defineNativeFunction(
  {
    address:'0x0047C3CC',
    name:'FUN_0047c3cc',
    evidence:'docs/native-main/pseudocode/0047c3cc.c'
  },
  (state:NativeThreadState,host:NativeThreadHost):NativeThreadExitResult=>{
    if(readThreadDword(state,0xc)!==0){
      writeThreadDword(state,8,0);
      writeThreadDword(state,0xc,0);
      writeThreadDword(state,0,0);
      host.exitThread(0);
      return 'exited';
    }
    if(readThreadDword(state,0x10)===0)return 'idle';
    writeThreadDword(state,0x14,1);
    while(readThreadDword(state,0x10)!==0)host.pumpMessage();
    writeThreadDword(state,0x14,0);
    return 'drained';
  }
);

export interface NativeThreadGlobalHost
  extends NativeThreadHost,NativeThunkDispatchHost {}

/** Original 0x47C608 global vector initialization and thread registration. */
export const nativeInitializeThreadGlobals=defineNativeFunction(
  {
    address:'0x0047C608',
    name:'FUN_0047c608',
    evidence:'docs/native-main/pseudocode/0047c608.c'
  },
  (record:NativeThreadState,host:NativeThreadGlobalHost):void=>{
    nativeInitializeGlobalVectorValue(record);
    nativeThunk47c626(host);
  }
);
