import {defineNativeFunction} from '../registry';
import {
  nativeAccumulateSurfaceRect,type NativeSurfaceDrawState
} from './windowDrawingState';

export interface NativeGraphicsSurfaceState {
  count:number;
  current:number;
  handles:unknown[];
  width:number[];
  height:number[];
  flip:number[];
  bases:number[];
  baseAddress:number;
}

export interface NativeSurfaceResizeHost {
  cleanupGraphics():void;
  rebuildSurfaces():number;
  selectSurface(index:number):void;
}

function surfaceIndex(state:NativeGraphicsSurfaceState):number{
  if(state.current<0||state.current>=state.handles.length){
    throw new RangeError(`Native graphics surface ${state.current} is out of range`);
  }
  return state.current;
}

/**
 * Original 0x47EE0D surface dimensions update. A prior non-(-1) width invokes
 * the native teardown/rebuild path before restoring the current surface.
 */
export const nativeResizeGraphicsSurface=defineNativeFunction(
  {
    address:'0x0047EE0D',name:'FUN_0047ee0d',status:'partial',
    evidence:'docs/native-main/pseudocode/0047ee0d.c'
  },
  (
    state:NativeGraphicsSurfaceState,width:number,height:number,
    host:NativeSurfaceResizeHost
  ):0|1=>{
    const index=surfaceIndex(state);
    const oldWidth=state.width[index]!;
    state.width[index]=width;
    state.height[index]=height;
    if(oldWidth!==-1){
      host.cleanupGraphics();
      if(host.rebuildSurfaces()!==0)return 0;
      if(state.current!==0)host.selectSurface(state.current);
    }
    return 1;
  }
);

export interface NativeSurfaceRegistrationHost extends NativeSurfaceResizeHost {
  positionWindow(width:number,height:number,flags:number):void;
}

/** Original 0x47CA88 graphics-surface registration. */
export const nativeRegisterGraphicsSurface=defineNativeFunction(
  {
    address:'0x0047CA88',name:'FUN_0047ca88',status:'partial',
    evidence:'docs/native-main/pseudocode/0047ca88.c'
  },
  (
    state:NativeGraphicsSurfaceState,handle:unknown,width:number,height:number,
    modeFlag:number,host:NativeSurfaceRegistrationHost
  ):number=>{
    if(state.count>=state.handles.length)throw new RangeError('Native surface table is full');
    const index=state.count;
    state.current=index;
    state.width[index]=-1;
    state.handles[index]=handle;
    nativeResizeGraphicsSurface(state,width,height,host);
    host.positionWindow(width,height,modeFlag!==0?1:0x8000);
    state.count++;
    return index;
  }
);

export interface NativeSurfaceSelectHost {
  lockSurface(index:number):number;
}

/** Original 0x47CAE3 current graphics-surface selection. */
export const nativeSelectGraphicsSurface=defineNativeFunction(
  {
    address:'0x0047CAE3',name:'FUN_0047cae3',status:'partial',
    evidence:'docs/native-main/pseudocode/0047cae3.c'
  },
  (
    state:NativeGraphicsSurfaceState,index:number,host:NativeSurfaceSelectHost
  ):void=>{
    if(index<state.count){
      state.current=index;
      state.baseAddress=host.lockSurface(index);
    }
  }
);

/** Original 0x47D308 indexed raster address with bottom-up row conversion. */
export const nativeSurfaceRasterAddress=defineNativeFunction(
  {
    address:'0x0047D308',name:'FUN_0047d308',
    evidence:'docs/native-main/pseudocode/0047d308.c'
  },
  (state:NativeGraphicsSurfaceState,x:number,y:number):number=>{
    const index=surfaceIndex(state);
    let row=y;
    if(state.flip[index]!>=0)row=(state.height[index]!-row)+0x0f;
    return state.width[index]!*row+x+state.baseAddress;
  }
);

export interface NativeSurfaceInitializeHost {
  initializeSurface(
    width:number,height:number,address:number,mode:number
  ):void;
  flush(
    surface:number,x:number,y:number,width:number,height:number
  ):void;
}

/** Original 0x47D340 surface initialization and full dirty rectangle. */
export const nativeInitializeGraphicsSurface=defineNativeFunction(
  {
    address:'0x0047D340',name:'FUN_0047d340',status:'partial',
    evidence:'docs/native-main/pseudocode/0047d340.c'
  },
  (
    surface:NativeGraphicsSurfaceState,drawing:NativeSurfaceDrawState,
    host:NativeSurfaceInitializeHost
  ):void=>{
    const index=surfaceIndex(surface);
    const width=surface.width[index]!;
    const height=surface.height[index]!;
    host.initializeSurface(
      width,height+0x10,surface.baseAddress,surface.flip[index]!
    );
    nativeAccumulateSurfaceRect(drawing,0,0,width,height,{
      flush:host.flush
    });
  }
);

export interface NativeRect {
  x:number;
  y:number;
  right:number;
  bottom:number;
}

/**
 * Original 0x47D689 rectangle intersection plus midpoint inclusion test.
 * Native signed integer division truncates toward zero.
 */
export const nativeIntersectWindowRectangle=defineNativeFunction(
  {
    address:'0x0047D689',name:'FUN_0047d689',
    evidence:'docs/native-main/pseudocode/0047d689.c'
  },
  (first:NativeRect,second:NativeRect):NativeRect|undefined=>{
    const clipped:NativeRect={
      y:Math.max(first.y,second.y),
      x:Math.max(first.x,second.x),
      right:Math.min(first.right,second.right),
      bottom:Math.min(first.bottom,second.bottom)
    };
    const centerX=Math.trunc((clipped.x+clipped.right)/2);
    const centerY=Math.trunc((clipped.y+clipped.bottom)/2);
    const inside=(rect:NativeRect)=>rect.x<=centerX&&centerX<=rect.right
      &&rect.y<=centerY&&centerY<=rect.bottom;
    return inside(first)&&inside(second)?clipped:undefined;
  }
);
