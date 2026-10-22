import {defineNativeFunction} from '../registry';
import {
  nativeBlendRowsAnd,nativeBlendRowsOr,nativeBlendRowsXor
} from './recordLeaves';
import {
  nativeIntersectWindowRectangle,type NativeRect
} from './windowSurfaceState';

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
