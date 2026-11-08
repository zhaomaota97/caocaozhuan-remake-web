import {defineNativeFunction} from '../registry';
import {
  nativeInitializeControlLifecycle,
  type NativeControlLifecycleGlobal
} from './toolbarControl';

export interface NativeItemControlRecord {
  bytes:Uint8Array;
}

function readU32(record:NativeItemControlRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native item control is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

function writeU32(
  record:NativeItemControlRecord,offset:number,value:number
):void{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native item control is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

/** Original 0x40E410 control/lifecycle subobject constructor. */
export const nativeInitializeItemControl=defineNativeFunction(
  {
    address:'0x0040E410',
    name:'FUN_0040e410',
    evidence:'docs/native-main/pseudocode/0040e410.c'
  },
  (
    record:NativeItemControlRecord,
    global:NativeControlLifecycleGlobal
  ):void=>{
    const state={
      currentVtable:readU32(record,0),
      window:readU32(record,8),
      oldWindowProc:readU32(record,4),
      controller:record
    };
    nativeInitializeControlLifecycle(state,global);
    writeU32(record,0,0x004865e0);
    writeU32(record,4,state.oldWindowProc);
    writeU32(record,8,state.window);
    writeU32(record,0xc,0);
    writeU32(record,0x10,0);
    writeU32(record,0x14,0);
  }
);
