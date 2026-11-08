import {defineNativeFunction} from '../registry';
import {
  nativeThunk4109bf,nativeThunk4109ce,type NativeThunkDispatchHost
} from './thunks';
import {
  nativeAllocateBlobArray40fe1f,nativeFillBlobArray40ff90,
  type NativeBlobArrayHost,NativeBlobArrayState
} from './textInterpreter';
import {nativeReadInterpreterWord} from './wrapperFunctions';

/** Original 0x41004D indexed buffer copy. */
export const nativeCopyIndexedBuffer41004d=defineNativeFunction(
  {
    address:'0x0041004D',name:'FUN_0041004d',
    evidence:'docs/native-main/pseudocode/0041004d.c'
  },
  (
    state:{buffers:readonly Uint8Array[]},index:number,
    destination:Uint8Array,count:number
  ):void=>{
    const source=state.buffers[index];
    if(!source)throw new RangeError(`Native buffer ${index} is missing`);
    destination.set(source.subarray(0,count>>>0),0);
  }
);

/** Original 0x41023C partial state reset returning one. */
export const nativeResetResourceState41023c=defineNativeFunction(
  {
    address:'0x0041023C',name:'FUN_0041023c',
    evidence:'docs/native-main/pseudocode/0041023c.c'
  },
  (state:{bytes:Uint8Array}):1=>{
    if(state.bytes.length<0x18){
      throw new RangeError('Native resource state is truncated');
    }
    const view=new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    );
    view.setUint32(4,0,true);
    view.setUint32(8,0,true);
    view.setUint16(0x10,0xffff,true);
    view.setUint32(0x14,0xffffffff,true);
    return 1;
  }
);

/** Original 0x410910 resource-index state initializer. */
export const nativeInitializeResourceState410910=defineNativeFunction(
  {
    address:'0x00410910',name:'FUN_00410910',
    evidence:'docs/native-main/pseudocode/00410910.c'
  },
  <T extends {bytes:Uint8Array}>(state:T):T=>{
    if(state.bytes.length<0x14){
      throw new RangeError('Native resource-index state is truncated');
    }
    const view=new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    );
    view.setUint32(0,0xffffffff,true);
    view.setUint32(4,0xffffffff,true);
    view.setUint32(8,0,true);
    view.setUint16(0x0c,0xffff,true);
    view.setUint32(0x10,0xffffffff,true);
    return state;
  }
);

/** Original 0x4109B0 two-thunk initializer. */
export const nativeInitializeResourceThunks4109b0=defineNativeFunction(
  {
    address:'0x004109B0',name:'FUN_004109b0',
    evidence:'docs/native-main/pseudocode/004109b0.c'
  },
  (host:NativeThunkDispatchHost):void=>{
    nativeThunk4109bf(host);
    nativeThunk4109ce(host);
  }
);

/** Captured sizes at 0x4865F0 used by 0x417966/0x417980. */
export const NATIVE_FIXED_BLOCK_SIZES:readonly number[]=[
  4,4,8,0x0c,4,4,4,0
];

/** Original 0x417966 fixed eight-block allocation. */
export const nativeAllocateFixedBlocks417966=defineNativeFunction(
  {
    address:'0x00417966',name:'FUN_00417966',
    evidence:'docs/native-main/pseudocode/00417966.c'
  },
  (state:NativeBlobArrayState,host:NativeBlobArrayHost):0|1=>
    nativeAllocateBlobArray40fe1f(
      state,8,[...NATIVE_FIXED_BLOCK_SIZES],host
    )
);

/** Original 0x417980 fill all eight fixed blocks with 0xFF. */
export const nativeFillFixedBlocks417980=defineNativeFunction(
  {
    address:'0x00417980',name:'FUN_00417980',
    evidence:'docs/native-main/pseudocode/00417980.c'
  },
  (state:NativeBlobArrayState,host:NativeBlobArrayHost):0|1=>
    nativeFillBlobArray40ff90(
      state,8,[...NATIVE_FIXED_BLOCK_SIZES],host
    )
);

/** Original 0x418C00 interpreter word-zero wrapper. */
export const nativeReadInterpreterWord418c00=defineNativeFunction(
  {
    address:'0x00418C00',name:'FUN_00418c00',
    evidence:'docs/native-main/pseudocode/00418c00.c'
  },
  (record:{bytes:Uint8Array}):number=>
    nativeReadInterpreterWord(record,0)
);

export interface NativeFileHandle {
  handle:number;
}

export interface NativeFileReadResult {
  success:boolean;
  bytesRead:number;
}

export interface NativeFileWriteResult {
  success:boolean;
  bytesWritten:number;
}

export interface NativeResourceFileHost {
  readFile(
    handle:number,destination:Uint8Array,count:number
  ):NativeFileReadResult;
  writeFile(
    handle:number,source:Uint8Array,count:number
  ):NativeFileWriteResult;
  setFilePointer(
    handle:number,distance:number,moveMethod:number
  ):void;
  getFileSize(handle:number):number;
  findFirstFile(
    path:Uint8Array
  ):{handle:number;sizeLow:number;sizeHigh:number}|undefined;
  findClose(handle:number):void;
}

/** Original 0x419102 read with at most six retries after the first failure. */
export const nativeReadResourceFile419102=defineNativeFunction(
  {
    address:'0x00419102',name:'FUN_00419102',
    evidence:'docs/native-main/pseudocode/00419102.c'
  },
  (
    state:NativeFileHandle,destination:Uint8Array,count:number,
    host:NativeResourceFileHost
  ):number=>{
    if(state.handle===0)return 0;
    let failures=0;
    while(true){
      const result=host.readFile(state.handle,destination,count>>>0);
      if(result.success)return result.bytesRead>>>0;
      if(5<failures)return 0;
      failures++;
    }
  }
);

/** Original 0x419167 read wrapper discarding the returned size. */
export const nativeReadResourceFileWrapper419167=defineNativeFunction(
  {
    address:'0x00419167',name:'FUN_00419167',
    evidence:'docs/native-main/pseudocode/00419167.c'
  },
  (
    state:NativeFileHandle,destination:Uint8Array,count:number,
    host:NativeResourceFileHost
  ):void=>{
    nativeReadResourceFile419102(state,destination,count,host);
  }
);

/** Original 0x4191AF bounded file-pointer update. */
export const nativeSeekResourceFile4191af=defineNativeFunction(
  {
    address:'0x004191AF',name:'FUN_004191af',
    evidence:'docs/native-main/pseudocode/004191af.c'
  },
  (
    state:NativeFileHandle,distance:number,moveMethod:number,
    host:NativeResourceFileHost
  ):void=>{
    const method=moveMethod===0||moveMethod===1||moveMethod===2
      ?moveMethod:0;
    if(state.handle!==0){
      host.setFilePointer(state.handle,distance,method);
    }
  }
);

/** Original 0x41921F file-pointer wrapper. */
export const nativeSeekResourceFileWrapper41921f=defineNativeFunction(
  {
    address:'0x0041921F',name:'FUN_0041921f',
    evidence:'docs/native-main/pseudocode/0041921f.c'
  },
  (
    state:NativeFileHandle,distance:number,moveMethod:number,
    host:NativeResourceFileHost
  ):void=>{
    nativeSeekResourceFile4191af(state,distance,moveMethod,host);
  }
);

/** Original 0x41923C write with failure converted to zero bytes. */
export const nativeWriteResourceFile41923c=defineNativeFunction(
  {
    address:'0x0041923C',name:'FUN_0041923c',
    evidence:'docs/native-main/pseudocode/0041923c.c'
  },
  (
    state:NativeFileHandle,source:Uint8Array,count:number,
    host:NativeResourceFileHost
  ):number=>{
    if(state.handle===0)return 0;
    const result=host.writeFile(state.handle,source,count>>>0);
    return result.success?result.bytesWritten>>>0:0;
  }
);

/** Original 0x41927D write wrapper discarding the returned size. */
export const nativeWriteResourceFileWrapper41927d=defineNativeFunction(
  {
    address:'0x0041927D',name:'FUN_0041927d',
    evidence:'docs/native-main/pseudocode/0041927d.c'
  },
  (
    state:NativeFileHandle,source:Uint8Array,count:number,
    host:NativeResourceFileHost
  ):void=>{
    nativeWriteResourceFile41923c(state,source,count,host);
  }
);

/** Original 0x41929A seek-to-start followed by write. */
export const nativeSeekAndWriteResourceFile41929a=defineNativeFunction(
  {
    address:'0x0041929A',name:'FUN_0041929a',
    evidence:'docs/native-main/pseudocode/0041929a.c'
  },
  (
    state:NativeFileHandle,distance:number,source:Uint8Array,count:number,
    host:NativeResourceFileHost
  ):void=>{
    nativeSeekResourceFile4191af(state,distance,0,host);
    nativeWriteResourceFile41923c(state,source,count,host);
  }
);

/** Original 0x419330 find-first path size query. */
export const nativePathFileSize419330=defineNativeFunction(
  {
    address:'0x00419330',name:'FUN_00419330',
    evidence:'docs/native-main/pseudocode/00419330.c'
  },
  (path:Uint8Array,host:NativeResourceFileHost):number=>{
    let size=0;
    let handle=0;
    const found=host.findFirstFile(path);
    if(found){
      handle=found.handle;
      if(found.sizeHigh!==0)return 0;
      size=found.sizeLow>>>0;
    }
    if(handle!==0)host.findClose(handle);
    return size;
  }
);

/** Original 0x4193A5 open-handle file size query. */
export const nativeHandleFileSize4193a5=defineNativeFunction(
  {
    address:'0x004193A5',name:'FUN_004193a5',
    evidence:'docs/native-main/pseudocode/004193a5.c'
  },
  (state:NativeFileHandle,host:NativeResourceFileHost):number=>{
    if(state.handle===0)return 0;
    const size=host.getFileSize(state.handle)>>>0;
    return size===0xffffffff?0:size;
  }
);
