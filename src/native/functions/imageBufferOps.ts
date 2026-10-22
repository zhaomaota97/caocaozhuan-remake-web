import {defineNativeFunction} from '../registry';
import {
  nativeCopyBytes,nativeResourceViewPointer,
  type NativeResourceView,NativeResourceViewDependencies
} from './frameResource';
import {nativeFillMemory} from './recordLeaves';

export interface NativeImageBufferHost
  extends NativeResourceViewDependencies {
  memoryAt(pointer:number,size:number):Uint8Array;
}

function imageBuffer(
  view:NativeResourceView,offset:number,size:number,
  host:NativeImageBufferHost
):Uint8Array{
  const pointer=nativeResourceViewPointer(view,offset,0,4,host);
  return host.memoryAt(pointer,size);
}

/** Original 0x4265AE clear the fixed 0x960-byte image work area. */
export const nativeFillImageWorkArea4265ae=defineNativeFunction(
  {
    address:'0x004265AE',name:'FUN_004265ae',
    evidence:'docs/native-main/pseudocode/004265ae.c'
  },
  (
    view:NativeResourceView,value:number,host:NativeImageBufferHost
  ):void=>{
    nativeFillMemory(imageBuffer(view,200000,0x960,host),0x960,value);
  }
);

/** Original 0x4265E0 fill a 0x50-stride rectangle in the image view. */
export const nativeFillImageRectangle4265e0=defineNativeFunction(
  {
    address:'0x004265E0',name:'FUN_004265e0',
    evidence:'docs/native-main/pseudocode/004265e0.c'
  },
  (
    view:NativeResourceView,x:number,y:number,width:number,height:number,
    value:number,host:NativeImageBufferHost
  ):void=>{
    const offset=Math.imul(y,0x50)+200000+x;
    const rows=Math.max(0,height|0);
    const required=rows===0?0:(rows-1)*0x50+Math.max(0,width|0);
    const destination=imageBuffer(view,offset,required,host);
    for(let row=0;row<(height|0);row++){
      for(let column=0;column<(width|0);column++){
        const index=row*0x50+column;
        if(index<destination.length)destination[index]=value&0xff;
      }
    }
  }
);

/** Original 0x426728 copy 0x960 bytes into the fixed image work area. */
export const nativeCopyImageWorkArea426728=defineNativeFunction(
  {
    address:'0x00426728',name:'FUN_00426728',
    evidence:'docs/native-main/pseudocode/00426728.c'
  },
  (
    view:NativeResourceView,source:Uint8Array,
    host:NativeImageBufferHost
  ):void=>{
    nativeCopyBytes(source,imageBuffer(view,200000,0x960,host),0x960);
  }
);
