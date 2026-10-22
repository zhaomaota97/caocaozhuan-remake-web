import {defineNativeFunction} from '../registry';

export interface NativeSurfaceRectBuffer {
  x:number[];
  y:number[];
  width:number[];
  height:number[];
}

export interface NativeSurfaceDrawState {
  currentSurface:number;
  deferred:boolean;
  surfaceWidth:number[];
  surfaceHeight:number[];
  dirty:NativeSurfaceRectBuffer;
  drawModes:number[];
  drawMasks:number[];
  drawValues:number[];
  drawParametersA:number[];
  drawParametersB:number[];
}

function currentIndex(state:NativeSurfaceDrawState):number{
  if(state.currentSurface<0||state.currentSurface>=state.surfaceWidth.length){
    throw new RangeError(`Native surface index ${state.currentSurface} is out of range`);
  }
  return state.currentSurface;
}

export interface NativeSurfaceFlushHost {
  flush(
    surface:number,x:number,y:number,width:number,height:number
  ):void;
}

/**
 * Original 0x47C883 immediate draw or deferred dirty-rectangle union. The
 * native x/y/width/height arrays are updated in their two independent pairs.
 */
export const nativeAccumulateSurfaceRect=defineNativeFunction(
  {
    address:'0x0047C883',name:'FUN_0047c883',status:'partial',
    evidence:'docs/native-main/pseudocode/0047c883.c'
  },
  (
    state:NativeSurfaceDrawState,x:number,y:number,width:number,height:number,
    host:NativeSurfaceFlushHost
  ):void=>{
    const index=currentIndex(state);
    if(width===0||height===0)return;
    if(!state.deferred){
      host.flush(index,x,y,width,height);
      return;
    }
    const {dirty}=state;
    if(dirty.width[index]===0){
      dirty.width[index]=width;
      dirty.x[index]=x;
    }else{
      const oldX=dirty.x[index]!;
      if(dirty.width[index]!+oldX<width+x){
        dirty.width[index]=(width+x)-oldX;
      }
      if(x<oldX){
        dirty.x[index]=x;
        dirty.width[index]=dirty.width[index]!+(oldX-x);
      }
    }
    if(dirty.height[index]===0){
      dirty.height[index]=height;
      dirty.y[index]=y;
    }else{
      const oldY=dirty.y[index]!;
      if(oldY+dirty.height[index]!<height+y){
        dirty.height[index]=(height+y)-oldY;
      }
      if(y<oldY){
        dirty.y[index]=y;
        dirty.height[index]=dirty.height[index]!+(oldY-y);
      }
    }
  }
);

export interface NativeSurfaceDimensions {
  width:number;
  height:number;
}

/** Original 0x47D1A5 current-surface width/height getter. */
export const nativeCurrentSurfaceSize=defineNativeFunction(
  {
    address:'0x0047D1A5',name:'FUN_0047d1a5',
    evidence:'docs/native-main/pseudocode/0047d1a5.c'
  },
  (state:NativeSurfaceDrawState):NativeSurfaceDimensions=>{
    const index=currentIndex(state);
    return {
      width:state.surfaceWidth[index]!,
      height:state.surfaceHeight[index]!
    };
  }
);

/** Original 0x47D1CA draw-mode and sub-4-bit mask selection. */
export const nativeSetSurfaceDrawMode=defineNativeFunction(
  {
    address:'0x0047D1CA',name:'FUN_0047d1ca',
    evidence:'docs/native-main/pseudocode/0047d1ca.c'
  },
  (state:NativeSurfaceDrawState,mode:number):void=>{
    const index=currentIndex(state);
    state.drawModes[index]=mode;
    if(mode<4){
      state.drawMasks[index]=0x0f>>((3-mode)&0x1f);
    }
  }
);

/** Original 0x47D239 secondary draw state with 4-bit mode adjustment. */
export const nativeSetSurfaceDrawState=defineNativeFunction(
  {
    address:'0x0047D239',name:'FUN_0047d239',
    evidence:'docs/native-main/pseudocode/0047d239.c'
  },
  (
    state:NativeSurfaceDrawState,value:number,
    parameterA:number,parameterB:number
  ):void=>{
    const index=currentIndex(state);
    state.drawValues[index]=value;
    if(state.drawModes[index]!<4){
      state.drawParametersA[index]=(parameterA&0x0f)+0x10;
      parameterB=(parameterB&0x0f)+0x10;
    }else{
      state.drawParametersA[index]=parameterA;
    }
    state.drawParametersB[index]=parameterB;
  }
);

/**
 * Original 0x47D1F1 primary/secondary draw-parameter selection.
 * The two globals map to drawParametersA/B and DAT_004ba3e0 maps to
 * drawValues in the five-array drawing state below.
 */
export const nativeSetSurfaceDrawParameters=defineNativeFunction(
  {
    address:'0x0047D1F1',name:'FUN_0047d1f1',
    evidence:'docs/native-main/pseudocode/0047d1f1.c'
  },
  (
    state:NativeSurfaceDrawState,value:number,
    parameterA:number,parameterB:number
  ):void=>{
    const index=currentIndex(state);
    state.drawValues[index]=value;
    if(state.drawModes[index]!<4){
      state.drawParametersA[index]=(parameterA&0x0f)+0x10;
      parameterB=(parameterB&0x0f)+0x10;
    }else{
      state.drawParametersA[index]=parameterA;
    }
    state.drawParametersB[index]=parameterB;
  }
);

export interface NativeSurfacePatternState {
  currentSurface:number;
  drawModes:number[];
  rowCount:number;
  pattern:Uint8Array;
}

/**
 * Original 0x47D38D pattern loader. Render mode 7 copies eight bytes per
 * pattern row; other modes expand four packed bytes into eight nibble values
 * biased by 0x10.
 */
export const nativeSetSurfacePattern=defineNativeFunction(
  {
    address:'0x0047D38D',name:'FUN_0047d38d',
    evidence:'docs/native-main/pseudocode/0047d38d.c'
  },
  (
    state:NativeSurfacePatternState,rowCount:number,source:Uint8Array
  ):void=>{
    const index=state.currentSurface;
    state.rowCount=rowCount;
    if((state.drawModes[index]??0)!==7){
      const packedRows=rowCount<<2;
      const required=rowCount<<3;
      if(state.pattern.length<required||source.length<packedRows){
        throw new RangeError('Native surface pattern buffer is truncated');
      }
      for(let row=0,output=0;row<packedRows;row++){
        const value=source[row]??0;
        state.pattern[output++]=(value>>4)+0x10;
        state.pattern[output++]=(value&0x0f)+0x10;
      }
      return;
    }
    const length=rowCount<<3;
    if(state.pattern.length<length||source.length<length){
      throw new RangeError('Native surface pattern buffer is truncated');
    }
    state.pattern.set(source.subarray(0,length),0);
  }
);

export interface NativeSurfaceRectangleState {
  currentSurface:number;
  originX:number[];
  originY:number[];
}

export interface NativeSurfaceRectangle {
  x:number;
  y:number;
  right:number;
  bottom:number;
}

export interface NativeSurfaceRectangleHost {
  directPattern(rect:NativeSurfaceRectangle):void;
  ditheredPattern(rect:NativeSurfaceRectangle):void;
  maskedPattern(rect:NativeSurfaceRectangle):void;
  setDither(mask:number):void;
}

/**
 * Original 0x47DBC3 rectangle drawing dispatch. Surface origins are applied
 * before coordinate normalization, and the operation is selected only after
 * the native ordering has been established.
 */
export const nativeDrawSurfaceRectangle=defineNativeFunction(
  {
    address:'0x0047DBC3',name:'FUN_0047dbc3',
    evidence:'docs/native-main/pseudocode/0047dbc3.c'
  },
  (
    state:NativeSurfaceRectangleState,
    x:number,y:number,width:number,height:number,operation:number,
    host:NativeSurfaceRectangleHost
  ):void=>{
    const index=state.currentSurface;
    if(index<0||index>=state.originX.length){
      throw new RangeError(`Native surface index ${index} is out of range`);
    }
    let left=x+state.originX[index]!;
    let top=y+state.originY[index]!;
    let right=state.originX[index]!+width;
    let bottom=state.originY[index]!+height;
    if(right<left)[left,right]=[right,left];
    if(bottom<top)[top,bottom]=[bottom,top];
    const rect={x:left,y:top,right,bottom};
    if(operation===0)host.directPattern(rect);
    else if(operation===1){
      host.setDither(0xffff);
      host.ditheredPattern(rect);
    }else if(operation===2)host.maskedPattern(rect);
  }
);
