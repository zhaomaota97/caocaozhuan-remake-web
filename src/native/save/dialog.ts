import {defineNativeFunction} from '../registry';

export interface NativeDialogRecord {bytes:Uint8Array;}
export interface NativeSaveListNotification {
  dialog:NativeDialogRecord;
  rowValue:number;
  deselect:boolean;
}
export type NativeSendMessage=(
  windowHandle:number,message:number,payload:NativeSaveListNotification,lparam:number
)=>void;

function requireDialog(record:NativeDialogRecord,offset:number,length:number){
  if(offset<0||offset+length>record.bytes.length){
    throw new RangeError(`Native dialog field +0x${offset.toString(16)} is truncated`);
  }
}

function readU32(record:NativeDialogRecord,offset:number):number{
  requireDialog(record,offset,4);
  return (
    record.bytes[offset]|
    (record.bytes[offset+1]<<8)|
    (record.bytes[offset+2]<<16)|
    (record.bytes[offset+3]<<24)
  )>>>0;
}

function writeU32(record:NativeDialogRecord,offset:number,value:number){
  requireDialog(record,offset,4);
  for(let index=0;index<4;index++)record.bytes[offset+index]=value>>>(index*8);
}

/**
 * Original 0x464E1F save/load list selection callback. The native row table
 * pointer at +0x18 is represented by the explicit `rowValues` host adapter.
 */
export const nativeSaveListSelection=defineNativeFunction(
  {
    address:'0x00464E1F',
    name:'FUN_00464e1f',
    evidence:'docs/native-main/pseudocode/00464e1f.c'
  },
  (
    dialog:NativeDialogRecord,
    index:number,
    rowValues:Uint32Array,
    send:NativeSendMessage
  ):void=>{
    requireDialog(dialog,0x10,0x10);
    if(index<0||index>=rowValues.length){
      throw new RangeError(`Native save-list row ${index} is out of range`);
    }
    const deselect=readU32(dialog,0x1c)===index;
    const notification={
      dialog,
      rowValue:rowValues[index]>>>0,
      deselect
    };
    send(readU32(dialog,0x10),0x1030,notification,0x0046cfc3);
    writeU32(dialog,0x1c,deselect?0xffffffff:index>>>0);
  }
);
