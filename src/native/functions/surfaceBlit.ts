import {defineNativeFunction} from '../registry';

export interface NativeBorderRectangleHost {
  isVisible(window:unknown):boolean;
  begin():void;
  setDrawParameters(value:number,primary:number,secondary:number):void;
  copyRectangle(
    left:number,top:number,right:number,bottom:number
  ):void;
  blitRectangle(
    left:number,top:number,right:number,bottom:number
  ):void;
  drawRectangle(
    left:number,top:number,right:number,bottom:number
  ):void;
  end():void;
}

/**
 * Original 0x4611FA four-edge surface border. Copy mode also draws the inner
 * rectangle; non-copy mode only blits the four one-pixel edges. Both paths
 * reset draw parameters from 0x12 to 0x1F before leaving the surface guard.
 */
export const nativeDrawSurfaceBorder=defineNativeFunction(
  {
    address:'0x004611FA',name:'FUN_004611fa',
    evidence:'docs/native-main/pseudocode/004611fa.c'
  },
  (
    window:unknown,
    left:number,top:number,right:number,bottom:number,
    mode:number,host:NativeBorderRectangleHost
  ):void=>{
    if(!host.isVisible(window))return;
    host.begin();
    host.setDrawParameters(0,0x12,0);
    const width=right+(1-left);
    const height=bottom+(1-top);
    const draw=mode===0
      ?host.copyRectangle.bind(host)
      :host.blitRectangle.bind(host);
    draw(left,top,width,1);
    draw(left,bottom,width,1);
    draw(left,top,1,height);
    draw(right,top,1,height);
    if(mode===0)host.drawRectangle(left,top,right,bottom);
    host.setDrawParameters(0,0x1f,0);
    host.end();
  }
);
import {
  nativeBlendRowsAnd,nativeBlendRowsOr,nativeBlendRowsXor
} from './recordLeaves';
import {
  nativeIntersectWindowRectangle,type NativeRect
} from './windowSurfaceState';
import {nativeCopyBytes} from './frameResource';
import {
  nativeSetSurfaceDrawMode,nativeSetSurfaceDrawParameters,
  type NativeSurfaceDrawState
} from './windowDrawingState';
import {
  nativeInitializeGraphicsSurface,nativeSelectGraphicsSurface,
  type NativeGraphicsSurfaceState,type NativeSurfaceInitializeHost,
  type NativeSurfaceSelectHost
} from './windowSurfaceState';
import {
  nativeBeginPresentationFrame,nativeEndPresentationFrame,
  type NativeFrameNestingDependencies,type NativeFrameNestingState
} from './frameResource';
import {nativeDecrementRecordByte78} from './recordLeaves';
import {
  nativeDrawSurfaceRectangle,type NativeSurfaceRectangleHost,
  type NativeSurfaceRectangleState
} from './windowDrawingState';
import type {NativeE5Container} from './e5Container';
import {nativeReadCharacterContainerResource} from './wrapperFunctions';

interface NativeBlendBuffers {
  source:Uint8Array;
  sourceOffset:number;
  sourceStride:number;
  destination:Uint8Array;
  destinationOffset:number;
  destinationStride:number;
  width:number;
  height:number;
  mode:number;
}

function blendRows(
  input:NativeBlendBuffers,
  operation:(source:number,destination:number)=>number|undefined
):void{
  let source=input.sourceOffset;
  let destination=input.destinationOffset;
  for(let row=0;row<input.height;row++){
    for(let column=0;column<input.width;column++){
      const value=operation(
        input.source[source+column]??0,
        input.destination[destination+column]??0
      );
      if(value!==undefined){
        input.destination[destination+column]=value&0xff;
      }
    }
    source+=input.sourceStride;
    destination+=input.destinationStride;
  }
}

/** Original 0x47F649 opaque indexed row copy. */
export const nativeCopyBlitRows=defineNativeFunction(
  {
    address:'0x0047F649',name:'FUN_0047f649',
    evidence:'docs/native-main/pseudocode/0047f649.c'
  },
  (input:NativeBlendBuffers):void=>blendRows(input,source=>source)
);

export const nativeAndBlitRows=(input:NativeBlendBuffers):void=>
  nativeBlendRowsAnd(
    input.width,input.height,input.destinationStride,input.sourceStride,
    input.source.subarray(input.sourceOffset),
    input.destination.subarray(input.destinationOffset)
  );

export const nativeOrBlitRows=(input:NativeBlendBuffers):void=>
  nativeBlendRowsOr(
    input.width,input.height,input.destinationStride,input.sourceStride,
    input.source.subarray(input.sourceOffset),
    input.destination.subarray(input.destinationOffset)
  );

export const nativeXorBlitRows=(input:NativeBlendBuffers):void=>
  nativeBlendRowsXor(
    input.width,input.height,input.destinationStride,input.sourceStride,
    input.source.subarray(input.sourceOffset),
    input.destination.subarray(input.destinationOffset),input.mode
  );

/** Original 0x47F740 nonzero-transparent indexed blit. */
export const nativeTransparentBlitRows=defineNativeFunction(
  {
    address:'0x0047F740',name:'FUN_0047f740',
    evidence:'docs/native-main/pseudocode/0047f740.c'
  },
  (input:NativeBlendBuffers):void=>blendRows(input,(source,destination)=>{
    const transparency=input.mode!==7?source&0x0f:source;
    return transparency===0?undefined:source;
  })
);

/** Original 0x47F905 packed four-bit surface expansion. */
export const nativeExpandPackedSurface=defineNativeFunction(
  {
    address:'0x0047F905',name:'FUN_0047f905',
    evidence:'docs/native-main/pseudocode/0047f905.c'
  },
  (width:number,height:number,source:Uint8Array):Uint8Array=>{
    const destination=new Uint8Array(width*height);
    let sourceOffset=0,destinationOffset=0;
    const pairs=Math.trunc(width/2);
    const remainder=width&1;
    for(let row=0;row<height;row++){
      for(let pair=0;pair<pairs;pair++){
        const value=source[sourceOffset++]??0;
        destination[destinationOffset++]=((value>>4)|0x10)&0xff;
        destination[destinationOffset++]=((value&0x0f)|0x10)&0xff;
      }
      if(remainder!==0){
        const value=source[sourceOffset++]??0;
        destination[destinationOffset++]=((value>>4)|0x10)&0xff;
      }
    }
    return destination;
  }
);

export interface NativeStridedCopy {
  width:number;
  height:number;
  destinationStride:number;
  sourceStride:number;
  destinationOffset:number;
  sourceOffset:number;
  source:Uint8Array;
  destination:Uint8Array;
}

/** Original 0x47F794 surface-to-buffer strided row copy. */
export const nativeCopyStridedRows=defineNativeFunction(
  {
    address:'0x0047F794',name:'FUN_0047f794',
    evidence:'docs/native-main/pseudocode/0047f794.c'
  },
  (copy:NativeStridedCopy):void=>{
    if(copy.width<=0||copy.height<=0)return;
    let source=copy.sourceOffset;
    let destination=copy.destinationOffset;
    for(let row=0;row<copy.height;row++){
      copy.destination.set(
        copy.source.subarray(source,source+copy.width),destination
      );
      source+=copy.sourceStride;
      destination+=copy.destinationStride;
    }
  }
);

/** Original 0x47F8AC packed four-bit output conversion. */
export const nativePackSurface=defineNativeFunction(
  {
    address:'0x0047F8AC',name:'FUN_0047f8ac',
    evidence:'docs/native-main/pseudocode/0047f8ac.c'
  },
  (
    width:number,height:number,source:Uint8Array,
    destination:Uint8Array,destinationOffset=0
  ):Uint8Array=>{
    let sourceOffset=0;
    let output=destinationOffset;
    const pairs=Math.trunc(width/2);
    const remainder=width&1;
    for(let row=0;row<height;row++){
      for(let pair=0;pair<pairs;pair++){
        const first=source[sourceOffset++]??0;
        const second=source[sourceOffset++]??0;
        destination[output++]=(first*0x10+(second&0x0f))&0xff;
      }
      if(remainder!==0){
        destination[output++]=(source[sourceOffset++]??0)<<4;
      }
    }
    return destination;
  }
);

export interface NativeSurfaceBlitState {
  currentSurface:number;
  originX:number[];
  originY:number[];
  clipRects:NativeRect[];
  drawModes:number[];
  drawValues:number[];
  strides:number[];
}

export interface NativeSurfaceBlitHost {
  surfaceBytes(index:number):Uint8Array;
  surfaceOffset(index:number,x:number,y:number):number;
  flush(
    surface:number,x:number,y:number,width:number,height:number
  ):void;
}

/**
 * Original 0x47E09B clipped indexed surface blit. The source is expanded only
 * outside render mode 7; operation values 0/5 select copy, 1 XOR, 2 AND,
 * 3 OR and 4 nonzero-transparent drawing.
 */
export const nativeBlitSurface=defineNativeFunction(
  {
    address:'0x0047E09B',name:'FUN_0047e09b',status:'partial',
    evidence:'docs/native-main/pseudocode/0047e09b.c'
  },
  (
    state:NativeSurfaceBlitState,x:number,y:number,
    width:number,height:number,source:Uint8Array,
    host:NativeSurfaceBlitHost
  ):void=>{
    const index=state.currentSurface;
    if(index<0||index>=state.originX.length){
      throw new RangeError(`Native surface index ${index} is out of range`);
    }
    const left=x+state.originX[index]!;
    const top=y+state.originY[index]!;
    const right=left+width-1;
    const bottom=top+height-1;
    const clip=state.clipRects[index];
    if(!clip)throw new RangeError(`Native surface ${index} clip is missing`);
    const target=nativeIntersectWindowRectangle(
      {x:left,y:top,right,bottom},clip
    );
    if(!target)return;
    const mode=state.drawModes[index]??0;
    const sourceWidth=width>>>0;
    const pixels=mode===7
      ?source
      :nativeExpandPackedSurface(width,height,source);
    const sourceOffset=(target.y-top)*sourceWidth+(target.x-left);
    const destination=host.surfaceBytes(index);
    const destinationOffset=host.surfaceOffset(index,target.x,target.y);
    const required=sourceOffset
      +(target.bottom-target.y)*sourceWidth
      +(target.right-target.x);
    if(required>=pixels.length){
      throw new RangeError('Native surface blit source is truncated');
    }
    const buffers:NativeBlendBuffers={
      source:pixels,sourceOffset,sourceStride:sourceWidth,
      destination,destinationOffset,
      destinationStride:state.strides[index]!,
      width:target.right-target.x+1,
      height:target.bottom-target.y+1,
      mode
    };
    const operation=state.drawValues[index]??0;
    if(operation===0||operation===5)nativeCopyBlitRows(buffers);
    else if(operation===1)nativeXorBlitRows(buffers);
    else if(operation===2)nativeAndBlitRows(buffers);
    else if(operation===3)nativeOrBlitRows(buffers);
    else if(operation===4)nativeTransparentBlitRows(buffers);
    host.flush(
      index,target.x,target.y,
      target.right-target.x+1,target.bottom-target.y+1
    );
  }
);

/** Original 0x41E61F mode-7 surface read wrapper. */
export const nativeReadSurfaceMode7=defineNativeFunction(
  {
    address:'0x0041E61F',
    name:'FUN_0041e61f',
    evidence:'docs/native-main/pseudocode/0041e61f.c'
  },
  (
    state:NativeSurfaceReadState,drawing:NativeSurfaceDrawState,
    x:number,y:number,width:number,height:number,
    destination:Uint8Array,host:NativeSurfaceReadHost
  ):Uint8Array=>{
    drawing.currentSurface=state.currentSurface;
    nativeSetSurfaceDrawMode(drawing,7);
    state.drawModes[drawing.currentSurface]=
      drawing.drawModes[drawing.currentSurface]!;
    return nativeReadSurface(
      state,x,y,width,height,destination,host
    );
  }
);

export interface NativeSelectedBlitHost
  extends NativeSurfaceSelectHost,NativeSurfaceBlitHost {}

/** Original 0x41E64A selected-surface mode-7 blit wrapper. */
export const nativeBlitSelectedSurface=defineNativeFunction(
  {
    address:'0x0041E64A',
    name:'FUN_0041e64a',
    evidence:'docs/native-main/pseudocode/0041e64a.c'
  },
  (
    surface:NativeGraphicsSurfaceState,drawing:NativeSurfaceDrawState,
    blit:NativeSurfaceBlitState,x:number,y:number,width:number,height:number,
    operation:number,source:Uint8Array,host:NativeSelectedBlitHost
  ):void=>{
    nativeSelectGraphicsSurface(surface,0,host);
    drawing.currentSurface=surface.current;
    blit.currentSurface=surface.current;
    nativeSetSurfaceDrawMode(drawing,7);
    nativeSetSurfaceDrawParameters(drawing,operation,0,0);
    blit.drawValues[surface.current]=drawing.drawValues[surface.current]!;
    blit.drawModes[surface.current]=drawing.drawModes[surface.current]!;
    nativeBlitSurface(blit,x,y,width,height,source,host);
  }
);

export interface NativeSelectedSurfaceInitializeHost
  extends NativeSurfaceSelectHost,NativeSurfaceInitializeHost {}

/** Original 0x41E68F selected-surface initialization wrapper. */
export const nativeInitializeSelectedSurface=defineNativeFunction(
  {
    address:'0x0041E68F',
    name:'FUN_0041e68f',
    evidence:'docs/native-main/pseudocode/0041e68f.c'
  },
  (
    surface:NativeGraphicsSurfaceState,drawing:NativeSurfaceDrawState,
    host:NativeSelectedSurfaceInitializeHost
  ):void=>{
    nativeSelectGraphicsSurface(surface,0,host);
    drawing.currentSurface=surface.current;
    nativeInitializeGraphicsSurface(surface,drawing,host);
  }
);

/** Original 0x41E6A3 draw-state and inclusive-endpoint rectangle wrapper. */
export const nativeSetAndDrawRectangle=defineNativeFunction(
  {
    address:'0x0041E6A3',
    name:'FUN_0041e6a3',
    evidence:'docs/native-main/pseudocode/0041e6a3.c'
  },
  (
    drawing:NativeSurfaceDrawState,rectangle:NativeSurfaceRectangleState,
    x:number,y:number,width:number,height:number,operation:number,
    drawColor:number,host:NativeSurfaceRectangleHost
  ):void=>{
    rectangle.currentSurface=drawing.currentSurface;
    nativeSetSurfaceDrawParameters(drawing,0,drawColor,0);
    nativeDrawSurfaceRectangle(
      rectangle,x,y,x-1+width,y-1+height,operation,host
    );
  }
);

/** Original 0x41E8BA fixed 64x80 selected-surface blit. */
export const nativeBlitSelectedSurface64x80=defineNativeFunction(
  {
    address:'0x0041E8BA',
    name:'FUN_0041e8ba',
    evidence:'docs/native-main/pseudocode/0041e8ba.c'
  },
  (
    surface:NativeGraphicsSurfaceState,blit:NativeSurfaceBlitState,
    x:number,y:number,source:Uint8Array,host:NativeSelectedBlitHost
  ):void=>{
    nativeSelectGraphicsSurface(surface,0,host);
    blit.currentSurface=surface.current;
    nativeBlitSurface(blit,x,y,0x40,0x50,source,host);
  }
);

export interface NativeAlternatingSpriteState {
  container:NativeE5Container;
  buffers:[Uint8Array,Uint8Array];
  firstIndex:number;
  secondIndex:number;
  active:number;
}

/**
 * Original 0x41E8E1 alternating sprite cache. Repeated first/second indexes
 * reuse their buffers; all other indexes alternate between the two slots.
 */
export const nativeDrawAlternatingE5Sprite=defineNativeFunction(
  {
    address:'0x0041E8E1',
    name:'FUN_0041e8e1',
    evidence:'docs/native-main/pseudocode/0041e8e1.c'
  },
  (
    state:NativeAlternatingSpriteState,
    surface:NativeGraphicsSurfaceState,blit:NativeSurfaceBlitState,
    x:number,y:number,rawIndex:number,host:NativeSelectedBlitHost
  ):void=>{
    const index=rawIndex>0xe3?rawIndex%0xe4:rawIndex;
    let buffer:number;
    if(index===state.firstIndex){
      state.active=1;
      buffer=0;
    }else if(index===state.secondIndex){
      state.active=0;
      buffer=1;
    }else if(state.active===0){
      buffer=0;
      nativeReadCharacterContainerResource(
        state.container,index,state.buffers[0]
      );
      state.firstIndex=index;
      state.active=1;
    }else{
      buffer=1;
      nativeReadCharacterContainerResource(
        state.container,index,state.buffers[1]
      );
      state.secondIndex=index;
      state.active=0;
    }
    nativeBlitSelectedSurface64x80(
      surface,blit,x,y,state.buffers[buffer],host
    );
  }
);

export interface NativeIndexedLayerRecord {
  bytes:Uint8Array;
}

export interface NativeIndexedLayerHost
  extends NativeSurfaceBlitHost,NativeFrameNestingDependencies {
  lockSurface(index:number):number;
  resource(byteLength:number):Uint8Array;
}

function readLayerI32(record:NativeIndexedLayerRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native indexed layer is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getInt32(offset,true);
}

function readLayerU32(record:NativeIndexedLayerRecord,offset:number):number{
  return readLayerI32(record,offset)>>>0;
}

/**
 * Original 0x473623 indexed-layer draw. 0x4735FE first decrements the nonzero
 * +0x78 index; the selected layer's x/y/width/height are then read from the
 * four parallel native arrays and blitted over one presentation layer.
 */
export const nativeDrawIndexedLayer=defineNativeFunction(
  {
    address:'0x00473623',
    name:'FUN_00473623',
    evidence:'docs/native-main/pseudocode/00473623.c'
  },
  (
    record:NativeIndexedLayerRecord,
    surface:NativeGraphicsSurfaceState,
    drawing:NativeSurfaceDrawState,
    blit:NativeSurfaceBlitState,
    frame:NativeFrameNestingState,
    host:NativeIndexedLayerHost
  ):void=>{
    nativeDecrementRecordByte78(record);
    const index=record.bytes[0x78]??0;
    let byteLength=0;
    for(let layer=0;layer<index;layer++){
      byteLength=(byteLength+readLayerI32(record,0x60+layer*4))>>>0;
    }
    nativeSelectGraphicsSurface(surface,0,host);
    drawing.currentSurface=surface.current;
    blit.currentSurface=surface.current;
    nativeSetSurfaceDrawParameters(drawing,4,0x1f,0);
    blit.drawValues[surface.current]=drawing.drawValues[surface.current]!;
    blit.drawModes[surface.current]=drawing.drawModes[surface.current]!;
    nativeBeginPresentationFrame(frame,host);
    const source=host.resource(byteLength);
    nativeBlitSurface(
      blit,
      readLayerI32(record,index*4),
      readLayerI32(record,0x18+index*4),
      readLayerU32(record,0x30+index*4),
      readLayerI32(record,0x48+index*4),
      source,host
    );
    nativeEndPresentationFrame(frame,host);
  }
);

export interface NativeLayeredRectRecord {
  bytes:Uint8Array;
}

export interface NativeLayeredRectHost extends NativeSurfaceBlitHost {
  allocate(size:number):Uint8Array;
}

type NativeLayeredSurfaceState=NativeSurfaceBlitState&NativeSurfaceDrawState;

function layeredI32(record:NativeLayeredRectRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native layered rectangle record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getInt32(offset,true);
}

function writeLayeredU32(
  record:NativeLayeredRectRecord,offset:number,value:number
):void{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native layered rectangle record is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

/**
 * Original 0x443AED battle-layer composition. View `+0x78/+0x7C/+0x80`
 * provide left/right/top; record `+0x0C/+0x20/+0x24` provide type/x/size.
 */
export const nativeComposeBattleLayers=defineNativeFunction(
  {
    address:'0x00443AED',name:'FUN_00443aed',
    evidence:'docs/native-main/pseudocode/00443aed.c'
  },
  (
    state:NativeLayeredSurfaceState,view:NativeLayeredRectRecord,
    record:NativeLayeredRectRecord|undefined,topLayer:number,
    host:NativeLayeredRectHost
  ):void=>{
    nativeSetSurfaceDrawParameters(state,4,0x12,0);
    const left=layeredI32(view,0x78);
    const top=layeredI32(view,0x80);
    if(topLayer!==0){
      nativeBlitSurface(
        state,left,top-0x10,0x270,0x80,
        host.allocate(0x24000),host
      );
    }
    if(!record)return;
    const type=record.bytes[0x0c];
    if(type===undefined)throw new RangeError('Native layered record is truncated');
    if(type===0xff)return;
    const size=layeredI32(record,0x24);
    const recordX=layeredI32(record,0x20);
    const adjustment=size===0x60?0:0x10;
    nativeBlitSurface(
      state,recordX-adjustment,top-adjustment,size,size,
      host.allocate(type===1?0x1c000:0x20000),host
    );
  }
);

/**
 * Original 0x443C1D clipped animation-layer submission. The horizontal span
 * is clamped to view `+0x78/+0x7C`; record `+0x24` receives the source width.
 */
export const nativeSubmitAnimationLayer=defineNativeFunction(
  {
    address:'0x00443C1D',name:'FUN_00443c1d',
    evidence:'docs/native-main/pseudocode/00443c1d.c'
  },
  (
    state:NativeLayeredSurfaceState,view:NativeLayeredRectRecord,
    screenX:number,screenY:number,width:number,height:number,
    source:Uint8Array,record:NativeLayeredRectRecord,
    host:NativeLayeredRectHost
  ):void=>{
    let x=screenX;
    const left=layeredI32(view,0x78);
    const right=layeredI32(view,0x7c);
    if(x<left)x=left;
    if(right<=x+width)x=right-width-1;
    writeLayeredU32(record,0x24,width);
    const type=record.bytes[0x0c];
    if(type===undefined)throw new RangeError('Native layered record is truncated');
    const scratch=host.allocate(type===1?0x1c000:0x20000);
    nativeCopyBytes(source,scratch,0x4000);
    nativeSetSurfaceDrawParameters(state,4,0x12,0);
    nativeBlitSurface(state,x,screenY,width,height,source,host);
  }
);

export interface NativeSurfaceClipState {
  currentSurface:number;
  originX:number[];
  originY:number[];
  surfaceWidth:number[];
  surfaceHeight:number[];
  clipRects:NativeRect[];
}

/**
 * Original 0x47D281 clip rectangle update. Surface origins are added to the
 * requested coordinates and each edge is clamped to the native surface.
 */
export const nativeSetSurfaceClip=defineNativeFunction(
  {
    address:'0x0047D281',name:'FUN_0047d281',
    evidence:'docs/native-main/pseudocode/0047d281.c'
  },
  (
    state:NativeSurfaceClipState,x:number,y:number,
    width:number,height:number
  ):void=>{
    const index=state.currentSurface;
    if(index<0||index>=state.originX.length){
      throw new RangeError(`Native surface index ${index} is out of range`);
    }
    const originX=state.originX[index]!;
    const originY=state.originY[index]!;
    const left=Math.max(0,x+originX);
    const right=Math.min(state.surfaceWidth[index]!-1,originX+width);
    const top=Math.max(0,y+originY);
    const bottom=Math.min(state.surfaceHeight[index]!-1,originY+height);
    state.clipRects[index]={x:left,y:top,right,bottom};
  }
);

export interface NativeBattleLayerState extends NativeSurfaceClipState {
  drawMode:number;
}

export interface NativeBattleLayerHost {
  alternateView():boolean;
  viewWidth():number;
  viewHeight():number;
  setInk(value:number):void;
  blit(
    screenX:number,screenY:number,width:number,height:number,
    source:Uint8Array
  ):void;
}

/**
 * Original 0x451913 battle-layer blit wrapper. Zero uses top 0x28; nonzero
 * uses top 0x38. The clip and ink are established before the blit and ink is
 * restored afterward.
 */
export const nativeBlitBattleLayer=defineNativeFunction(
  {
    address:'0x00451913',name:'FUN_00451913',
    evidence:'docs/native-main/pseudocode/00451913.c'
  },
  (
    state:NativeBattleLayerState,screenX:number,screenY:number,
    width:number,height:number,source:Uint8Array,ink:number,
    host:NativeBattleLayerHost
  ):void=>{
    const top=host.alternateView()?0x38:0x28;
    nativeSetSurfaceClip(
      state,0,top,host.viewWidth(),host.viewHeight()
    );
    host.setInk(ink);
    host.blit(screenX,screenY,width,height,source);
    host.setInk(0);
  }
);

export interface NativeSurfaceReadState {
  currentSurface:number;
  originX:number[];
  originY:number[];
  clipRects:NativeRect[];
  drawModes:number[];
  strides:number[];
}

export interface NativeSurfaceReadHost {
  surfaceBytes(index:number):Uint8Array;
  surfaceOffset(index:number,x:number,y:number):number;
}

/**
 * Original 0x47E251 clipped surface read. Modes below 4 are copied into a
 * temporary indexed surface and packed by 0x47F8AC; mode 4+ reads full bytes.
 */
export const nativeReadSurface=defineNativeFunction(
  {
    address:'0x0047E251',name:'FUN_0047e251',status:'partial',
    evidence:'docs/native-main/pseudocode/0047e251.c'
  },
  (
    state:NativeSurfaceReadState,x:number,y:number,
    width:number,height:number,destination:Uint8Array,
    host:NativeSurfaceReadHost
  ):Uint8Array=>{
    const index=state.currentSurface;
    if(index<0||index>=state.originX.length){
      throw new RangeError(`Native surface index ${index} is out of range`);
    }
    const left=x+state.originX[index]!;
    const top=y+state.originY[index]!;
    const right=left+width-1;
    const bottom=top+height-1;
    const clip=state.clipRects[index];
    if(!clip)throw new RangeError(`Native surface ${index} clip is missing`);
    const target=nativeIntersectWindowRectangle(
      {x:left,y:top,right,bottom},clip
    );
    if(!target)return destination;
    const source=host.surfaceBytes(index);
    const sourceOffset=host.surfaceOffset(index,target.x,target.y);
    const copy={
      width:target.right-target.x+1,
      height:target.bottom-target.y+1,
      destinationStride:width,
      sourceStride:state.strides[index]!,
      destinationOffset:(target.y-top)*width+(target.x-left),
      sourceOffset,
      source,
      destination
    };
    if((state.drawModes[index]??0)>=4){
      nativeCopyStridedRows(copy);
      return destination;
    }
    const temporary=new Uint8Array(width*height+1);
    copy.destination=temporary;
    nativeCopyStridedRows(copy);
    return nativePackSurface(width,height,temporary,destination);
  }
);

/** Original 0x4519E6 surface-read forwarding wrapper. */
export const nativeReadSurfaceWrapper4519e6=defineNativeFunction(
  {
    address:'0x004519E6',name:'FUN_004519e6',
    evidence:'docs/native-main/pseudocode/004519e6.c'
  },
  (
    state:NativeSurfaceReadState,x:number,y:number,width:number,height:number,
    destination:Uint8Array,host:NativeSurfaceReadHost
  ):Uint8Array=>nativeReadSurface(
    state,x,y,width,height,destination,host
  )
);

export interface NativeSurfacePatternFillState {
  currentSurface:number;
  clipRects:NativeRect[];
  strides:number[];
  drawModes:number[];
  drawValues:number[];
  patternRows:number;
  pattern:Uint8Array;
}

export interface NativeSurfacePatternFillHost {
  surfaceBytes(index:number):Uint8Array;
  surfaceOffset(index:number,x:number,y:number):number;
  flush(
    surface:number,x:number,y:number,width:number,height:number
  ):void;
}

/**
 * Original 0x47DD8F patterned rectangle fill. The eight-byte pattern row is
 * repeated by display row modulo patternRows; values 0 and 5 overwrite,
 * 1 XORs, 2 ANDs, 3 ORs and 4 writes only nonzero pattern pixels.
 */
export const nativeFillSurfacePattern=defineNativeFunction(
  {
    address:'0x0047DD8F',name:'FUN_0047dd8f',status:'partial',
    evidence:'docs/native-main/pseudocode/0047dd8f.c'
  },
  (
    state:NativeSurfacePatternFillState,rect:NativeRect,
    host:NativeSurfacePatternFillHost
  ):void=>{
    const index=state.currentSurface;
    if(index<0||index>=state.clipRects.length){
      throw new RangeError(`Native surface index ${index} is out of range`);
    }
    const clip=state.clipRects[index];
    if(!clip)throw new RangeError(`Native surface ${index} clip is missing`);
    if(state.patternRows<=0){
      throw new RangeError('Native surface pattern row count is invalid');
    }
    const target=nativeIntersectWindowRectangle(rect,clip);
    if(!target)return;
    const destination=host.surfaceBytes(index);
    let offset=host.surfaceOffset(index,target.x,target.y);
    const stride=state.strides[index]!;
    const mode=state.drawModes[index]??0;
    const operation=state.drawValues[index]??0;
    for(let y=target.y;y<=target.bottom;y++){
      const patternRow=(y%state.patternRows)*8;
      for(let x=target.x;x<=target.right;x++){
        const ink=state.pattern[patternRow+(x&7)]??0;
        if(operation===1){
          let value=(destination[offset]??0)^ink;
          if(mode!==7)value=(value&0x0f)|0x10;
          destination[offset]=value;
        }else if(operation===2){
          destination[offset]=(destination[offset]??0)&ink;
        }else if(operation===3){
          destination[offset]=(destination[offset]??0)|ink;
        }else if(operation===4){
          if(ink!==0)destination[offset]=ink;
        }else if(operation===0||operation===5){
          destination[offset]=ink;
        }
        offset++;
      }
      offset+=stride-(target.right-target.x+1);
    }
    host.flush(
      index,target.x,target.y,
      target.right-target.x+1,target.bottom-target.y+1
    );
  }
);

export interface NativeDitherState {
  currentSurface:number;
  drawValues:number[];
  drawParametersA:number[];
  drawParametersB:number[];
}

/** Original 0x47D723 sixteen-bit primary/secondary dither selection. */
export const nativeSelectDitherMask=defineNativeFunction(
  {
    address:'0x0047D723',name:'FUN_0047d723',
    evidence:'docs/native-main/pseudocode/0047d723.c'
  },
  (state:NativeDitherState,mask:number):Uint8Array=>{
    const index=state.currentSurface;
    const operation=state.drawValues[index]??0;
    const primary=state.drawParametersA[index]??0;
    const secondary=state.drawParametersB[index]??0;
    let first:number,second:number;
    if(operation===5){
      first=secondary;
      second=primary;
    }else{
      first=primary;
      second=operation===4?0:secondary;
    }
    const output=new Uint8Array(16);
    let bits=mask>>>0;
    for(let index=0;index<16;index++){
      output[index]=(bits&0x8000)!==0?first:second;
      bits=(bits<<1)&0xffff;
    }
    return output;
  }
);

/** Original 0x47F61D repeated color-bar fill. */
export const nativeFillColorRows=defineNativeFunction(
  {
    address:'0x0047F61D',name:'FUN_0047f61d',
    evidence:'docs/native-main/pseudocode/0047f61d.c'
  },
  (
    width:number,height:number,stride:number,color:number,
    destination:Uint8Array,destinationOffset=0
  ):Uint8Array=>{
    let offset=destinationOffset;
    for(let row=0;row<height;row++){
      destination.fill(color&0xff,offset,offset+width);
      offset+=stride;
    }
    return destination;
  }
);

export interface NativeFilledRectangleState {
  currentSurface:number;
  clipRects:NativeRect[];
  strides:number[];
  drawModes:number[];
  drawValues:number[];
  drawParametersA:number[];
  drawParametersB:number[];
}

/**
 * Original 0x47DC50 direct/no-pattern rectangle fill. Operations 0/4 use the
 * primary color, 5 uses secondary, and 1/2/3 perform XOR/AND/OR.
 */
export const nativeFillSurfaceRectangle=defineNativeFunction(
  {
    address:'0x0047DC50',name:'FUN_0047dc50',
    evidence:'docs/native-main/pseudocode/0047dc50.c'
  },
  (
    state:NativeFilledRectangleState,rect:NativeRect,
    host:NativeSurfacePatternFillHost
  ):void=>{
    const index=state.currentSurface;
    if(index<0||index>=state.clipRects.length){
      throw new RangeError(`Native surface index ${index} is out of range`);
    }
    const clip=state.clipRects[index];
    if(!clip)throw new RangeError(`Native surface ${index} clip is missing`);
    const target=nativeIntersectWindowRectangle(rect,clip);
    if(!target)return;
    const destination=host.surfaceBytes(index);
    let offset=host.surfaceOffset(index,target.x,target.y);
    const stride=state.strides[index]!;
    const mode=state.drawModes[index]??0;
    const operation=state.drawValues[index]??0;
    const primary=state.drawParametersA[index]??0;
    const color=operation===5
      ?state.drawParametersB[index]??0:primary;
    for(let y=target.y;y<=target.bottom;y++){
      for(let x=target.x;x<=target.right;x++){
        if(operation===1){
          let value=(destination[offset]??0)^color;
          if(mode!==7)value=(value&0x0f)|0x10;
          destination[offset]=value;
        }else if(operation===2){
          destination[offset]=(destination[offset]??0)&color;
        }else if(operation===3){
          destination[offset]=(destination[offset]??0)|color;
        }else if(operation===0||operation===4||operation===5){
          destination[offset]=color;
        }
        offset++;
      }
      offset+=stride-(target.right-target.x+1);
    }
    host.flush(
      index,target.x,target.y,
      target.right-target.x+1,target.bottom-target.y+1
    );
  }
);

export interface NativeDitherDrawState {
  currentSurface:number;
  strides:number[];
  drawModes:number[];
  drawValues:number[];
  dither:Uint8Array;
}

export interface NativeDitherLineHost {
  surfaceBytes(index:number):Uint8Array;
  surfaceOffset(index:number,x:number,y:number):number;
}

function drawDitherLine(
  state:NativeDitherDrawState,rect:NativeRect,horizontal:boolean,
  host:NativeDitherLineHost
):void{
  const index=state.currentSurface;
  const destination=host.surfaceBytes(index);
  let offset=host.surfaceOffset(index,rect.x,rect.y);
  const operation=state.drawValues[index]??0;
  const mode=state.drawModes[index]??0;
  const count=horizontal?rect.right-rect.x:rect.bottom-rect.y;
  if(count<0)return;
  for(let step=0;step<=count;step++){
    const ink=state.dither[step&0x0f]??0;
    if(operation===1){
      let value=(destination[offset]??0)^ink;
      if(mode!==7)value=(value&0x0f)|0x10;
      destination[offset]=value;
    }else if(operation===2){
      destination[offset]=(destination[offset]??0)&ink;
    }else if(operation===3){
      destination[offset]=(destination[offset]??0)|ink;
    }else if(operation===4){
      if(ink!==0)destination[offset]=ink;
    }else if(operation===0||operation===5){
      destination[offset]=ink;
    }
    offset+=horizontal?1:state.strides[index]!;
  }
}

/** Original 0x47D77B horizontal dither line. */
export const nativeDrawDitherLine=defineNativeFunction(
  {
    address:'0x0047D77B',name:'FUN_0047d77b',
    evidence:'docs/native-main/pseudocode/0047d77b.c'
  },
  (
    state:NativeDitherDrawState,rect:NativeRect,host:NativeDitherLineHost
  ):void=>drawDitherLine(state,rect,true,host)
);

/** Original 0x47D89B vertical dither line. */
export const nativeDrawVerticalDitherLine=defineNativeFunction(
  {
    address:'0x0047D89B',name:'FUN_0047d89b',
    evidence:'docs/native-main/pseudocode/0047d89b.c'
  },
  (
    state:NativeDitherDrawState,rect:NativeRect,host:NativeDitherLineHost
  ):void=>drawDitherLine(state,rect,false,host)
);

export interface NativeDitherBorderState extends NativeDitherDrawState {
  clipRects:NativeRect[];
}

export interface NativeDitherBorderHost extends NativeDitherLineHost {
  flush(
    surface:number,x:number,y:number,width:number,height:number
  ):void;
}

/**
 * Original 0x47DF7B clipped border dispatcher. Edge tests use the original
 * rectangle while pixel writes use the clipped rectangle.
 */
export const nativeDrawDitherBorder=defineNativeFunction(
  {
    address:'0x0047DF7B',name:'FUN_0047df7b',
    evidence:'docs/native-main/pseudocode/0047df7b.c'
  },
  (
    state:NativeDitherBorderState,rect:NativeRect,
    host:NativeDitherBorderHost
  ):void=>{
    const index=state.currentSurface;
    const clip=state.clipRects[index];
    if(!clip)throw new RangeError(`Native surface ${index} clip is missing`);
    const target=nativeIntersectWindowRectangle(rect,clip);
    if(!target)return;
    const width=target.right-target.x+1;
    const height=target.bottom-target.y+1;
    if(
      rect.y===target.y&&rect.x<=target.x&&target.right<=rect.right
    ){
      nativeDrawDitherLine(
        state,{x:target.x,y:target.y,right:target.right,bottom:target.y},
        host
      );
      host.flush(index,target.x,target.y,width,1);
    }
    if(
      rect.x===target.x&&rect.y<=target.y&&(
        rect.bottom<target.bottom
        ||target.bottom<=rect.bottom
      )
    ){
      nativeDrawVerticalDitherLine(
        state,{x:target.x,y:target.y,right:target.x,bottom:target.bottom},
        host
      );
      host.flush(index,target.x,target.y,1,height);
    }
    if(
      rect.bottom===target.bottom&&rect.x<=target.x
      &&target.right<=rect.right
    ){
      if(rect.right<target.right)return;
      nativeDrawDitherLine(
        state,{x:target.x,y:target.bottom,right:target.right,bottom:target.bottom},
        host
      );
      host.flush(index,target.x,target.bottom,width,1);
    }
    if(
      rect.right===target.right&&rect.y<=target.y
      &&target.bottom<=rect.bottom
    ){
      nativeDrawVerticalDitherLine(
        state,{x:target.right,y:target.y,right:target.right,bottom:target.bottom},
        host
      );
      host.flush(index,target.right,target.y,1,height);
    }
  }
);

function expandMaskRows(
  width:number,height:number,mask:Uint8Array,
  foreground:number,background:number,
  destination:Uint8Array,destinationStride:number=width,
  destinationOffset=0,transparentZero=false
):Uint8Array{
  let maskOffset=0;
  let output=destinationOffset;
  const fullBytes=Math.trunc(width/8);
  const remainder=width&7;
  for(let row=0;row<height;row++){
    for(let byte=0;byte<fullBytes;byte++){
      let bits=mask[maskOffset++]??0;
      for(let bit=0;bit<8;bit++){
        if((bits&0x80)!==0)destination[output]=foreground;
        else if(!transparentZero)destination[output]=background;
        output++;
        bits=(bits<<1)&0xff;
      }
    }
    if(remainder!==0){
      let bits=mask[maskOffset++]??0;
      for(let bit=0;bit<remainder;bit++){
        if((bits&0x80)!==0)destination[output]=foreground;
        else if(!transparentZero)destination[output]=background;
        output++;
        bits=(bits<<1)&0xff;
      }
    }
    output+=destinationStride-width;
  }
  return destination;
}

/** Original 0x47E621 one-bit mask expansion into contiguous rows. */
export const nativeExpandMaskSurface=defineNativeFunction(
  {
    address:'0x0047E621',name:'FUN_0047e621',
    evidence:'docs/native-main/pseudocode/0047e621.c'
  },
  (
    width:number,height:number,mask:Uint8Array,
    foreground:number,background:number
  ):Uint8Array=>expandMaskRows(
    width,height,mask,foreground,background,
    new Uint8Array(width*height)
  )
);

/** Original 0x47F7C2 direct two-color mask expansion with destination stride. */
export const nativeExpandMaskRows=defineNativeFunction(
  {
    address:'0x0047F7C2',name:'FUN_0047f7c2',
    evidence:'docs/native-main/pseudocode/0047f7c2.c'
  },
  (
    width:number,height:number,destinationStride:number,
    foreground:number,background:number,mask:Uint8Array,
    destination:Uint8Array,destinationOffset=0
  ):Uint8Array=>expandMaskRows(
    width,height,mask,foreground,background,
    destination,destinationStride,destinationOffset
  )
);

/** Original 0x47F83B transparent-zero mask expansion with destination stride. */
export const nativeExpandMaskTransparentRows=defineNativeFunction(
  {
    address:'0x0047F83B',name:'FUN_0047f83b',
    evidence:'docs/native-main/pseudocode/0047f83b.c'
  },
  (
    width:number,height:number,destinationStride:number,
    foreground:number,mask:Uint8Array,
    destination:Uint8Array,destinationOffset=0
  ):Uint8Array=>expandMaskRows(
    width,height,mask,foreground,0,
    destination,destinationStride,destinationOffset,true
  )
);

export interface NativeMaskedSurfaceState {
  currentSurface:number;
  originX:number[];
  originY:number[];
  clipRects:NativeRect[];
  strides:number[];
  drawModes:number[];
  drawValues:number[];
  drawParametersA:number[];
  drawParametersB:number[];
}

/**
 * Original 0x47E382 one-bit masked sprite blit. The fully-contained copy and
 * transparent fast paths expand directly into the destination surface; the
 * clipped general path expands into a temporary contiguous surface first.
 */
export const nativeBlitMaskedSurface=defineNativeFunction(
  {
    address:'0x0047E382',name:'FUN_0047e382',status:'partial',
    evidence:'docs/native-main/pseudocode/0047e382.c'
  },
  (
    state:NativeMaskedSurfaceState,x:number,y:number,
    width:number,height:number,mask:Uint8Array,
    host:NativeSurfaceBlitHost
  ):void=>{
    const index=state.currentSurface;
    if(index<0||index>=state.originX.length){
      throw new RangeError(`Native surface index ${index} is out of range`);
    }
    const left=x+state.originX[index]!;
    const top=y+state.originY[index]!;
    const right=left+width-1;
    const bottom=top+height-1;
    const clip=state.clipRects[index];
    if(!clip)throw new RangeError(`Native surface ${index} clip is missing`);
    const target=nativeIntersectWindowRectangle(
      {x:left,y:top,right,bottom},clip
    );
    if(!target)return;
    const operation=state.drawValues[index]??0;
    const primary=state.drawParametersA[index]??0;
    const secondary=state.drawParametersB[index]??0;
    const foreground=operation===5?secondary:primary;
    const background=operation===4?0:operation===5?primary:secondary;
    const destination=host.surfaceBytes(index);
    const destinationOffset=host.surfaceOffset(index,target.x,target.y);
    const destinationStride=state.strides[index]!;
    const fullyContained=(
      target.x===left&&target.y===top
      &&target.right===right&&target.bottom===bottom
    );
    if(fullyContained&&(operation===0||operation===5)){
      nativeExpandMaskRows(
        width,height,destinationStride,foreground,background,
        mask,destination,destinationOffset
      );
      host.flush(index,left,top,width,height);
      return;
    }
    if(fullyContained&&operation===4){
      nativeExpandMaskTransparentRows(
        width,height,destinationStride,foreground,mask,
        destination,destinationOffset
      );
      host.flush(index,left,top,width,height);
      return;
    }
    const expanded=nativeExpandMaskSurface(
      width,height,mask,foreground,background
    );
    const sourceOffset=(target.y-top)*width+(target.x-left);
    const buffers:NativeBlendBuffers={
      source:expanded,sourceOffset,sourceStride:width,
      destination,destinationOffset,destinationStride,
      width:target.right-target.x+1,
      height:target.bottom-target.y+1,
      mode:state.drawModes[index]??0
    };
    if(operation===0||operation===5)nativeCopyBlitRows(buffers);
    else if(operation===1)nativeXorBlitRows(buffers);
    else if(operation===2)nativeAndBlitRows(buffers);
    else if(operation===3)nativeOrBlitRows(buffers);
    else if(operation===4)nativeTransparentBlitRows(buffers);
    host.flush(
      index,target.x,target.y,
      target.right-target.x+1,target.bottom-target.y+1
    );
  }
);
