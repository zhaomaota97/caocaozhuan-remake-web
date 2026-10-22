import {defineNativeFunction} from '../registry';
import {nativeSelectEexBranch} from '../script/eex';
import {nativeNoop42b510} from './miscNativeFunctions';
import {
  nativeThunk41957f,nativeThunk41958e,type NativeThunkHost
} from './thunks';
import {
  nativeThunk44f9ef,nativeThunk44f9fe
} from './thunks';
import {
  nativeCopyObjectSlot,type NativeObjectSlotHost
} from './battleActorUtility';
import {
  nativePointerWord00,type NativeIndexedRecord
} from './miscNativeFunctions';
import {
  nativeActorByte2c,nativeUnitSetFirstWord
} from './recordFields';
import {
  nativeSeekResourceFile4191af,nativeReadResourceFile419102,
  nativeInitializeResourceState410910,
  type NativeFileHandle,NativeResourceFileHost
} from './resourceIo';
import {
  nativeCleanupTile40b890,nativeDetachTileBitmap4096f2,
  nativeLoadTileResource40971d,nativePrepareTileColorBitmap40a51c,
  nativeResetTileObject40b830,type NativeTileColorBitmapHost,
  type NativeTileDestroyHost,type NativeTileObject,
  type NativeTileResourceHost
} from './ownerDraw';

/** Original 0x418174 nonzero branch-selection predicate. */
export const nativeBranchSelected418174=defineNativeFunction(
  {
    address:'0x00418174',name:'FUN_00418174',
    evidence:'docs/native-main/pseudocode/00418174.c'
  },
  (predicates:number[][],choice:number):boolean=>
    nativeSelectEexBranch(predicates,choice).selected!==undefined
);

/** Original 0x418194 branch-slot initializer. */
export const nativeInitializeBranchSlot418194=defineNativeFunction(
  {
    address:'0x00418194',name:'FUN_00418194',
    evidence:'docs/native-main/pseudocode/00418194.c'
  },
  (
    record:{bytes:Uint8Array},host:NativeObjectSlotHost
  ):0=>{
    const word=nativePointerWord00({bytes:record.bytes});
    nativeUnitSetFirstWord(record,word&0xffdf);
    nativeCopyObjectSlot(
      record,1,Uint8Array.from([0xff,0xff,0xff,0xff]),host,4
    );
    return 0;
  }
);

/** Original 0x418545 write branch slot zero and run branch selection. */
export const nativeSelectBranchSlot418545=defineNativeFunction(
  {
    address:'0x00418545',name:'FUN_00418545',
    evidence:'docs/native-main/pseudocode/00418545.c'
  },
  (
    program:{predicates:number[][];choice:number},object:unknown,
    value:number,host:NativeObjectSlotHost
  ):void=>{
    const bytes=new Uint8Array(4);
    new DataView(bytes.buffer).setUint32(0,value>>>0,true);
    nativeCopyObjectSlot(object,0,bytes,host,4);
    nativeSelectEexBranch(program.predicates,program.choice);
  }
);

export interface NativeActorThresholdHost {
  itemIndices():readonly number[];
  itemDefinition(index:number):NativeIndexedRecord;
}

/** Original 0x41885A byte-sorted actor threshold average. */
export const nativeActorThresholdAverage41885a=defineNativeFunction(
  {
    address:'0x0041885A',name:'FUN_0041885a',
    evidence:'docs/native-main/pseudocode/0041885a.c'
  },
  (host:NativeActorThresholdHost):number=>{
    const indices=[...host.itemIndices()];
    const count=indices.length&0xff;
    const quarter=count>>2;
    const values=indices.slice(0,count).map(
      index=>nativeActorByte2c(host.itemDefinition(index))
    );
    let cursor=quarter;
    for(let pass=0;pass<count;pass++){
      cursor=0;
      while(cursor<count-1){
        if(values[cursor]!<values[cursor+1]!){
          const temporary=values[cursor]!;
          values[cursor]=values[cursor+1]!;
          values[cursor+1]=temporary;
        }
        cursor=(cursor+1)&0xff;
      }
    }
    let total=0;
    while(cursor<count-quarter){
      total=(total+values[cursor]!)>>>0;
      cursor=(cursor+1)&0xff;
    }
    const divisor=(count-quarter*2)>>>0;
    if(divisor===0){
      throw new RangeError('Native 0x41885A divisor is zero');
    }
    return Math.floor(total/divisor);
  }
);

export interface NativeResourceObjectState {
  bytes:Uint8Array;
}

/** Original 0x418AE0 resource object constructor. */
export const nativeInitializeResourceObject418ae0=defineNativeFunction(
  {
    address:'0x00418AE0',name:'FUN_00418ae0',
    evidence:'docs/native-main/pseudocode/00418ae0.c'
  },
  <T extends NativeResourceObjectState>(state:T):T=>{
    if(state.bytes.length<0x30){
      throw new RangeError('Native resource object is truncated');
    }
    const view=new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    );
    nativeInitializeResourceState410910({
      bytes:state.bytes.subarray(4)
    });
    for(let offset=0x18;offset<=0x2c;offset+=4){
      view.setUint32(offset,0,true);
    }
    view.setUint32(0,0x00486628,true);
    return state;
  }
);

export interface NativeResourceCollectionState {
  vtable:number;
  count:number;
  entries:Array<{handle:unknown}|undefined>;
  arrayHandle?:unknown;
  extraHandle?:unknown;
}

export interface NativeResourceCollectionHost {
  free(handle:unknown):void;
}

/** Original 0x418B40 resource collection destructor. */
export const nativeDestroyResourceObject418b40=defineNativeFunction(
  {
    address:'0x00418B40',name:'FUN_00418b40',
    evidence:'docs/native-main/pseudocode/00418b40.c'
  },
  (
    state:NativeResourceCollectionState,host:NativeResourceCollectionHost
  ):void=>{
    state.vtable=0x00486628;
    for(let index=0;index<state.count;index++){
      const entry=state.entries[index];
      if(entry)host.free(entry.handle);
    }
    if(state.arrayHandle!==undefined)host.free(state.arrayHandle);
    if(state.extraHandle!==undefined)host.free(state.extraHandle);
    nativeNoop42b510();
  }
);

/** Original 0x418A10 destructor wrapper. */
export const nativeDestroyResourceObject418a10=defineNativeFunction(
  {
    address:'0x00418A10',name:'FUN_00418a10',
    evidence:'docs/native-main/pseudocode/00418a10.c'
  },
  (
    state:NativeResourceCollectionState,host:NativeResourceCollectionHost
  ):void=>{
    nativeDestroyResourceObject418b40(state,host);
  }
);

export interface NativeFileOpenHost {
  createFile(
    path:Uint8Array,access:number,share:number,
    creation:number,flags:number
  ):number;
}

/** Original 0x4190BB read/write file open. */
export const nativeOpenResourceFile4190bb=defineNativeFunction(
  {
    address:'0x004190BB',name:'FUN_004190bb',
    evidence:'docs/native-main/pseudocode/004190bb.c'
  },
  (
    state:NativeFileHandle,path:Uint8Array,host:NativeFileOpenHost
  ):0|1=>{
    if(state.handle===0){
      state.handle=host.createFile(
        path,0xc0000000,1,4,0x80
      );
      if(state.handle===0xffffffff)return 0;
    }
    return 1;
  }
);

/** Original 0x419184 seek-to-start followed by read. */
export const nativeSeekAndReadResourceFile419184=defineNativeFunction(
  {
    address:'0x00419184',name:'FUN_00419184',
    evidence:'docs/native-main/pseudocode/00419184.c'
  },
  (
    state:NativeFileHandle,distance:number,destination:Uint8Array,
    count:number,host:NativeResourceFileHost
  ):void=>{
    nativeSeekResourceFile4191af(state,distance,0,host);
    nativeReadResourceFile419102(state,destination,count,host);
  }
);

/** Original 0x419570 two-thunk resource initializer. */
export const nativeInitializeResourceThunks419570=defineNativeFunction(
  {
    address:'0x00419570',name:'FUN_00419570',
    evidence:'docs/native-main/pseudocode/00419570.c'
  },
  (host:NativeThunkHost):void=>{
    nativeThunk41957f(host);
    nativeThunk41958e(host);
  }
);

export interface NativeTileResourceBitmapHost
  extends NativeTileResourceHost,NativeTileColorBitmapHost,
    NativeTileDestroyHost {
  module():unknown;
}

/** Original 0x4196CC single-resource bitmap load and detach. */
export const nativeLoadResourceBitmap4196cc=defineNativeFunction(
  {
    address:'0x004196CC',name:'FUN_004196cc',
    evidence:'docs/native-main/pseudocode/004196cc.c'
  },
  (
    resourceId:number,host:NativeTileResourceBitmapHost
  ):number=>{
    const tile:NativeTileObject={bytes:new Uint8Array(0x38)};
    nativeResetTileObject40b830(tile);
    nativeLoadTileResource40971d(
      tile,host.module(),resourceId,host
    );
    nativePrepareTileColorBitmap40a51c(tile,host);
    const bitmap=nativeDetachTileBitmap4096f2(tile,host);
    nativeCleanupTile40b890(tile,host);
    return bitmap;
  }
);

export interface NativeWindowMessageHost {
  peekMessage(
    window:unknown,minimum:number,maximum:number,remove:number
  ):boolean;
}

/** Original 0x419EED remove all messages in the requested ID range. */
export const nativeDrainWindowMessages419eed=defineNativeFunction(
  {
    address:'0x00419EED',name:'FUN_00419eed',
    evidence:'docs/native-main/pseudocode/00419eed.c'
  },
  (
    window:unknown,minimum:number,maximum:number,
    host:NativeWindowMessageHost
  ):void=>{
    while(host.peekMessage(window,minimum,maximum,1)){}
  }
);

/** Original 0x419EC4 fixed mouse and keyboard message-range drain. */
export const nativeDrainInputRanges419ec4=defineNativeFunction(
  {
    address:'0x00419EC4',name:'FUN_00419ec4',
    evidence:'docs/native-main/pseudocode/00419ec4.c'
  },
  (window:unknown,host:NativeWindowMessageHost):void=>{
    nativeDrainWindowMessages419eed(window,0x200,0x209,host);
    nativeDrainWindowMessages419eed(window,0x100,0x108,host);
  }
);

export interface NativeFloatingWindowHost {
  moveWindow(
    window:unknown,x:number,y:number,width:number,height:number,
    repaint:number
  ):void;
}

/** Original 0x419F22 floating-window position switch. */
export const nativeMoveFloatingWindow419f22=defineNativeFunction(
  {
    address:'0x00419F22',name:'FUN_00419f22',
    evidence:'docs/native-main/pseudocode/00419f22.c'
  },
  (
    windows:readonly unknown[],x:number,y:number,kind:number,
    host:NativeFloatingWindowHost
  ):void=>{
    const leftOffsets=[0x32,100,0x96,200];
    const window=windows[kind];
    if(window===undefined)return;
    host.moveWindow(
      window,x-leftOffsets[kind]!,y-0x32,0x32,0x32,1
    );
  }
);

/** Original 0x41ED5C in-place row order reversal. */
export const nativeReverseRows41ed5c=defineNativeFunction(
  {
    address:'0x0041ED5C',name:'FUN_0041ed5c',
    evidence:'docs/native-main/pseudocode/0041ed5c.c'
  },
  (buffer:Uint8Array,width:number,height:number):void=>{
    for(let row=Math.trunc(height/2)-1;row>=0;row--){
      const opposite=height-row-1;
      for(let column=0;column<width;column++){
        const first=row*width+column;
        const second=opposite*width+column;
        const value=buffer[first]!;
        buffer[first]=buffer[second]!;
        buffer[second]=value;
      }
    }
  }
);

function copySlotDword(
  object:unknown,index:number,value:number,host:NativeObjectSlotHost
):void{
  const bytes=new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0,value>>>0,true);
  nativeCopyObjectSlot(object,index,bytes,host,4);
}

/** Original 0x44F840 object slot five dword copy. */
export const nativeCopyDwordSlotFive44f840=defineNativeFunction(
  {
    address:'0x0044F840',name:'FUN_0044f840',
    evidence:'docs/native-main/pseudocode/0044f840.c'
  },
  (object:unknown,value:number,host:NativeObjectSlotHost):void=>
    copySlotDword(object,5,value,host)
);

/** Original 0x44F880 object slot six dword copy. */
export const nativeCopyDwordSlotSix44f880=defineNativeFunction(
  {
    address:'0x0044F880',name:'FUN_0044f880',
    evidence:'docs/native-main/pseudocode/0044f880.c'
  },
  (object:unknown,value:number,host:NativeObjectSlotHost):void=>
    copySlotDword(object,6,value,host)
);

/** Original 0x44F9E0 two-stage state thunk. */
export const nativeRunStageThunks44f9e0=defineNativeFunction(
  {
    address:'0x0044F9E0',name:'FUN_0044f9e0',
    evidence:'docs/native-main/pseudocode/0044f9e0.c'
  },
  (host:NativeThunkHost):void=>{
    nativeThunk44f9ef(host);
    nativeThunk44f9fe(host);
  }
);
