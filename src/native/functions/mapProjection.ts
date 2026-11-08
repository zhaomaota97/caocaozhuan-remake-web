import {defineNativeFunction} from '../registry';
import {
  nativeResourceViewPointer,type NativeResourceView,
  type NativeResourceViewDependencies
} from './frameResource';
import {nativeWordDiv8Ceil} from './recordLeaves';

function short(value:number):number{
  return (value<<16)>>16;
}

export interface NativeMapProjectionHost
  extends NativeResourceViewDependencies {
  dimension(kind:number):number;
  mapWord(pointer:number):number;
}

/** Original 0x4270D3 map index to packed word lookup. */
export const nativeMapCellWord4270d3=defineNativeFunction(
  {
    address:'0x004270D3',name:'FUN_004270d3',
    evidence:'docs/native-main/pseudocode/004270d3.c'
  },
  (
    x:number,y:number,z:number,view:NativeResourceView,
    host:NativeMapProjectionHost
  ):number=>{
    const cellX=x&0xffff;
    const cellY=y&0xffff;
    const cellZ=z&0xffff;
    const plane=host.dimension(6)&0xffff;
    if(cellZ>=plane)return 0xf000;
    const row=host.dimension(4)&0xffff;
    if(cellY>=row)return 0xf000;
    const column=host.dimension(2)&0xffff;
    if(cellX>=column)return 0xf000;
    const width=host.dimension(2)&0xffff;
    const rowCount=host.dimension(4)&0xffff;
    const depth=host.dimension(2)&0xffff;
    const offset=(
      cellZ*width*rowCount
      +cellY*depth
      +cellX
    )*2+0x10;
    const pointer=nativeResourceViewPointer(
      view,offset>>>0,0,4
    );
    return host.mapWord(pointer)&0xffff;
  }
);

export interface NativeIsometricPosition {
  x:number;
  y:number;
}

export interface NativeMapProjectionState {
  originX:number;
  originY:number;
}

/** Original 0x4272C5 isometric map-to-screen projection. */
export const nativeProjectMapPosition4272c5=defineNativeFunction(
  {
    address:'0x004272C5',name:'FUN_004272c5',
    evidence:'docs/native-main/pseudocode/004272c5.c'
  },
  (
    first:NativeIsometricPosition,second:NativeIsometricPosition,depth:number,
    state:NativeMapProjectionState,host:NativeMapProjectionHost
  ):void=>{
    const firstX=short(first.x);
    const secondY=short(second.y);
    const originalX=short(first.x);
    const originalY=short(second.y);
    const size=host.dimension(8)&0xffff;
    const originRow=(state.originY*8)|0;
    first.x=short(
      firstX*8+secondY*-8-8+Math.trunc((size<<3)/2)
      +state.originX*-8
    );
    second.y=short(
      (originalX+originalY)*4+depth*-8-(originRow-8)
    );
  }
);

/** Original 0x427B5C precompute the 100 by 100 projection table. */
export const nativeBuildProjectionTable427b5c=defineNativeFunction(
  {
    address:'0x00427B5C',name:'FUN_00427b5c',
    evidence:'docs/native-main/pseudocode/00427b5c.c'
  },
  (table:Int16Array):void=>{
    if(table.length<10000){
      throw new RangeError('Native 0x427B5C projection table is truncated');
    }
    let base=0;
    let step=2;
    let accumulated=0;
    for(let row=0;row<100;row++){
      let value=base;
      for(let column=0;column<100;column++){
        table[row*100+column]=short(value);
        accumulated=short(accumulated+1);
        value=short(value+accumulated);
      }
      base=short(base+step);
      accumulated=short(step-1);
      step=short(step+1);
    }
  }
);

/** Original 0x427789 OR a mask into a clipped projection rectangle. */
export const nativeOrProjectionMask427789=defineNativeFunction(
  {
    address:'0x00427789',name:'FUN_00427789',
    evidence:'docs/native-main/pseudocode/00427789.c'
  },
  (
    table:Int16Array,x:number,y:number,width:number,height:number,
    mask:number
  ):void=>{
    if(table.length<10000){
      throw new RangeError('Native 0x427789 projection table is truncated');
    }
    const startX=x&0xffff;
    const startY=y&0xffff;
    for(let row=0;row<(height&0xffff);row++){
      const offset=((startY+row)&0xffff)*0x50+startX;
      for(let column=0;column<(width&0xffff);column++){
        table[offset+column]=(table[offset+column]!|mask)&0xffff;
      }
    }
  }
);

/** Original 0x42789D clipped projection-mask calculation. */
export const nativeClipProjectionMask42789d=defineNativeFunction(
  {
    address:'0x0042789D',name:'FUN_0042789d',
    evidence:'docs/native-main/pseudocode/0042789d.c'
  },
  (
    table:Int16Array,screenX:number,screenY:number,
    width:number,height:number
  ):number=>{
    const x=short(screenX);
    const y=short(screenY);
    const w=short(width);
    const h=short(height);
    let clippedY=short(y-0x28);
    let clippedX=0;
    let clippedWidth=0;
    let clippedHeight=0;
    let xStart=0;
    let yStart=0;
    let clippedXEndHigh=0;
    if(x<0){
      const xEnd=short(x+w);
      if(xEnd<1)return (((xEnd>>15)&0xffff)<<16)>>>0;
      clippedX=0;
      clippedWidth=short(w-xEnd);
    }else{
      if(x>0x27f)return (((x>>15)&0xffff)<<16)>>>0;
      clippedX=x;
      const xEnd=short(x+w-0x280);
      clippedXEndHigh=(xEnd>>>16)&0xffff;
      clippedWidth=xEnd;
      if(clippedWidth<0)clippedWidth=0;
    }
    if(clippedY<0){
      const yEnd=short(clippedY+h);
      if(yEnd<1)return (clippedXEndHigh<<16)>>>0;
      clippedY=0;
      clippedHeight=short(h-yEnd);
    }else{
      if(clippedY>399)return (clippedXEndHigh<<16)>>>0;
      clippedHeight=short(clippedY+h-400);
      if(clippedHeight<0)clippedHeight=0;
    }
    yStart=short(clippedY>>3);
    const maskHeight=short(
      nativeWordDiv8Ceil((clippedY+(h-clippedHeight))&0xffff)-yStart
    );
    xStart=short(clippedX>>3);
    const maskWidth=short(
      nativeWordDiv8Ceil((clippedX+(w-clippedWidth))&0xffff)-xStart
    );
    nativeOrProjectionMask427789(
      table,xStart,yStart,maskWidth,maskHeight,2
    );
    return 1;
  }
);
