import {defineNativeFunction} from '../registry';
import {nativeReadFirstDwordActor} from './miscNativeFunctions';

export interface NativeColumnListRecord {
  bytes:Uint8Array;
}

export interface NativeColumnListHost {
  sendMessage(
    window:number,message:number,wParam:number,lParam:number
  ):void;
  refreshColumns(record:NativeColumnListRecord):void;
}

function windowHandle(record:NativeColumnListRecord):number{
  if(record.bytes.length<0x14){
    throw new RangeError('Native column-list controller is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(0x10,true);
}

/** Original 0x4676EF current selection activation and column refresh. */
export const nativeActivateColumnListSelection=defineNativeFunction(
  {
    address:'0x004676EF',name:'FUN_004676ef',
    evidence:'docs/native-main/pseudocode/004676ef.c'
  },
  (
    record:NativeColumnListRecord,selected:{bytes:Uint8Array},
    host:NativeColumnListHost
  ):void=>{
    const value=nativeReadFirstDwordActor(selected);
    host.sendMessage(windowHandle(record),0x1003,1,value);
    host.refreshColumns(record);
  }
);
