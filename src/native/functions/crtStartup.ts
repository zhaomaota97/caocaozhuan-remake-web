import {defineNativeFunction} from '../registry';
import {
  nativeAllocateHeap482890,
  type NativeHeapAllocationHost,
  type NativeHeapRetryState
} from './crtHeap';
import {nativeAmsgExit481980} from './crtSupportLeaves';

export interface NativeCrtStartupState {
  /** DAT_004BD780, the native table of 32-entry handle pages. */
  pages:Uint8Array[];
  /** DAT_004BD880, the number of initialized handle slots. */
  handleCount:number;
  heapRetryFlag:number;
  heapRetry:NativeHeapRetryState;
  errorState:{useTable:number};
}

export interface NativeCrtStartupInfo {
  /** STARTUPINFOA.dwFlags. */
  flags?:number;
  /** STARTUPINFOA.wShowWindow. */
  showWindow?:number;
  /** Raw STARTUPINFOA.lpReserved2 bytes; undefined represents a null pointer. */
  reserved2:Uint8Array|undefined;
}

export interface NativeCrtFileHandleHost extends NativeHeapAllocationHost {
  getStartupInfoA():NativeCrtStartupInfo;
  getFileType(handle:number):number;
  getStdHandle(descriptor:number):number;
  setHandleCount(count:number):void;
  call(address:string,...args:unknown[]):number;
  exit(code:number):never;
}

function allocateHandlePage(
  state:NativeCrtStartupState,host:NativeCrtFileHandleHost
):Uint8Array|undefined{
  const allocated=nativeAllocateHeap482890(
    0x100,state.heapRetryFlag,state.heapRetry,host
  );
  if(!allocated)return undefined;
  if(!(allocated instanceof Uint8Array)){
    throw new TypeError('Native file-handle heap returned non-byte storage');
  }
  if(allocated.length<0x100){
    throw new RangeError('Native file-handle page is truncated');
  }
  const view=new DataView(
    allocated.buffer,allocated.byteOffset,allocated.byteLength
  );
  for(let offset=0;offset<0x100;offset+=8){
    view.setUint32(offset,0xffffffff,true);
    allocated[offset+4]=0;
    allocated[offset+5]=10;
  }
  return allocated;
}

function handleSlot(page:Uint8Array,index:number):{
  offset:number;
  view:DataView;
}{
  return {
    offset:(index&0x1f)*8,
    view:new DataView(page.buffer,page.byteOffset,page.byteLength)
  };
}

function startupReservedDword(reserved:Uint8Array,offset:number):number{
  if(offset+4>reserved.length){
    throw new RangeError('Native STARTUPINFOA reserved2 block is truncated');
  }
  return new DataView(
    reserved.buffer,reserved.byteOffset,reserved.byteLength
  ).getUint32(offset,true);
}

/**
 * Original 0x4839C0 CRT file-handle table initialization.
 *
 * A 0x100-byte page holds thirty-two eight-byte slots. Inherited handles are
 * copied after the per-handle flag bytes, handle pages grow in increments of
 * thirty-two, and the three standard handles are resolved in native order.
 */
export const nativeInitializeFileHandles4839c0=defineNativeFunction(
  {
    address:'0x004839C0',
    name:'FUN_004839c0',
    evidence:
      'docs/native-main/pseudocode/004839c0.c; original disassembly ' +
      'Ekd5.exe:0x004839c0; STARTUPINFOA and file APIs are host sinks'
  },
  (
    state:NativeCrtStartupState,
    host:NativeCrtFileHandleHost
  ):void=>{
    const firstPage=allocateHandlePage(state,host);
    if(!firstPage){
      return nativeAmsgExit481980(0x1b,state.errorState,host);
    }
    state.pages=[firstPage];
    state.handleCount=0x20;

    const startup=host.getStartupInfoA();
    const reserved=startup.reserved2;
    if(reserved&&reserved.length!==0){
      let inheritedCount=startupReservedDword(reserved,0);
      if(inheritedCount>0x800)inheritedCount=0x800;
      if(reserved.length<4+inheritedCount+inheritedCount*4){
        throw new RangeError(
          'Native STARTUPINFOA inherited-handle arrays are truncated'
        );
      }
      while(state.handleCount<inheritedCount){
        const page=allocateHandlePage(state,host);
        if(!page){
          inheritedCount=state.handleCount;
          break;
        }
        state.pages.push(page);
        state.handleCount+=0x20;
      }

      for(let index=0;index<inheritedCount;index++){
        const flags=reserved[4+index]!;
        const handle=startupReservedDword(
          reserved,4+inheritedCount+index*4
        );
        if(
          handle!==0xffffffff
          &&(flags&1)!==0
          &&((flags&8)!==0||host.getFileType(handle)!==0)
        ){
          const page=state.pages[index>>>5]!;
          const slot=handleSlot(page,index);
          slot.view.setUint32(slot.offset,handle,true);
          page[slot.offset+4]=flags&0xff;
        }
      }
    }

    for(let descriptor=0;descriptor<=2;descriptor++){
      const page=state.pages[0]!;
      const slot=handleSlot(page,descriptor);
      if(slot.view.getUint32(slot.offset,true)===0xffffffff){
        let flags=0x81;
        const stdDescriptor=descriptor===0
          ?-10
          :-11-(descriptor!==1?1:0);
        const handle=host.getStdHandle(stdDescriptor)>>>0;
        const fileType=handle===0xffffffff?0:host.getFileType(handle);
        if(handle===0xffffffff||fileType===0){
          flags|=0x40;
        }else{
          slot.view.setUint32(slot.offset,handle,true);
          if((fileType&0xff)===2)flags|=0x40;
          else if((fileType&0xff)===3)flags|=8;
        }
        page[slot.offset+4]=flags&0xff;
      }else{
        page[slot.offset+4]=(page[slot.offset+4]!|0x80)&0xff;
      }
    }
    host.setHandleCount(state.handleCount);
  }
);
