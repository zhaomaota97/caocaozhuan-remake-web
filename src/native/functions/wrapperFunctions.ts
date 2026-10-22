import {defineNativeFunction} from '../registry';
import {
  nativeInterpreterArrayDword,nativeInterpreterIndexedByte
} from './miscNativeFunctions';
import {nativeConfigSetByte00} from './recordFields';
import {
  nativeCopyMessageBlock,type NativeUnitInfoMessageHost
} from './unitInfo';
import {
  nativeCloseResourceHandleWrapper,type NativeHandleDependencies,
  type NativeHandleRecord
} from './frameResource';

function readI32(bytes:Uint8Array,offset:number):number{
  if(offset+4>bytes.length)throw new RangeError('Native wrapper record is truncated');
  return new DataView(
    bytes.buffer,bytes.byteOffset,bytes.byteLength
  ).getInt32(offset,true);
}

function writeI32(bytes:Uint8Array,offset:number,value:number):void{
  if(offset+4>bytes.length)throw new RangeError('Native wrapper record is truncated');
  new DataView(
    bytes.buffer,bytes.byteOffset,bytes.byteLength
  ).setInt32(offset,value|0,true);
}

/** Original 0x40B900 runtime-mode byte write at 0x4AC63C. */
export const nativeSetRuntimeModeByte=defineNativeFunction(
  {
    address:'0x0040B900',name:'FUN_0040b900',
    evidence:'docs/native-main/pseudocode/0040b900.c'
  },
  (record:{bytes:Uint8Array},value:number):void=>{
    nativeConfigSetByte00(record,value);
  }
);

/** Original 0x40BFA4 battle message-block wrapper, indexes 0xFA..0x134. */
export const nativeCopyBattleMessageBlock=defineNativeFunction(
  {
    address:'0x0040BFA4',name:'FUN_0040bfa4',
    evidence:'docs/native-main/pseudocode/0040bfa4.c'
  },
  (
    output:Uint8Array,index:number,host:NativeUnitInfoMessageHost
  ):void=>{
    if((index>>>0)<0x3b)nativeCopyMessageBlock(output,(index>>>0)+0xfa,host);
  }
);

/** Original 0x40C00D strategy message-block wrapper, indexes 0x28A..0x2A3. */
export const nativeCopyStrategyMessageBlock=defineNativeFunction(
  {
    address:'0x0040C00D',name:'FUN_0040c00d',
    evidence:'docs/native-main/pseudocode/0040c00d.c'
  },
  (
    output:Uint8Array,index:number,host:NativeUnitInfoMessageHost
  ):void=>{
    if((index>>>0)<0x1a)nativeCopyMessageBlock(output,(index>>>0)+0x28a,host);
  }
);

/** Original 0x40FB78 interpreter row update at +8/+0C. */
export const nativeUpdateInterpreterRow=defineNativeFunction(
  {
    address:'0x0040FB78',name:'FUN_0040fb78',
    evidence:'docs/native-main/pseudocode/0040fb78.c'
  },
  (record:{bytes:Uint8Array}):void=>{
    const value=nativeInterpreterArrayDword(record);
    writeI32(record.bytes,8,0);
    writeI32(record.bytes,0x0c,readI32(record.bytes,0x20)+value);
  }
);

/** Original 0x40FD9B little-endian byte-pair read. */
export const nativeReadInterpreterWord=defineNativeFunction(
  {
    address:'0x0040FD9B',name:'FUN_0040fd9b',
    evidence:'docs/native-main/pseudocode/0040fd9b.c'
  },
  (record:{bytes:Uint8Array},index:number):number=>{
    const low=nativeInterpreterIndexedByte(record,index);
    const high=nativeInterpreterIndexedByte(record,index+1);
    return low|(high<<8);
  }
);

export interface NativeResourceWordHost {
  resourceWord(offset:number):number;
}

/** Original 0x426BB6 word read from resource view DAT_004AEB38. */
export const nativeReadResourceWord426bb6=defineNativeFunction(
  {
    address:'0x00426BB6',name:'FUN_00426bb6',
    evidence:'docs/native-main/pseudocode/00426bb6.c'
  },
  (offset:number,host:NativeResourceWordHost):number=>
    host.resourceWord(offset&0xffff)&0xffff
);

export interface NativeDeleteFileHost extends NativeHandleDependencies {
  deleteFile(path:number):void;
}

/** Original 0x419301 close-handle then delete-file wrapper. */
export const nativeCloseAndDeleteFile=defineNativeFunction(
  {
    address:'0x00419301',name:'FUN_00419301',
    evidence:'docs/native-main/pseudocode/00419301.c'
  },
  (
    record:NativeHandleRecord,path:number,host:NativeDeleteFileHost
  ):void=>{
    nativeCloseResourceHandleWrapper(record,host);
    host.deleteFile(path);
  }
);
