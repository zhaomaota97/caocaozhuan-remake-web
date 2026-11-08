import {defineNativeFunction} from '../registry';
import {
  nativeAllocateHeap482890,nativeFreeHeapBlock482940,
  type NativeHeapAllocationHost,type NativeHeapFreeHost,
  type NativeHeapRetryState
} from './crtHeap';
import {nativeAmsgExit481980} from './crtSupportLeaves';

export interface NativeCrtEnvironmentState {
  /** DAT_004BCC98, released on successful pointer-table construction. */
  block?:Uint8Array;
  /** DAT_004BCC74, the null-terminated copied environment pointers. */
  pointers?:(Uint8Array|undefined)[];
  /** Allocation backing the native four-byte pointer table. */
  pointerTableStorage?:Uint8Array;
  /** Process-global retry flag forwarded to 0x482890. */
  heapRetryFlag:number;
  heapRetry:NativeHeapRetryState;
  errorState:{useTable:number};
}

export interface NativeCrtEnvironmentHost
  extends NativeHeapAllocationHost,NativeHeapFreeHost {
  addressOf(buffer:Uint8Array,offset:number):number;
  call(address:string,...args:unknown[]):number;
  exit(code:number):never;
}

function environmentStringLength(block:Uint8Array,offset:number):number{
  const end=block.indexOf(0,offset);
  if(end<0){
    throw new RangeError(
      `Native environment block is not NUL-terminated at offset ${offset}`
    );
  }
  return end-offset+1;
}

function environmentByte(block:Uint8Array,offset:number):number{
  const value=block[offset];
  if(value===undefined){
    throw new RangeError(
      `Native environment block is not terminated at offset ${offset}`
    );
  }
  return value;
}

function environmentAllocate(
  size:number,state:NativeCrtEnvironmentState,host:NativeCrtEnvironmentHost
):Uint8Array{
  const allocated=nativeAllocateHeap482890(
    size,state.heapRetryFlag,state.heapRetry,host
  );
  if(!allocated){
    return nativeAmsgExit481980(9,state.errorState,host);
  }
  if(!(allocated instanceof Uint8Array)){
    throw new TypeError('Native environment heap returned non-byte storage');
  }
  if(allocated.length<size){
    throw new RangeError('Native environment allocation is truncated');
  }
  return allocated;
}

/**
 * Original 0x482FD0 environment pointer-table builder.
 *
 * The first native pass counts strings whose first byte is not '='. The second
 * pass allocates and copies each such complete string, including its NUL, then
 * frees the original environment block and terminates the pointer table.
 */
export const nativeBuildEnvironmentPointers482fd0=defineNativeFunction(
  {
    address:'0x00482FD0',
    name:'FUN_00482fd0',
    evidence:
      'docs/native-main/pseudocode/00482fd0.c; original disassembly ' +
      'Ekd5.exe:0x00482fd0; calls 0x482890, 0x482940 and 0x481980'
  },
  (
    state:NativeCrtEnvironmentState,
    host:NativeCrtEnvironmentHost
  ):void=>{
    const block=state.block;
    if(!block){
      throw new RangeError('Native environment block is missing');
    }
    let pointerCount=0;
    let offset=0;
    while(environmentByte(block,offset)!==0){
      if(block[offset]!==0x3d)pointerCount++;
      offset+=environmentStringLength(block,offset);
    }

    const tableAllocation=environmentAllocate(
      pointerCount*4+4,state,host
    );
    const table=new Uint32Array(
      tableAllocation.buffer,tableAllocation.byteOffset,pointerCount+1
    );
    const pointers:Uint8Array[]=[];
    let tableIndex=0;
    offset=0;
    while(environmentByte(block,offset)!==0){
      const length=environmentStringLength(block,offset);
      if(block[offset]!==0x3d){
        const entry=environmentAllocate(length,state,host);
        entry.set(block.subarray(offset,offset+length));
        pointers.push(entry);
        table[tableIndex++]=host.addressOf(entry,0)>>>0;
      }
      offset+=length;
    }

    nativeFreeHeapBlock482940(block,host);
    state.block=undefined;
    table[tableIndex]=0;
    state.pointerTableStorage=tableAllocation;
    state.pointers=[...pointers,undefined];
  }
);

export interface NativeEnvironmentStringsState {
  /** DAT_004BCDE0: zero before probing, then wide mode 1 or ANSI mode 2. */
  mode:number;
  heapRetryFlag:number;
  heapRetry:NativeHeapRetryState;
}

export interface NativeEnvironmentStringsHost
  extends NativeHeapAllocationHost,NativeHeapFreeHost {
  getEnvironmentStringsW():Uint16Array|undefined;
  getEnvironmentStringsA():Uint8Array|undefined;
  freeEnvironmentStringsW(value:Uint16Array):void;
  freeEnvironmentStringsA(value:Uint8Array):void;
  wideCharToMultiByte(
    codePage:number,flags:number,input:Uint16Array,length:number,
    output:Uint8Array|undefined,outputLength:number
  ):number;
}

function environmentWord(block:Uint16Array,offset:number):number{
  const value=block[offset];
  if(value===undefined){
    throw new RangeError(
      `Native wide environment block is not terminated at index ${offset}`
    );
  }
  return value;
}

function wideEnvironmentLength(block:Uint16Array):number{
  let offset=0;
  if(environmentWord(block,offset)!==0){
    offset++;
    while(environmentWord(block,offset)!==0)offset++;
    offset++;
    while(environmentWord(block,offset)!==0)offset++;
  }
  return offset+1;
}

function ansiEnvironmentLength(block:Uint8Array):number{
  let offset=0;
  if(environmentByte(block,offset)!==0){
    do{
      offset++;
    }while(environmentByte(block,offset)!==0);
    do{
      offset++;
    }while(environmentByte(block,offset)!==0);
  }
  return offset+1;
}

function environmentStringsAllocate(
  size:number,state:NativeEnvironmentStringsState,
  host:NativeEnvironmentStringsHost
):Uint8Array|undefined{
  const allocated=nativeAllocateHeap482890(
    size,state.heapRetryFlag,state.heapRetry,host
  );
  if(!allocated)return undefined;
  if(!(allocated instanceof Uint8Array)){
    throw new TypeError(
      'Native environment-strings heap returned non-byte storage'
    );
  }
  if(allocated.length<size){
    throw new RangeError('Native environment-strings allocation is truncated');
  }
  return allocated;
}

/**
 * Original 0x483370 GetEnvironmentStrings A/W adapter.
 *
 * The first call caches wide mode 1 or ANSI mode 2. Wide mode computes the
 * double-NUL block length, queries WideCharToMultiByte, allocates, converts,
 * and frees the source. ANSI mode computes its own double-NUL length, copies
 * the complete block through 0x482890, and frees the source.
 */
export const nativeConvertEnvironmentStrings483370=defineNativeFunction(
  {
    address:'0x00483370',
    name:'FUN_00483370',
    evidence:
      'docs/native-main/pseudocode/00483370.c; original disassembly ' +
      'Ekd5.exe:0x00483370; GetEnvironmentStrings/WideCharToMultiByte are ' +
      'explicit host sinks'
  },
  (
    state:NativeEnvironmentStringsState,
    host:NativeEnvironmentStringsHost
  ):Uint8Array|undefined=>{
    let wide:Uint16Array|undefined;
    let ansi:Uint8Array|undefined;
    if(state.mode===0){
      wide=host.getEnvironmentStringsW();
      if(wide){
        state.mode=1;
      }else{
        ansi=host.getEnvironmentStringsA();
        if(!ansi)return undefined;
        state.mode=2;
      }
    }

    if(state.mode===1){
      if(!wide){
        wide=host.getEnvironmentStringsW();
        if(!wide)return undefined;
      }
      const length=wideEnvironmentLength(wide);
      const size=host.wideCharToMultiByte(
        0,0,wide,length,undefined,0
      );
      if(size===0){
        host.freeEnvironmentStringsW(wide);
        return undefined;
      }
      const allocated=environmentStringsAllocate(size,state,host);
      if(!allocated){
        host.freeEnvironmentStringsW(wide);
        return undefined;
      }
      const converted=host.wideCharToMultiByte(
        0,0,wide,length,allocated,size
      );
      let result:Uint8Array|undefined=allocated;
      if(converted===0){
        nativeFreeHeapBlock482940(allocated,host);
        result=undefined;
      }
      host.freeEnvironmentStringsW(wide);
      return result;
    }

    if(state.mode===2){
      if(!ansi){
        ansi=host.getEnvironmentStringsA();
        if(!ansi)return undefined;
      }
      const length=ansiEnvironmentLength(ansi);
      const allocated=environmentStringsAllocate(length,state,host);
      if(!allocated){
        host.freeEnvironmentStringsA(ansi);
        return undefined;
      }
      allocated.set(ansi.subarray(0,length),0);
      host.freeEnvironmentStringsA(ansi);
      return allocated;
    }
    return undefined;
  }
);
