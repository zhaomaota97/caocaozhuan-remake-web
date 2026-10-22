import {defineNativeFunction} from '../registry';
import {
  nativeReadInterpreterWord,nativeUpdateInterpreterRow
} from './wrapperFunctions';
import {nativeAddCursorDelta} from './recordFields';
import {nativeSetSurfaceDrawState,type NativeSurfaceDrawState}
  from './windowDrawingState';
import {
  nativeBlitMaskedSurface,type NativeMaskedSurfaceState,
  type NativeSurfaceBlitHost
} from './surfaceBlit';

export interface NativeTextInterpreterRecord {
  bytes:Uint8Array;
  base?:number;
}

function readI32(record:NativeTextInterpreterRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native text interpreter record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getInt32(offset,true);
}

function readU32(record:NativeTextInterpreterRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native text interpreter record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

function writeU32(
  record:NativeTextInterpreterRecord,offset:number,value:number
):void{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native text interpreter record is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

function pointerOffset(record:NativeTextInterpreterRecord):number{
  return (readU32(record,0x0c)-(record.base??0x00400000))|0;
}

/** Original 0x40FCB1 interpreter byte read and cursor advance. */
export const nativeReadInterpreterByte40fcb1=defineNativeFunction(
  {
    address:'0x0040FCB1',name:'FUN_0040fcb1',
    evidence:'docs/native-main/pseudocode/0040fcb1.c'
  },
  (record:NativeTextInterpreterRecord):number=>{
    writeU32(record,8,(readU32(record,8)+1)>>>0);
    const offset=pointerOffset(record);
    const value=record.bytes[offset];
    if(value===undefined){
      throw new RangeError('Native interpreter pointer is outside the record');
    }
    writeU32(record,0x0c,(readU32(record,0x0c)+1)>>>0);
    return value;
  }
);

/** Original 0x40FCE2 little-endian interpreter word read. */
export const nativeReadInterpreterWord40fce2=defineNativeFunction(
  {
    address:'0x0040FCE2',name:'FUN_0040fce2',
    evidence:'docs/native-main/pseudocode/0040fce2.c'
  },
  (record:NativeTextInterpreterRecord):number=>{
    const low=nativeReadInterpreterByte40fcb1(record);
    const high=nativeReadInterpreterByte40fcb1(record);
    return low|(high<<8);
  }
);

/** Original 0x40FD1A little-endian interpreter dword read. */
export const nativeReadInterpreterDword40fd1a=defineNativeFunction(
  {
    address:'0x0040FD1A',name:'FUN_0040fd1a',
    evidence:'docs/native-main/pseudocode/0040fd1a.c'
  },
  (record:NativeTextInterpreterRecord):number=>{
    const low=nativeReadInterpreterWord40fce2(record);
    const high=nativeReadInterpreterWord40fce2(record);
    return (low|(high<<16))>>>0;
  }
);

/** Original 0x40FD4A return the NUL-terminated string and advance past NUL. */
export const nativeAdvanceInterpreterString40fd4a=defineNativeFunction(
  {
    address:'0x0040FD4A',name:'FUN_0040fd4a',
    evidence:'docs/native-main/pseudocode/0040fd4a.c'
  },
  (record:NativeTextInterpreterRecord):number=>{
    const pointer=readU32(record,0x0c);
    let offset=pointerOffset(record);
    let value=record.bytes[offset++];
    while(value!==undefined&&value!==0){
      value=record.bytes[offset++];
    }
    if(value===undefined){
      throw new RangeError('Native interpreter string is unterminated');
    }
    writeU32(record,0x0c,(pointer+(offset-pointerOffset(record)))>>>0);
    return pointer;
  }
);

/** Original 0x40FDDA word-pair read with index one written high. */
export const nativeReadInterpreterWordPair40fdda=defineNativeFunction(
  {
    address:'0x0040FDDA',name:'FUN_0040fdda',
    evidence:'docs/native-main/pseudocode/0040fdda.c'
  },
  (record:NativeTextInterpreterRecord):number=>{
    const high=nativeReadInterpreterWord(record,1);
    const low=nativeReadInterpreterWord(record,0);
    return ((high<<16)|low)>>>0;
  }
);

/**
 * Original 0x40FBA9 interpreter row iteration. The optional +0x34 dword
 * consumes an additional word before the per-record value.
 */
export const nativeReadInterpreterRows40fba9=defineNativeFunction(
  {
    address:'0x0040FBA9',name:'FUN_0040fba9',
    evidence:'docs/native-main/pseudocode/0040fba9.c'
  },
  (record:NativeTextInterpreterRecord,count:number):void=>{
    nativeUpdateInterpreterRow(record);
    nativeReadInterpreterWord40fce2(record);
    for(let index=0;index<count;index++){
      if(readI32(record,0x34)!==0){
        nativeReadInterpreterWord40fce2(record);
      }
      const value=nativeReadInterpreterWord40fce2(record);
      nativeAddCursorDelta(record,value);
    }
  }
);

/** Original 0x40F501 one-bit text glyph draw through native surface state. */
export const nativeDrawTextGlyph40f501=defineNativeFunction(
  {
    address:'0x0040F501',name:'FUN_0040f501',
    evidence:'docs/native-main/pseudocode/0040f501.c'
  },
  (
    drawState:NativeSurfaceDrawState,surfaceState:NativeMaskedSurfaceState,
    cellX:number,y:number,cellWidth:number,height:number,colors:number,
    mask:Uint8Array,host:NativeSurfaceBlitHost
  ):void=>{
    nativeSetSurfaceDrawState(
      drawState,(colors&0xff00)>>>8,colors&0xff,0
    );
    nativeBlitMaskedSurface(
      surfaceState,cellX<<3,y,cellWidth<<3,height,mask,host
    );
  }
);

export interface NativeBlobAllocation {
  handle:unknown;
  bytes:Uint8Array;
}

export interface NativeBlobArrayState {
  count:number;
  pointerHandle?:unknown;
  slots:Array<NativeBlobAllocation|undefined>;
}

export interface NativeBlobArrayHost {
  allocate(size:number):NativeBlobAllocation;
  free(handle:unknown):void;
}

function crtAllocationSize(size:number):number{
  return size===0?1:size>>>0;
}

/** Original 0x40FE1F release/rebuild pointer array from requested sizes. */
export const nativeAllocateBlobArray40fe1f=defineNativeFunction(
  {
    address:'0x0040FE1F',name:'FUN_0040fe1f',
    evidence:'docs/native-main/pseudocode/0040fe1f.c'
  },
  (
    state:NativeBlobArrayState,count:number,sizes:number[],
    host:NativeBlobArrayHost
  ):0|1=>{
    for(const allocation of state.slots){
      if(allocation)host.free(allocation.handle);
    }
    if(state.pointerHandle!==undefined&&state.pointerHandle!==0){
      host.free(state.pointerHandle);
    }
    state.count=count|0;
    state.slots=new Array(state.count);
    const pointers=host.allocate(crtAllocationSize(state.count<<2));
    state.pointerHandle=pointers.handle;
    if(!state.pointerHandle)return 0;
    for(let index=0;index<state.count;index++){
      const allocation=host.allocate(
        crtAllocationSize((sizes[index]??0)>>>0)
      );
      state.slots[index]=allocation;
      if(!allocation.handle){
        for(let prior=0;prior<index;prior++){
          const allocated=state.slots[prior];
          if(allocated)host.free(allocated.handle);
        }
        host.free(state.pointerHandle);
        return 0;
      }
    }
    return 1;
  }
);

/** Original 0x40FF90 fill the existing blob array with native byte 0xFF. */
export const nativeFillBlobArray40ff90=defineNativeFunction(
  {
    address:'0x0040FF90',name:'FUN_0040ff90',
    evidence:'docs/native-main/pseudocode/0040ff90.c'
  },
  (
    state:NativeBlobArrayState,count:number,lengths:number[],
    host:NativeBlobArrayHost
  ):0|1=>{
    if(state.pointerHandle===undefined||state.pointerHandle===0)return 0;
    if(count!==state.count)return 0;
    for(let index=0;index<state.count;index++){
      const allocation=state.slots[index];
      if(!allocation||!allocation.handle){
        host.free(state.pointerHandle);
        return 0;
      }
      const length=(lengths[index]??0)>>>0;
      if(length>allocation.bytes.length){
        throw new RangeError('Native blob allocation is truncated');
      }
      allocation.bytes.fill(0xff,0,length);
    }
    return 1;
  }
);
