import {defineNativeFunction} from '../registry';
import {
  nativeBlitIndexedSurfaceToWindow,
  type NativeIndexedSurfaceBlitHost,type NativeIndexedSurfaceBlitState
} from './dibLifecycle';
import {nativeNormalizeDibAllocationSize} from './gdiWrappers';

export interface NativeResourceView {
  limit:number;
  basePointer:number;
  mode:number;
}

export interface NativeResourceViewDependencies {
  allocate(size:number,alignment:number,mode:number):number;
}

/**
 * Original 0x47FA40 resource-view accessor. Modes 1 and 4 return an offset
 * from the view base; mode 2 calls the native 0x47F9E2 size-normalization
 * path directly.
 */
export const nativeResourceViewPointer=defineNativeFunction(
  {
    address:'0x0047FA40',
    name:'FUN_0047fa40',
    evidence:'docs/native-main/pseudocode/0047fa40.c'
  },
  (
    view:NativeResourceView,size:number,alignment:number,mode:number
  ):number=>{
    let requested=size>>>0;
    if((view.limit>>>0)<requested)requested=view.limit>>>0;
    const viewMode=view.mode&255;
    if(viewMode===1||viewMode===4){
      return (view.basePointer+requested)>>>0;
    }
    if(viewMode===2){
      return nativeNormalizeDibAllocationSize(
        requested,alignment|0,mode|0
      )>>>0;
    }
    return 0;
  }
);

/** Original 0x40E090 resource-view base pointer request. */
export const nativeResourceViewBase=defineNativeFunction(
  {
    address:'0x0040E090',
    name:'FUN_0040e090',
    evidence:'docs/native-main/pseudocode/0040e090.c'
  },
  (
    view:NativeResourceView
  ):number=>nativeResourceViewPointer(view,0,0,4)
);

/** Original 0x47FCFD byte copy into the supplied native destination. */
export const nativeCopyBytes=defineNativeFunction(
  {
    address:'0x0047FCFD',
    name:'FUN_0047fcfd',
    evidence:'docs/native-main/pseudocode/0047fcfd.c'
  },
  (
    source:ArrayLike<number>,destination:Uint8Array,size:number
  ):void=>{
    const count=size>>>0;
    if(count>destination.length||count>source.length){
      throw new RangeError('Native copy range exceeds its source or destination');
    }
    const held=new Uint8Array(count);
    for(let index=0;index<count;index++)held[index]=source[index]!;
    destination.set(held,0);
  }
);

/** Original 0x41EDF7 reverse one indexed row. */
export const nativeReverseIndexedRow=defineNativeFunction(
  {
    address:'0x0041EDF7',
    name:'FUN_0041edf7',
    evidence:'docs/native-main/pseudocode/0041edf7.c'
  },
  (
    source:ArrayLike<number>,destination:Uint8Array,
    sourceOffset:number,destinationOffset:number,width:number
  ):void=>{
    const count=width&0xffff;
    if(
      sourceOffset<0||destinationOffset<0
      ||sourceOffset+count>source.length
      ||destinationOffset+count>destination.length
    ){
      throw new RangeError('Native indexed row is truncated');
    }
    for(let index=0;index<count;index++){
      destination[destinationOffset+index]=
        source[sourceOffset+count-1-index]!&0xff;
    }
  }
);

/** Original 0x41EE53 horizontal mirror over contiguous rows. */
export const nativeMirrorIndexedRows=defineNativeFunction(
  {
    address:'0x0041EE53',
    name:'FUN_0041ee53',
    evidence:'docs/native-main/pseudocode/0041ee53.c'
  },
  (
    source:ArrayLike<number>,destination:Uint8Array,
    sourceOffset:number,destinationOffset:number,
    width:number,height:number
  ):void=>{
    const rowWidth=width&0xffff;
    for(let row=0;row<(height|0);row++){
      nativeReverseIndexedRow(
        source,destination,
        sourceOffset+rowWidth*row,
        destinationOffset+rowWidth*row,
        rowWidth
      );
    }
  }
);

export interface NativeFrameNestingState {
  depth:number;
}

export interface NativeFrameOverlayLifecycleState {
  count:number;
  activeIndex:number;
  x:number[];
  y:number[];
  width:number[];
  height:number[];
  backupX:number[];
  backupY:number[];
}

export interface NativeFrameOverlayLifecycleHost {
  blitState:NativeIndexedSurfaceBlitState;
  blitHost:NativeIndexedSurfaceBlitHost;
}

/**
 * Original 0x47EBA5 nested frame-overlay counter. A decrement reaching zero
 * blits the active indexed surface, clears its display rectangle, restores
 * the backup origin and returns false; a nonzero count or an increment returns
 * true.
 */
export const nativeUpdateFrameOverlayLifetime=defineNativeFunction(
  {
    address:'0x0047EBA5',
    name:'FUN_0047eba5',
    evidence:'docs/native-main/pseudocode/0047eba5.c'
  },
  (
    state:NativeFrameOverlayLifecycleState,decrement:number,
    host:NativeFrameOverlayLifecycleHost
  ):boolean=>{
    if((decrement&0xffffffff)===1&&state.count>0){
      state.count--;
      if(state.count===0){
        const index=state.activeIndex;
        nativeBlitIndexedSurfaceToWindow(
          host.blitState,index,
          state.x[index]??0,state.y[index]??0,
          (state.width[index]??0)&0xff,state.height[index]??0,
          host.blitHost
        );
        state.width[index]=0;
        state.height[index]=0;
        state.x[index]=state.backupX[index]??0;
        state.y[index]=state.backupY[index]??0;
      }
    }else{
      state.count++;
    }
    return state.count>0;
  }
);

export interface NativeFrameNestingDependencies {
  beginLayer():void;
  endLayer():void;
}

/** Original 0x41E5DB presentation nesting begin. */
export const nativeBeginPresentationFrame=defineNativeFunction(
  {
    address:'0x0041E5DB',
    name:'FUN_0041e5db',
    evidence:'docs/native-main/pseudocode/0041e5db.c'
  },
  (state:NativeFrameNestingState,dependencies:NativeFrameNestingDependencies):void=>{
    state.depth=(state.depth+1)&255;
    dependencies.beginLayer();
  }
);

/** Original 0x41E5F6 presentation nesting end. */
export const nativeEndPresentationFrame=defineNativeFunction(
  {
    address:'0x0041E5F6',
    name:'FUN_0041e5f6',
    evidence:'docs/native-main/pseudocode/0041e5f6.c'
  },
  (state:NativeFrameNestingState,dependencies:NativeFrameNestingDependencies):void=>{
    if((state.depth&255)===0)return;
    dependencies.endLayer();
    state.depth=(state.depth-1)&255;
  }
);

export interface NativeHandleRecord {
  handle:number;
}

export interface NativeHandleDependencies {
  closeHandle(handle:number):boolean;
}

/** Original 0x4032B0 handle-record initialization through 0x403320. */
export const nativeInitializeResourceHandle=defineNativeFunction(
  {
    address:'0x004032B0',
    name:'FUN_004032b0',
    evidence:'docs/native-main/pseudocode/004032b0.c'
  },
  (record:NativeHandleRecord):NativeHandleRecord=>{
    record.handle=0;
    return record;
  }
);

/** Original 0x4192C5 resource handle close and zero writeback. */
export const nativeCloseResourceHandle=defineNativeFunction(
  {
    address:'0x004192C5',
    name:'FUN_004192c5',
    evidence:'docs/native-main/pseudocode/004192c5.c'
  },
  (record:NativeHandleRecord,dependencies:NativeHandleDependencies):number=>{
    if(record.handle===0)return 1;
    if(!dependencies.closeHandle(record.handle))return 0;
    record.handle=0;
    return 1;
  }
);

/** Original 0x418F49 handle-close wrapper. */
export const nativeCloseResourceHandleWrapper=defineNativeFunction(
  {
    address:'0x00418F49',
    name:'FUN_00418f49',
    evidence:'docs/native-main/pseudocode/00418f49.c'
  },
  (record:NativeHandleRecord,dependencies:NativeHandleDependencies):void=>{
    nativeCloseResourceHandle(record,dependencies);
  }
);

/** Original 0x4032D0 close-handle wrapper. */
export const nativeCloseResourceHandleWrapper4032=defineNativeFunction(
  {
    address:'0x004032D0',
    name:'FUN_004032d0',
    evidence:'docs/native-main/pseudocode/004032d0.c'
  },
  (record:NativeHandleRecord,dependencies:NativeHandleDependencies):void=>{
    nativeCloseResourceHandleWrapper(record,dependencies);
  }
);
