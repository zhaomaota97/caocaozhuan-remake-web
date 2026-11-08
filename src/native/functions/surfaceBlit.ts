import {defineNativeFunction} from '../registry';
import {
  nativeGridCellOffset,nativePixelRowOffset
} from './miscNativeFunctions';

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
  nativeDrawSurfaceLine,nativeIntersectWindowRectangle,
  type NativeRect,type NativeSurfacePixelBounds,type NativeSurfacePixelHost
} from './windowSurfaceState';
import {nativeCopyBytes} from './frameResource';
import {
  nativeAccumulateSurfaceRect,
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
import {
  nativeDecrementRecordByte78,nativeUnsignedFloorSubtract
} from './recordLeaves';
import {
  nativeDrawSurfaceRectangle,type NativeSurfaceRectangleHost,
  type NativeSurfaceRectangleState
} from './windowDrawingState';
import type {NativeE5Container} from './e5Container';
import {nativeReadCharacterContainerResource} from './wrapperFunctions';
import {nativeDialogDword3c,nativeDialogDword40} from './recordFields';
import {nativeDarkenedColorPixel} from './palette';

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

export interface NativeGridTileDrawHost {
  lockSurface(index:number):number;
  beginLayer():void;
  endLayer():void;
  tileSource(resourceOffset:number):Uint8Array;
  surfaceBlit():{
    state:NativeSurfaceBlitState;
    host:NativeSurfaceBlitHost;
  };
}

/**
 * Original 0x45CCA0 eight-column map-tile draw. The function selects surface
 * 8, opens a presentation frame, derives source coordinates from the grid
 * index, selects ink 0x1F and blits a 0x30-square tile before restoring
 * surface 0.
 */
export const nativeDrawGridMapTile=defineNativeFunction(
  {
    address:'0x0045CCA0',
    name:'FUN_0045cca0',
    evidence:'docs/native-main/pseudocode/0045cca0.c'
  },
  (
    index:number,surface:NativeGraphicsSurfaceState,
    drawing:NativeSurfaceDrawState,frame:NativeFrameNestingState,
    host:NativeGridTileDrawHost
  ):void=>{
    const tileIndex=index>>>0;
    nativeSelectGraphicsSurface(surface,8,{lockSurface:host.lockSurface});
    nativeBeginPresentationFrame(frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
    const sourceX=nativeGridCellOffset(tileIndex);
    const sourceY=nativePixelRowOffset(tileIndex);
    drawing.currentSurface=surface.current;
    nativeSetSurfaceDrawParameters(drawing,0,0x1f,0);
    const source=host.tileSource(tileIndex*0x900);
    const blit=host.surfaceBlit();
    nativeBlitSurface(
      blit.state,sourceX,sourceY,0x30,0x30,source,blit.host
    );
    nativeEndPresentationFrame(frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
    nativeSelectGraphicsSurface(surface,0,{lockSurface:host.lockSurface});
  }
);

/**
 * Original 0x47E09B clipped indexed surface blit. The source is expanded only
 * outside render mode 7; operation values 0/5 select copy, 1 XOR, 2 AND,
 * 3 OR and 4 nonzero-transparent drawing.
 */
export const nativeBlitSurface=defineNativeFunction(
  {
    address:'0x0047E09B',name:'FUN_0047e09b',
    evidence:
      'docs/native-main/pseudocode/0047e09b.c; indexed surface bytes and ' +
      'flush are supplied by the host'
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
  scratchBuffer?(size:number):Uint8Array;
}

export interface NativeSurfaceArrayRecord {
  bytes:Uint8Array;
}

export interface NativeSurfaceArrayReadHost {
  destinationBuffer(slot:number):Uint8Array;
  readSurface(slot:number):{
    state:NativeSurfaceReadState;
    host:NativeSurfaceReadHost;
  };
}

function surfaceRecordDword(record:NativeSurfaceArrayRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native surface-array record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

/**
 * Original 0x402221 per-slot surface read. Slot records store destination
 * pointers at +0x6BC/+0x6C0, dimensions at +0x08/+0x0C and source pointers at
 * +0xC2C; the selected surface is read through 0x47E251.
 */
export const nativeReadSurfaceArraySlot=defineNativeFunction(
  {
    address:'0x00402221',
    name:'FUN_00402221',
    evidence:'docs/native-main/pseudocode/00402221.c'
  },
  (
    record:NativeSurfaceArrayRecord,index:number,
    host:NativeSurfaceArrayReadHost
  ):void=>{
    const slot=index&255;
    const destinationOffset=0x6bc+slot*8;
    const sourceOffset=0xc2c+slot*4;
    const width=surfaceRecordDword(record,8);
    const height=surfaceRecordDword(record,0xc);
    surfaceRecordDword(record,destinationOffset);
    surfaceRecordDword(record,destinationOffset+4);
    surfaceRecordDword(record,sourceOffset);
    const destination=host.destinationBuffer(slot);
    const surface=host.readSurface(slot);
    nativeReadSurface(
      surface.state,0,0,width,height,destination,surface.host
    );
  }
);

/**
 * Original 0x47E251 clipped surface read. Modes below 4 are copied into a
 * temporary indexed surface and packed by 0x47F8AC; mode 4+ reads full bytes.
 */
export const nativeReadSurface=defineNativeFunction(
  {
    address:'0x0047E251',name:'FUN_0047e251',
    evidence:
      'docs/native-main/pseudocode/0047e251.c; clipped sub-mode-4 reads ' +
      'require the host to supply the native uninitialized scratch surface'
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
    const fullCoverage=target.x===left&&target.y===top
      &&target.right===right&&target.bottom===bottom;
    const size=width*height+1;
    const temporary=fullCoverage
      ?new Uint8Array(size)
      :host.scratchBuffer?.(size);
    if(!temporary||temporary.length<size){
      throw new RangeError(
        'Clipped native surface read requires a captured scratch surface'
      );
    }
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

/**
 * Original 0x47F5F9 surface clear. Render mode 7 clears to index zero; every
 * other mode uses the native 0x10 background index.
 */
export const nativeClearSurfaceMode=defineNativeFunction(
  {
    address:'0x0047F5F9',
    name:'FUN_0047f5f9',
    evidence:'docs/native-main/pseudocode/0047f5f9.c'
  },
  (
    width:number,height:number,destination:Uint8Array,renderMode:number
  ):void=>{
    const pixels=(width>>>0)*(height>>>0);
    if(destination.length<pixels){
      throw new RangeError('Native surface clear destination is truncated');
    }
    destination.fill(renderMode===7?0:0x10,0,pixels);
  }
);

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
    address:'0x0047DD8F',name:'FUN_0047dd8f',
    evidence:
      'docs/native-main/pseudocode/0047dd8f.c; indexed surface bytes and ' +
      'flush are supplied by the host'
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

export interface NativeDitherSurfaceLineState extends NativeDitherDrawState {
  originX:number[];
  originY:number[];
  clipRects:NativeRect[];
  drawParametersA:number[];
  drawParametersB:number[];
}

export interface NativeDitherSurfaceLineHost extends NativeDitherLineHost {
  flush(
    surface:number,x:number,y:number,width:number,height:number
  ):void;
  readByte(address:number):number;
  writeByte(address:number,value:number):void;
}

/**
 * Original 0x47D4BE clipped dither line dispatcher.
 *
 * The draw state, surface origin and clip rectangle are applied before the
 * horizontal, vertical or diagonal native line routine. All three paths finish
 * through 0x47C883 with the clipped inclusive dimensions.
 */
export const nativeDrawDitherSurfaceLine=defineNativeFunction(
  {
    address:'0x0047D4BE',
    name:'FUN_0047d4be',
    evidence:'docs/native-main/pseudocode/0047d4be.c'
  },
  (
    state:NativeDitherSurfaceLineState,
    graphics:NativeGraphicsSurfaceState,drawing:NativeSurfaceDrawState,
    bounds:NativeSurfacePixelBounds,
    x1:number,y1:number,x2:number,y2:number,mask:number,
    host:NativeDitherSurfaceLineHost
  ):void=>{
    const index=state.currentSurface;
    let left=x1+(state.originX[index]??0);
    let right=(state.originX[index]??0)+x2;
    let top=y1+(state.originY[index]??0);
    let bottom=(state.originY[index]??0)+y2;
    state.dither=nativeSelectDitherMask(state,mask);
    const clip=state.clipRects[index];
    if(!clip)throw new RangeError(`Native surface ${index} clip is missing`);
    if(x1===x2){
      if(left<clip.x||clip.right<left)return;
      if(bottom<top)[top,bottom]=[bottom,top];
      if(top<clip.y)top=clip.y;
      if(clip.bottom<bottom)bottom=clip.bottom;
      const height=bottom-top+1;
      nativeDrawVerticalDitherLine(
        state,{x:left,y:top,right:left,bottom},host
      );
      nativeAccumulateSurfaceRect(drawing,left,top,1,height,host);
      return;
    }
    if(y1===y2){
      if(top<clip.y||clip.bottom<top)return;
      if(right<left)[left,right]=[right,left];
      if(left<clip.x)left=clip.x;
      if(clip.right<right)right=clip.right;
      const width=right-left+1;
      nativeDrawDitherLine(
        state,{x:left,y:top,right,bottom:top},host
      );
      nativeAccumulateSurfaceRect(drawing,left,top,width,1,host);
      return;
    }
    const first={x:Math.min(left,right),y:Math.min(top,bottom)};
    const second={x:Math.max(left,right),y:Math.max(top,bottom)};
    const target=nativeIntersectWindowRectangle(
      {x:first.x,y:first.y,right:second.x,bottom:second.y},clip
    );
    if(!target)return;
    nativeDrawSurfaceLine(
      graphics,drawing,bounds,Int32Array.of(
        left,top,right,bottom
      ),state.dither,host as NativeSurfacePixelHost
    );
    nativeAccumulateSurfaceRect(
      drawing,target.x,target.y,
      target.right-target.x+1,target.bottom-target.y+1,host
    );
  }
);

export interface NativeBattlefieldFrameHost extends NativeDitherSurfaceLineHost {
  beginLayer():void;
  endLayer():void;
  resource(offset:number):Uint8Array;
  palette:ArrayLike<number>;
  lookup:ArrayLike<number>;
}

/**
 * Original 0x453C17 battlefield cell-frame capture, darkening and border.
 *
 * The source rectangle begins at view +0x3C/+0x40 and is sized in 48-pixel
 * cells. After the darkened copy is blitted back, three right/bottom edge
 * passes use colors 0x1D..0x1F and the first two passes add top/left edges in
 * color 0x18.
 */
export const nativePaintBattlefieldFrame=defineNativeFunction(
  {
    address:'0x00453C17',
    name:'FUN_00453c17',
    evidence:'docs/native-main/pseudocode/00453c17.c'
  },
  (
    view:{bytes:Uint8Array},
    column:number,row:number,columns:number,rows:number,
    state:NativeDitherSurfaceLineState,
    drawing:NativeSurfaceDrawState,
    graphics:NativeGraphicsSurfaceState,
    bounds:NativeSurfacePixelBounds,
    frame:NativeFrameNestingState,
    host:NativeBattlefieldFrameHost
  ):void=>{
    if(view.bytes.length<0x48){
      throw new RangeError('Native battlefield frame view is truncated');
    }
    view.bytes[0x44]=column&0xff;
    view.bytes[0x45]=row&0xff;
    view.bytes[0x46]=columns&0xff;
    view.bytes[0x47]=rows&0xff;
    const width=(columns&0xff)*0x30;
    const height=(rows&0xff)*0x30;
    const sourceX=(column&0xff)*0x30+(nativeDialogDword3c(view)|0);
    const sourceY=(row&0xff)*0x30+(nativeDialogDword40(view)|0);
    nativeBeginPresentationFrame(frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
    nativeSetSurfaceDrawParameters(drawing,4,0x1f,0);
    const source=host.resource(0x6900);
    nativeReadSurface(
      state,sourceX,sourceY,width,height,source,host
    );
    const darkened=host.resource(0x6900);
    for(let index=0;index<width*height;index++){
      darkened[index]=nativeDarkenedColorPixel(
        darkened[index]??0,4,host.palette,host.lookup
      );
    }
    const blitSource=host.resource(0x6900);
    nativeBlitSurface(
      state,sourceX,sourceY,width,height,blitSource,host
    );
    const syncDrawState=():void=>{
      const index=drawing.currentSurface;
      state.drawModes[index]=drawing.drawModes[index]!;
      state.drawValues[index]=drawing.drawValues[index]!;
      state.drawParametersA[index]=drawing.drawParametersA[index]!;
      state.drawParametersB[index]=drawing.drawParametersB[index]!;
    };
    for(let edge=0;edge<3;edge++){
      nativeSetSurfaceDrawParameters(drawing,4,0x1d+edge,0);
      syncDrawState();
      nativeDrawDitherSurfaceLine(
        state,graphics,drawing,bounds,
        sourceX,sourceY+height+edge-3,
        sourceX+width-1,sourceY+height+edge-3,0xffff,host
      );
      nativeDrawDitherSurfaceLine(
        state,graphics,drawing,bounds,
        sourceX+width+edge-3,sourceY,
        sourceX+width+edge-3,sourceY+height-1,0xffff,host
      );
      if(edge===0){
        nativeSetSurfaceDrawParameters(drawing,4,0x18,0);
        syncDrawState();
        nativeDrawDitherSurfaceLine(
          state,graphics,drawing,bounds,
          sourceX,sourceY+edge,
          sourceX+width-1,sourceY+edge,0xffff,host
        );
        nativeDrawDitherSurfaceLine(
          state,graphics,drawing,bounds,
          sourceX+edge,sourceY,
          sourceX+edge,sourceY+height-1,0xffff,host
        );
      }
    }
    nativeEndPresentationFrame(frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
  }
);

export interface NativeWindowPanelHost extends NativeDitherSurfaceLineHost {
  lockSurface(index:number):number;
  beginLayer():void;
  endLayer():void;
  resource(offset:number):Uint8Array;
}

/**
 * Original 0x473202 native window-panel tile and border painter.
 *
 * A 48-pixel tile grid is blitted onto the selected surface before three
 * bottom/right color passes and the top/left closing edge. Surface zero is
 * restored before the presentation frame closes.
 */
export const nativeDrawWindowPanel=defineNativeFunction(
  {
    address:'0x00473202',
    name:'FUN_00473202',
    evidence:'docs/native-main/pseudocode/00473202.c'
  },
  (
    x:number,y:number,width:number,height:number,
    selected:number,surfaceIndex:number,
    state:NativeDitherSurfaceLineState,
    drawing:NativeSurfaceDrawState,
    graphics:NativeGraphicsSurfaceState,
    bounds:NativeSurfacePixelBounds,
    frame:NativeFrameNestingState,
    host:NativeWindowPanelHost
  ):void=>{
    const variant=selected!==0?1:0;
    const edgeColor=(((variant!==0?0x95:0)&0xff)+0x83)&0xff;
    nativeBeginPresentationFrame(frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
    nativeSelectGraphicsSurface(
      graphics,surfaceIndex,{lockSurface:host.lockSurface}
    );
    drawing.currentSurface=graphics.current;
    state.currentSurface=graphics.current;
    nativeSetSurfaceDrawMode(drawing,7);
    state.drawModes[drawing.currentSurface]=
      drawing.drawModes[drawing.currentSurface]!;
    nativeSetSurfaceDrawParameters(drawing,4,0x1f,0);
    const tile=host.resource(variant!==0?0x1abc0:0x18dc0);
    for(let top=y;top<y+height;top+=0x30){
      for(let left=x;left<x+width;left+=0x30){
        nativeBlitSurface(
          state,left,top,0x30,0x30,tile,host
        );
      }
    }
    const syncDrawState=():void=>{
      const index=drawing.currentSurface;
      state.drawModes[index]=drawing.drawModes[index]!;
      state.drawValues[index]=drawing.drawValues[index]!;
      state.drawParametersA[index]=drawing.drawParametersA[index]!;
      state.drawParametersB[index]=drawing.drawParametersB[index]!;
    };
    for(let edge=0;edge<3;edge++){
      nativeSetSurfaceDrawParameters(
        drawing,4,(edgeColor+edge*2)&0xff,0
      );
      syncDrawState();
      if(variant===0){
        nativeDrawDitherSurfaceLine(
          state,graphics,drawing,bounds,
          x+edge,y+edge+height,x+width,y+edge+height,
          0xffff,host
        );
        nativeDrawDitherSurfaceLine(
          state,graphics,drawing,bounds,
          x+width+edge,y+edge,x+width+edge,y+height+2,
          0xffff,host
        );
      }else{
        nativeDrawDitherSurfaceLine(
          state,graphics,drawing,bounds,
          x,y+height+edge,x+width,y+height+edge,
          0xffff,host
        );
        nativeDrawDitherSurfaceLine(
          state,graphics,drawing,bounds,
          x+width+edge,y,x+width+edge,y+height+2,
          0xffff,host
        );
      }
    }
    nativeSetSurfaceDrawParameters(
      drawing,4,((variant!==0?0x93:0)+0x80)&0xff,0
    );
    syncDrawState();
    nativeDrawDitherSurfaceLine(
      state,graphics,drawing,bounds,
      x,y-1,x+width,y-1,0xffff,host
    );
    nativeDrawDitherSurfaceLine(
      state,graphics,drawing,bounds,
      x-1,y-1,x-1,y+height,
      0xffff,host
    );
    nativeSelectGraphicsSurface(
      graphics,0,{lockSurface:host.lockSurface}
    );
    nativeEndPresentationFrame(frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
  }
);

export interface NativePanelSnapshotState {
  x:number[];
  y:number[];
  width:number[];
  height:number[];
  area:number[];
  count:number;
}

export interface NativePanelSnapshotHost {
  surfaceRead():{
    state:NativeSurfaceReadState;
    drawing:NativeSurfaceDrawState;
    host:NativeSurfaceReadHost;
  };
  captureBuffer(offset:number,size:number):Uint8Array;
}

/**
 * Original 0x47349C panel snapshot append. Coordinates move one pixel up and
 * left, dimensions grow by four, the area sum covers prior entries, and the
 * count saturates at six only after the current entry is written.
 */
export const nativeCapturePanelSnapshot=defineNativeFunction(
  {
    address:'0x0047349C',name:'FUN_0047349c',
    evidence:'docs/native-main/pseudocode/0047349c.c'
  },
  (
    state:NativePanelSnapshotState,x:number,y:number,
    width:number,height:number,host:NativePanelSnapshotHost
  ):void=>{
    const left=nativeUnsignedFloorSubtract(x,1);
    const top=nativeUnsignedFloorSubtract(y,1);
    const snapshotWidth=(width+4)>>>0;
    const snapshotHeight=height+4|0;
    const index=state.count;
    if(index<0||index>=state.x.length)throw new RangeError(
      'Native panel snapshot table is full'
    );
    state.x[index]=left;
    state.y[index]=top;
    state.width[index]=snapshotWidth;
    state.height[index]=snapshotHeight;
    const area=Math.imul(snapshotWidth,snapshotHeight)>>>0;
    state.area[index]=area;
    let used=0;
    for(let current=0;current<state.count;current++){
      used=(used+(state.area[current]??0))>>>0;
    }
    if(state.count<6)state.count++;
    const destination=host.captureBuffer(used,snapshotWidth*snapshotHeight);
    const read=host.surfaceRead();
    nativeReadSurfaceMode7(
      read.state,read.drawing,left,top,
      snapshotWidth,snapshotHeight,destination,read.host
    );
  }
);

export interface NativePanelSnapshotDrawHost
  extends NativePanelSnapshotHost,NativeWindowPanelHost {
  snapshotState:NativeDitherSurfaceLineState;
  drawing:NativeSurfaceDrawState;
  graphics:NativeGraphicsSurfaceState;
  bounds:NativeSurfacePixelBounds;
  frame:NativeFrameNestingState;
}

/** Original 0x4735BB snapshot followed by the selected zero panel paint. */
export const nativeCaptureAndDrawPanel=defineNativeFunction(
  {
    address:'0x004735BB',name:'FUN_004735bb',
    evidence:'docs/native-main/pseudocode/004735bb.c'
  },
  (
    state:NativePanelSnapshotState,x:number,y:number,
    width:number,height:number,selected:number,
    host:NativePanelSnapshotDrawHost
  ):void=>{
    nativeCapturePanelSnapshot(state,x,y,width,height,host);
    nativeDrawWindowPanel(
      x,y,width,height,selected,0,host.snapshotState,
      host.drawing,host.graphics,host.bounds,host.frame,host
    );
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
    address:'0x0047E382',name:'FUN_0047e382',
    evidence:
      'docs/native-main/pseudocode/0047e382.c; indexed surface bytes and ' +
      'flush are supplied by the host'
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
