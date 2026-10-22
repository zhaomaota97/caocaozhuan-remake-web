import {defineNativeFunction} from '../registry';
import {
  nativeCreateCompatibleDrawingContext,nativeCreateDibSection,
  nativeBitBlt,nativeInitializeDibFormat,nativeSetDibColorTable,
  type NativeDibFormatHost,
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

export interface NativeIndexedSurfaceBlitState {
  enabled:boolean;
  paletteInitialized:boolean;
  palette:unknown;
  windows:unknown[];
  contexts:unknown[];
  widths:number[];
  heights:number[];
  paletteEntries:Uint8Array;
}

export interface NativeIndexedSurfaceBlitHost {
  gdi():NativeGdiDrawingHost;
  getPaletteEntries(
    palette:unknown,start:number,count:number,
    output:Uint8Array
  ):void;
  getDC(window:unknown):unknown;
  releaseDC(window:unknown,dc:unknown):void;
  selectPalette(dc:unknown,palette:unknown,background:number):void;
  realizePalette(dc:unknown):void;
}

/**
 * Original 0x47C966 indexed-window blit. The palette byte order is corrected
 * once, dimensions are clamped to the indexed surface, then the window DC is
 * selected into the palette and copied with an opaque SRCCOPY blit.
 */
export const nativeBlitIndexedSurfaceToWindow=defineNativeFunction(
  {
    address:'0x0047C966',name:'FUN_0047c966',
    evidence:'docs/native-main/pseudocode/0047c966.c'
  },
  (
    state:NativeIndexedSurfaceBlitState,index:number,x:number,y:number,
    width:number,height:number,host:NativeIndexedSurfaceBlitHost
  ):void=>{
    const source=state.contexts[index];
    if(!state.enabled||width===0||height===0||!source)return;
    if(!state.paletteInitialized){
      if(state.paletteEntries.length<0x400){
        throw new RangeError('Native palette entry buffer is truncated');
      }
      const sourceEntries=new Uint8Array(0x400);
      host.getPaletteEntries(
        state.palette,0,0x100,sourceEntries
      );
      for(let entry=0;entry<0x100;entry++){
        state.paletteEntries[entry*4]=sourceEntries[entry*4+2]!;
        state.paletteEntries[entry*4+1]=sourceEntries[entry*4+1]!;
        state.paletteEntries[entry*4+2]=sourceEntries[entry*4]!;
        state.paletteEntries[entry*4+3]=0;
      }
      nativeSetDibColorTable(
        source,0,0x100,state.paletteEntries,host.gdi()
      );
    }
    if((state.widths[index]??0)<width)width=state.widths[index]!;
    if((state.heights[index]??0)<height)height=state.heights[index]!;
    const window=state.windows[index];
    const dc=host.getDC(window);
    host.selectPalette(dc,state.palette,0);
    host.realizePalette(dc);
    nativeBitBlt(
      dc,x,y,width,height,source,x,y,host.gdi()
    );
    host.releaseDC(window,dc);
  }
);
