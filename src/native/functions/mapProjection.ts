import {defineNativeFunction} from '../registry';
import {
  nativeResourceViewPointer,type NativeResourceView,
  type NativeResourceViewDependencies
} from './frameResource';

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
    const plane=host.dimension(6)&0xffff;
    if(z>=plane)return 0xf000;
    const row=host.dimension(4)&0xffff;
    if(y>=row)return 0xf000;
    const column=host.dimension(2)&0xffff;
    if(x>=column)return 0xf000;
    const width=host.dimension(2)&0xffff;
    const rowCount=host.dimension(4)&0xffff;
    const depth=host.dimension(2)&0xffff;
    const offset=(
      (z&0xffff)*width*rowCount
      +(y&0xffff)*depth
      +(x&0xffff)
    )*2+0x10;
    const pointer=nativeResourceViewPointer(
      view,offset>>>0,0,4,host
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
