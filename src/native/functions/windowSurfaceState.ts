import {defineNativeFunction} from '../registry';
import {
  nativeAccumulateSurfaceRect,nativeDrawSurfaceRectangle,
  nativeSetSurfaceDrawParameters,type NativeSurfaceDrawState,
  type NativeSurfaceFlushHost,type NativeSurfaceRectangleHost,
  type NativeSurfaceRectangleState
} from './windowDrawingState';
import {
  nativeBeginPresentationFrame,nativeEndPresentationFrame,
  type NativeFrameNestingDependencies,type NativeFrameNestingState
} from './frameResource';
import {
  nativeScrollThumbOffset,type NativeIndexedRecord
} from './miscNativeFunctions';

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

export interface NativeSurfaceOutline {
  x:number;
  y:number;
  width:number;
}

export interface NativeSurfaceOutlineHost
  extends NativeSurfaceSelectHost,NativeFrameNestingDependencies,
    NativeSurfaceRectangleHost {}

/**
 * Original 0x473BEF outline draw. Surface zero is selected, a presentation
 * layer is entered, draw value 4 with parameters 0x15/0 is installed, and the
 * exact x+0x10/y+0x10 right/bottom rectangle is drawn with operation zero.
 */
export const nativeDrawSurfaceOutline=defineNativeFunction(
  {
    address:'0x00473BEF',
    name:'FUN_00473bef',
    evidence:'docs/native-main/pseudocode/00473bef.c'
  },
  (
    outline:NativeSurfaceOutline,surface:NativeGraphicsSurfaceState,
    drawing:NativeSurfaceDrawState,rectangle:NativeSurfaceRectangleState,
    frame:NativeFrameNestingState,host:NativeSurfaceOutlineHost
  ):void=>{
    nativeSelectGraphicsSurface(surface,0,host);
    drawing.currentSurface=surface.current;
    rectangle.currentSurface=surface.current;
    nativeBeginPresentationFrame(frame,host);
    nativeSetSurfaceDrawParameters(drawing,4,0x15,0);
    nativeDrawSurfaceRectangle(
      rectangle,outline.x,outline.y+0x10,outline.x+0x10,
      outline.y+outline.width-0x10,0,host
    );
    nativeEndPresentationFrame(frame,host);
  }
);

function readSurfaceRecordI32(record:NativeIndexedRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native surface record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getInt32(offset,true);
}

/**
 * Original 0x473AE5 scrollbar surface border. Mode zero applies the native
 * 0x474290 thumb offset; modes 3/4 use `+8 - 0x10`; all other modes use +4.
 * Three rectangles are drawn with values 0x12/0x1F/0x18 in native order.
 */
export const nativeDrawScrollbarSurface=defineNativeFunction(
  {
    address:'0x00473AE5',
    name:'FUN_00473ae5',
    evidence:'docs/native-main/pseudocode/00473ae5.c'
  },
  (
    record:NativeIndexedRecord,mode:number,
    surface:NativeGraphicsSurfaceState,drawing:NativeSurfaceDrawState,
    rectangle:NativeSurfaceRectangleState,frame:NativeFrameNestingState,
    host:NativeSurfaceOutlineHost
  ):void=>{
    let y=readSurfaceRecordI32(record,4);
    if(mode===0){
      y+=nativeScrollThumbOffset(record);
    }else if(mode===3||mode===4){
      y+=readSurfaceRecordI32(record,8)-0x10;
    }
    const x=readSurfaceRecordI32(record,0);
    nativeSelectGraphicsSurface(surface,0,host);
    drawing.currentSurface=surface.current;
    rectangle.currentSurface=surface.current;
    nativeBeginPresentationFrame(frame,host);
    nativeSetSurfaceDrawParameters(drawing,4,0x12,0);
    nativeDrawSurfaceRectangle(
      rectangle,x,y,x+0x10,y+0x10,0,host
    );
    nativeSetSurfaceDrawParameters(drawing,4,0x1f,0);
    nativeDrawSurfaceRectangle(
      rectangle,x+2,y+2,x+0x10,y+0x10,0,host
    );
    nativeSetSurfaceDrawParameters(drawing,4,0x18,0);
    nativeDrawSurfaceRectangle(
      rectangle,x+2,y+2,x+0x0e,y+0x0e,0,host
    );
    nativeEndPresentationFrame(frame,host);
  }
);

/** Original 0x4736EC scrollbar group in native 1/3/outline/0 order. */
export const nativeDrawScrollbarGroup=defineNativeFunction(
  {
    address:'0x004736EC',
    name:'FUN_004736ec',
    evidence:'docs/native-main/pseudocode/004736ec.c'
  },
  (
    record:NativeIndexedRecord,
    surface:NativeGraphicsSurfaceState,drawing:NativeSurfaceDrawState,
    rectangle:NativeSurfaceRectangleState,frame:NativeFrameNestingState,
    host:NativeSurfaceOutlineHost
  ):void=>{
    nativeDrawScrollbarSurface(
      record,1,surface,drawing,rectangle,frame,host
    );
    nativeDrawScrollbarSurface(
      record,3,surface,drawing,rectangle,frame,host
    );
    nativeDrawSurfaceOutline(
      {
        x:readSurfaceRecordI32(record,0),
        y:readSurfaceRecordI32(record,4),
        width:readSurfaceRecordI32(record,8)
      },
      surface,drawing,rectangle,frame,host
    );
    nativeDrawScrollbarSurface(
      record,0,surface,drawing,rectangle,frame,host
    );
  }
);

/**
 * Original 0x473A5B scrollbar drag redraw. The old thumb rectangle is drawn
 * with value 0x15, then +0x14 is updated and the mode-0 scrollbar group is
 * redrawn.
 */
export const nativeDrawScrollbarTrack=defineNativeFunction(
  {
    address:'0x00473A5B',
    name:'FUN_00473a5b',
    evidence:'docs/native-main/pseudocode/00473a5b.c'
  },
  (
    record:NativeIndexedRecord,position:number,
    surface:NativeGraphicsSurfaceState,drawing:NativeSurfaceDrawState,
    rectangle:NativeSurfaceRectangleState,frame:NativeFrameNestingState,
    host:NativeSurfaceOutlineHost
  ):void=>{
    if(readSurfaceRecordI32(record,0x14)===position)return;
    nativeSelectGraphicsSurface(surface,0,host);
    drawing.currentSurface=surface.current;
    rectangle.currentSurface=surface.current;
    nativeBeginPresentationFrame(frame,host);
    nativeSetSurfaceDrawParameters(drawing,4,0x15,0);
    const x=readSurfaceRecordI32(record,0);
    const y=readSurfaceRecordI32(record,4);
    const thumb=nativeScrollThumbOffset(record);
    nativeDrawSurfaceRectangle(
      rectangle,x,y+thumb,x+0x10,y+0x10+thumb,0,host
    );
    nativeEndPresentationFrame(frame,host);
    new DataView(
      record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
    ).setInt32(0x14,position,true);
    nativeDrawScrollbarSurface(
      record,0,surface,drawing,rectangle,frame,host
    );
  }
);

/** Original 0x473A30 scroll-position change gate. */
export const nativeSetScrollbarPosition=defineNativeFunction(
  {
    address:'0x00473A30',
    name:'FUN_00473a30',
    evidence:'docs/native-main/pseudocode/00473a30.c'
  },
  (
    record:NativeIndexedRecord,position:number,
    surface:NativeGraphicsSurfaceState,drawing:NativeSurfaceDrawState,
    rectangle:NativeSurfaceRectangleState,frame:NativeFrameNestingState,
    host:NativeSurfaceOutlineHost
  ):void=>{
    if(readSurfaceRecordI32(record,0x10)===position)return;
    nativeDrawScrollbarTrack(
      record,0,surface,drawing,rectangle,frame,host
    );
    new DataView(
      record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
    ).setInt32(0x10,position,true);
  }
);

export interface NativeSurfacePixelBounds {
  left:number[];
  top:number[];
  right:number[];
  bottom:number[];
}

export interface NativeSurfacePixelHost {
  readByte(address:number):number;
  writeByte(address:number,value:number):void;
}

function pixelInBounds(
  bounds:NativeSurfacePixelBounds,index:number,x:number,y:number
):boolean{
  return x>=bounds.left[index]!&&x<=bounds.right[index]!
    &&y>=bounds.top[index]!&&y<=bounds.bottom[index]!;
}

/**
 * Original 0x47DB25 bounded indexed-pixel write. The current draw value
 * selects XOR/mask/OR/conditional/overwrite; mode 7 changes the post-XOR
 * color encoding exactly as in the native branch.
 */
export const nativeWriteSurfacePixel=defineNativeFunction(
  {
    address:'0x0047DB25',
    name:'FUN_0047db25',
    evidence:'docs/native-main/pseudocode/0047db25.c'
  },
  (
    surface:NativeGraphicsSurfaceState,drawing:NativeSurfaceDrawState,
    bounds:NativeSurfacePixelBounds,x:number,y:number,value:number,
    host:NativeSurfacePixelHost
  ):void=>{
    const index=surface.current;
    if(!pixelInBounds(bounds,index,x,y))return;
    const address=nativeSurfaceRasterAddress(surface,x,y);
    const operation=drawing.drawValues[index]!;
    const mode=drawing.drawModes[index]!&0xff;
    let byte=value&0xff;
    if(operation===1){
      const current=(host.readByte(address)^byte)&0xff;
      host.writeByte(address,current);
      if(mode===7)return;
      byte=(current&0x0f)|0x10;
    }else if(operation===2){
      host.writeByte(address,host.readByte(address)&byte);
      return;
    }else if(operation===3){
      host.writeByte(address,host.readByte(address)|byte);
      return;
    }else if(operation===4){
      if(byte===0)return;
    }else if(operation===5){
      byte=drawing.drawParametersB[index]!&0xff;
    }else if(operation!==0){
      return;
    }
    host.writeByte(address,byte);
  }
);

export interface NativeSurfacePixelPlotHost
  extends NativeSurfacePixelHost,NativeSurfaceFlushHost {}

/**
 * Original 0x47D3EB origin-adjusted pixel plot. The native draw color at
 * +0x9C70 is used, then the single-pixel dirty rectangle is committed through
 * 0x47C883 even when the selected blend operation performs no write.
 */
export const nativePlotSurfacePixel=defineNativeFunction(
  {
    address:'0x0047D3EB',
    name:'FUN_0047d3eb',
    evidence:'docs/native-main/pseudocode/0047d3eb.c'
  },
  (
    surface:NativeGraphicsSurfaceState,drawing:NativeSurfaceDrawState,
    rectangle:NativeSurfaceRectangleState,bounds:NativeSurfacePixelBounds,
    x:number,y:number,host:NativeSurfacePixelPlotHost
  ):void=>{
    const index=surface.current;
    drawing.currentSurface=surface.current;
    const pixelX=x+rectangle.originX[index]!;
    const pixelY=y+rectangle.originY[index]!;
    if(!pixelInBounds(bounds,index,pixelX,pixelY))return;
    nativeWriteSurfacePixel(
      surface,drawing,bounds,pixelX,pixelY,
      drawing.drawParametersA[index]!,host
    );
    nativeAccumulateSurfaceRect(
      drawing,pixelX,pixelY,1,1,host
    );
  }
);

/**
 * Original 0x47DA09 four-dword Bresenham line. The input dword order is
 * x1/y1/x2/y2 and is normalized in place before the first pixel is written.
 */
export const nativeDrawSurfaceLine=defineNativeFunction(
  {
    address:'0x0047DA09',
    name:'FUN_0047da09',
    evidence:'docs/native-main/pseudocode/0047da09.c'
  },
  (
    surface:NativeGraphicsSurfaceState,drawing:NativeSurfaceDrawState,
    bounds:NativeSurfacePixelBounds,line:Int32Array,
    colors:ArrayLike<number>,host:NativeSurfacePixelHost
  ):void=>{
    if(line.length<4)throw new RangeError('Native line rectangle is truncated');
    drawing.currentSurface=surface.current;
    let x1=line[0]!,y1=line[1]!,x2=line[2]!,y2=line[3]!;
    const deltaX=Math.abs(x2-x1);
    const deltaY=Math.abs(y2-y1);
    let direction:number;
    if(deltaY<deltaX){
      direction=y2<=y1?-1:1;
      if(x2<x1){
        line[0]=x2;line[2]=x1;
        line[1]=y2;line[3]=y1;
        x1=line[0]!;y1=line[1]!;x2=line[2]!;y2=line[3]!;
        direction=-direction;
      }
      nativeWriteSurfacePixel(
        surface,drawing,bounds,x1,y1,colors[0]??0,host
      );
      let colorIndex=1;
      let error=deltaX>>1;
      while(true){
        x1++;
        if(x2<x1)break;
        error-=deltaY;
        if(error<0){
          error+=deltaX;
          y1+=direction;
        }
        nativeWriteSurfacePixel(
          surface,drawing,bounds,x1,y1,colors[colorIndex&0x0f]??0,host
        );
        colorIndex++;
      }
      return;
    }
    direction=x2<=x1?-1:1;
    if(y2<y1){
      line[1]=y2;line[3]=y1;
      line[0]=x2;line[2]=x1;
      x1=line[0]!;y1=line[1]!;x2=line[2]!;y2=line[3]!;
      direction=-direction;
    }
    nativeWriteSurfacePixel(
      surface,drawing,bounds,x1,y1,colors[0]??0,host
    );
    let colorIndex=1;
    let error=deltaY>>1;
    while(true){
      y1++;
      if(y2<y1)break;
      error-=deltaX;
      if(error<0){
        error+=deltaY;
        x1+=direction;
      }
      nativeWriteSurfacePixel(
        surface,drawing,bounds,x1,y1,colors[colorIndex&0x0f]??0,host
      );
      colorIndex++;
    }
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

export interface NativeIndexedRowExpansionState {
  drawMode:number;
  shift:number;
  source:Uint8Array;
  sourceBase:number;
}

/**
 * Original 0x47E9F1 indexed row expansion. Each pixel converts one dword-like
 * source slot into output bytes at offsets -2/+0/-1 after the optional mode
 * offset of +0x10.
 */
export const nativeExpandIndexedRow=defineNativeFunction(
  {
    address:'0x0047E9F1',
    name:'FUN_0047e9f1',
    evidence:'docs/native-main/pseudocode/0047e9f1.c'
  },
  (
    state:NativeIndexedRowExpansionState,start:number,count:number,
    output:Uint8Array
  ):Uint8Array=>{
    let sourceStart=start|0;
    if(state.drawMode!==7)sourceStart+=0x10;
    const length=count|0;
    if(length<=0)return output;
    if(output.length<length*3){
      throw new RangeError('Native indexed row output is truncated');
    }
    let sourceIndex=state.sourceBase+sourceStart*4;
    let destination=0;
    const shift=state.shift&0x1f;
    for(let index=0;index<length;index++){
      if(sourceIndex+1>=state.source.length||sourceIndex-2<0){
        throw new RangeError('Native indexed row source is truncated');
      }
      output[destination++]=(state.source[sourceIndex-2]!>>>shift)&0xff;
      output[destination++]=(state.source[sourceIndex]!>>>shift)&0xff;
      output[destination++]=(state.source[sourceIndex-1]!>>>shift)&0xff;
      sourceIndex+=4;
    }
    return output;
  }
);
