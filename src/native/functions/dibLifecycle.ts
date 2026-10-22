import {defineNativeFunction} from '../registry';
import {
  nativeCreateCompatibleDrawingContext,nativeCreateDibSection,
  nativeInitializeDibFormat,type NativeDibFormatHost,
  type NativeGdiDrawingHost
} from './gdiWrappers';

export interface NativeDibSurface {
  dc?:unknown;
  bitmap?:unknown;
  bits?:unknown;
  previousObject?:unknown;
}

export interface NativeDibLifecycleState {
  flip:number[];
  heights:number[];
  surfaces:NativeDibSurface[];
}

export interface NativeDibLifecycleHost {
  gdi():NativeGdiDrawingHost;
  format():NativeDibFormatHost;
  selectObject(dc:unknown,object:unknown):unknown;
  deleteObject(object:unknown):void;
  deleteDC(dc:unknown):void;
}

/**
 * Original 0x47EE63 indexed DIB surface creation. Negative bitmap height
 * stores flip -1 and positive height; nonnegative height stores flip 1 and a
 * negated height before the width/height fields are overwritten.
 */
export const nativeCreateDibSurface=defineNativeFunction(
  {
    address:'0x0047EE63',name:'FUN_0047ee63',
    evidence:'docs/native-main/pseudocode/0047ee63.c'
  },
  (
    state:NativeDibLifecycleState,index:number,width:number,height:number,
    host:NativeDibLifecycleHost
  ):unknown=>{
    const info={bytes:new Uint8Array(0x2c)};
    nativeInitializeDibFormat(info,host.format());
    const view=new DataView(info.bytes.buffer);
    const sourceHeight=view.getInt32(8,true);
    if(sourceHeight<0){
      state.flip[index]=-1;
      state.heights[index]=width;
    }else{
      state.flip[index]=1;
      state.heights[index]=-width;
    }
    view.setInt32(4,width,true);
    view.setInt32(8,(height+0x10)*sourceHeight,true);
    const dc=nativeCreateCompatibleDrawingContext(host.gdi());
    if(dc===0||dc===undefined)return 0;
    const bits={
      value:undefined as unknown,
      handle:undefined as unknown
    };
    nativeCreateDibSection(dc,info,bits,host.gdi());
    if(bits.handle===0||bits.handle===undefined){
      host.deleteDC(dc);
      return 0;
    }
    const previous=host.selectObject(dc,bits.handle);
    state.surfaces[index]={dc,bitmap:bits.handle,bits:bits.value,
      previousObject:previous};
    return dc;
  }
);

/** Original 0x47EF1F indexed DIB object release. */
export const nativeDestroyDibSurface=defineNativeFunction(
  {
    address:'0x0047EF1F',name:'FUN_0047ef1f',
    evidence:'docs/native-main/pseudocode/0047ef1f.c'
  },
  (
    state:NativeDibLifecycleState,index:number,
    host:Pick<NativeDibLifecycleHost,
      'selectObject'|'deleteObject'|'deleteDC'>
  ):void=>{
    const surface=state.surfaces[index];
    if(!surface?.dc||!surface.previousObject)return;
    host.selectObject(surface.dc,surface.previousObject);
    host.deleteObject(surface.bitmap);
    host.deleteDC(surface.dc);
  }
);
