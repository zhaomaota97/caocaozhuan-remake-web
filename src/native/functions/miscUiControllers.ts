import {defineNativeFunction} from '../registry';
import {
  nativeEquipmentWindowProc,
  type NativeEquipmentWindowProcHost,
  type NativeEquipmentWindowProcState
} from './equipmentWindowProc';
import {
  nativeSetRecordDword00_45f650
} from './recordLeaves';
import type {NativeLeafRecord} from './recordLeaves';

export interface NativeLevelBadgeHost {
  invokeSlot54(first:number,second:number):number;
}

/**
 * Original 0x46CC75 level badge text and foreground color. Thresholds are
 * evaluated strictly from lowest to highest in the native order.
 */
export const nativeFormatLevelBadge=defineNativeFunction(
  {
    address:'0x0046CC75',name:'FUN_0046cc75',
    evidence:'docs/native-main/pseudocode/0046cc75.c'
  },
  (
    host:NativeLevelBadgeHost,first:number,second:number
  ):{text:string;color:number}=>{
    const value=host.invokeSlot54(first,second);
    if(value<1)return {text:'--',color:0x100001e};
    if(value<9)return {text:'\u00d7',color:0x1000075};
    if(value<10)return {text:'\u25b3',color:0x100003d};
    if(value<11)return {text:'\u25cb',color:0x100005b};
    if(value<12)return {text:'\u25ce',color:0x1000026};
    return {text:'\u2605',color:0x1000024};
  }
);

export interface NativeEquipmentControllerGlobal {
  controller?:NativeLeafRecord;
}

export interface NativeEquipmentControllerHost
  extends NativeEquipmentWindowProcHost {
  equipmentWindowProcHost():NativeEquipmentWindowProcHost;
}

/**
 * Original 0x46CF36 global controller forwarding window procedure. Dialog
 * initialization stores lParam as the controller and its dialog handle; a
 * close dispatches through the controller before clearing both references.
 */
export const nativeEquipmentControllerWindowProc=defineNativeFunction(
  {
    address:'0x0046CF36',name:'FUN_0046cf36',
    evidence:'docs/native-main/pseudocode/0046cf36.c'
  },
  (
    global:NativeEquipmentControllerGlobal,
    window:unknown,message:number,wParam:number,lParam:number,
    host:NativeEquipmentControllerHost
  ):number=>{
    if(message===0x110){
      const controller=lParam as unknown as NativeLeafRecord|undefined;
      global.controller=controller;
      if(controller){
        nativeSetRecordDword00_45f650(controller,Number(window)>>>0);
      }
    }else if(message===2){
      if(global.controller){
        nativeEquipmentWindowProc(
          global.controller as unknown as NativeEquipmentWindowProcState,
          window,2,wParam,lParam,host.equipmentWindowProcHost()
        );
        nativeSetRecordDword00_45f650(global.controller,0);
      }
      global.controller=undefined;
      return 0;
    }
    if(!global.controller)return 0;
    return nativeEquipmentWindowProc(
      global.controller as unknown as NativeEquipmentWindowProcState,
      window,message,wParam,lParam,host.equipmentWindowProcHost()
    );
  }
);

export interface NativeThreadSuspendState {
  bytes:Uint8Array;
}

export interface NativeThreadSuspendHost {
  suspendThread(handle:number):void;
  resumeThread(handle:number):void;
}

function threadDword(state:NativeThreadSuspendState,offset:number):number{
  if(offset+4>state.bytes.length){
    throw new RangeError('Native thread state is truncated');
  }
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).getInt32(offset,true);
}

function writeThreadDword(
  state:NativeThreadSuspendState,offset:number,value:number
):void{
  if(offset+4>state.bytes.length){
    throw new RangeError('Native thread state is truncated');
  }
  new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).setInt32(offset,value|0,true);
}

/** Original 0x47C368 suspend a live running worker. */
export const nativeSuspendWorkerThread=defineNativeFunction(
  {
    address:'0x0047C368',name:'FUN_0047c368',
    evidence:'docs/native-main/pseudocode/0047c368.c'
  },
  (state:NativeThreadSuspendState,host:NativeThreadSuspendHost):void=>{
    const handle=threadDword(state,0);
    if(handle!==0&&threadDword(state,8)!==0){
      host.suspendThread(handle);
      writeThreadDword(state,8,0);
    }
  }
);

/** Original 0x47C39A resume a live suspended worker. */
export const nativeResumeWorkerThread=defineNativeFunction(
  {
    address:'0x0047C39A',name:'FUN_0047c39a',
    evidence:'docs/native-main/pseudocode/0047c39a.c'
  },
  (state:NativeThreadSuspendState,host:NativeThreadSuspendHost):void=>{
    const handle=threadDword(state,0);
    if(handle!==0&&threadDword(state,8)===0){
      host.resumeThread(handle);
      writeThreadDword(state,8,1);
    }
  }
);
