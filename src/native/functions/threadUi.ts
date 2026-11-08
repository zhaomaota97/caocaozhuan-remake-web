import {defineNativeFunction} from '../registry';
import {nativeResumeWorkerThread} from './miscUiControllers';
import {
  nativeSetRecordDword18,nativeSetRecordDword20
} from './recordLeaves';
import {nativeGetThreadStatus} from './threadState';
import {nativePumpWindowMessages} from './windowMessages';

export interface NativeUiThreadState {
  bytes:Uint8Array;
}

export interface NativeUiThreadHost {
  createThread(
    startRoutine:string,flags:number
  ):{handle:number;threadId:number};
  setThreadPriority(handle:number,priority:number):boolean;
  getExitCodeThread(handle:number):number;
  resumeThread(handle:number):void;
  pumpOne():void;
  call(address:string,...args:unknown[]):number;
}

function readUiThreadDword(
  state:NativeUiThreadState,offset:number
):number{
  if(offset+4>state.bytes.length){
    throw new RangeError('Native UI-thread state is truncated');
  }
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).getInt32(offset,true);
}

function writeUiThreadDword(
  state:NativeUiThreadState,offset:number,value:number
):void{
  if(offset+4>state.bytes.length){
    throw new RangeError('Native UI-thread state is truncated');
  }
  new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).setInt32(offset,value|0,true);
}

/**
 * Original 0x47C2AA UI thread creation and priority update.
 */
export const nativeCreateUiThread47c2aa=defineNativeFunction(
  {
    address:'0x0047C2AA',name:'FUN_0047c2aa',
    evidence:
      'docs/native-main/pseudocode/0047c2aa.c; suspended creation, +4 thread ' +
      'id, priority and +8 reset order'
  },
  (
    state:NativeUiThreadState,startRoutine:string,priority:number,
    host:NativeUiThreadHost
  ):void=>{
    const thread=host.createThread(startRoutine,4);
    writeUiThreadDword(state,0,thread.handle);
    writeUiThreadDword(state,4,thread.threadId);
    if(thread.handle===0){
      host.call('42b5f0',1);
      return;
    }
    nativeSetUiThreadPriority47c2ff(
      state,priority,host
    );
    writeUiThreadDword(state,8,0);
  }
);

/** Original 0x47C2FF thread-priority setter with fatal gap. */
export const nativeSetUiThreadPriority47c2ff=defineNativeFunction(
  {
    address:'0x0047C2FF',name:'FUN_0047c2ff',
    evidence:'docs/native-main/pseudocode/0047c2ff.c'
  },
  (
    state:NativeUiThreadState,priority:number,
    host:Pick<NativeUiThreadHost,'setThreadPriority'|'call'>
  ):void=>{
    if(!host.setThreadPriority(readUiThreadDword(state,0),priority)){
      host.call('42b5f0',1);
    }
  }
);

/** Original 0x47C647 thread entry result adapter. */
export const nativeUiThreadEntry47c647=defineNativeFunction(
  {
    address:'0x0047C647',name:'FUN_0047c647',
    evidence:'docs/native-main/pseudocode/0047c647.c'
  },
  (host:{call(address:string,...args:unknown[]):number}):number=>
    host.call('47c66b')===0?-1:0
);

/**
 * Original 0x47C66B 0x384000-byte auxiliary UI file loader.
 */
export const nativeUiThreadLoad47c66b=defineNativeFunction(
  {
    address:'0x0047C66B',name:'FUN_0047c66b',
    evidence:
      'docs/native-main/pseudocode/0047c66b.c; local file-state identity, ' +
      '0x384000 read and close/free order'
  },
  (host:{call(address:string,...args:unknown[]):number}):0|1=>{
    const fileState={};
    host.call('403320',fileState);
    const fileName=host.call('47c534',0x004b7558);
    const destination=host.call('47c556',0x004b7558);
    if(host.call('418f5c',fileState,fileName,0)===0){
      host.call('418f49',fileState);
      return 0;
    }
    if(host.call('419167',fileState,destination,0x384000)===0){
      host.call('4192c5',fileState);
      host.call('418f49',fileState);
      return 0;
    }
    host.call('4192c5',fileState);
    host.call('47c5a9');
    host.call('418f49',fileState);
    return 1;
  }
);

/**
 * Original 0x47C5B4 auxiliary thread start transaction.
 */
export const nativeStartUiThread47c5b4=defineNativeFunction(
  {
    address:'0x0047C5B4',name:'FUN_0047c5b4',
    evidence:
      'docs/native-main/pseudocode/0047c5b4.c; exact wait/pump, +0x18/+0x20 ' +
      'writes, suspended start and resume gate'
  },
  (
    state:NativeUiThreadState,first:number,second:number,
    host:NativeUiThreadHost
  ):1=>{
    const threadHost={
      getExitCodeThread:(handle:number)=>host.getExitCodeThread(handle),
      terminateThread:()=>{},
      pumpMessage:()=>{},
      exitThread:()=>{}
    };
    while(nativeGetThreadStatus(state,threadHost)===0){
      nativePumpWindowMessages(host);
    }
    nativeSetRecordDword18(state,first|0);
    nativeSetRecordDword20(state,second|0);
    nativeCreateUiThread47c2aa(
      state,'47c647',1,host
    );
    nativeResumeWorkerThread(state,{
      suspendThread:()=>{},
      resumeThread:(handle:number)=>host.resumeThread(handle)
    });
    return 1;
  }
);
