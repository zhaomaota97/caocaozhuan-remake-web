import {defineNativeFunction} from '../registry';
import {
  nativeCreateCompatibleDrawingContext,nativeCreateDibSection,
  nativeBitBlt,nativeGetBitmapObjectDword,nativeInitializeDibFormat,
  nativeSetDibColorTable,
  type NativeDibFormatHost,
  type NativeGdiDrawingHost
} from './gdiWrappers';
import {nativeBuildDefaultPalette} from './palette';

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

export interface NativeGraphicsBootstrapState {
  currentWindow:unknown;
  dib:NativeDibLifecycleState;
  resourceWidths:number[];
  resourceHeights:number[];
  surfaceBitmapHandles:number[];
  surfaceOffsets:number[];
  surfaceContexts:unknown[];
  bitmapObject:number;
  paletteBytes:Uint8Array;
  font:number;
  uiGlobals:Uint8Array;
  scratchBits:Uint8Array;
  bitmapDC:number;
  dibBitmap:number;
  oldBitmap:number;
  mapMode:number;
  oldFont:number;
  textMetrics:Uint8Array;
  versionInfo:Uint8Array;
  platformFlag:number;
  currentSurface:number;
}

export interface NativeGraphicsBootstrapHost extends NativeDibLifecycleHost {
  selectObject(dc:unknown,object:unknown):unknown;
  call(address:string,...args:unknown[]):number;
  fillVersionInfo(info:Uint8Array):void;
}

/**
 * Original 0x47CB16 graphics-global initialization. Indexed DIB contexts are
 * created and palette-updated first, followed by the 32x16 one-bit scratch
 * bitmap, GB2312 font, text metrics and Windows platform flag.
 */
export const nativeInitializeGraphicsGlobals47cb16=defineNativeFunction(
  {
    address:'0x0047CB16',name:'FUN_0047cb16',
    evidence:'docs/native-main/pseudocode/0047cb16.c'
  },
  (
    state:NativeGraphicsBootstrapState,
    host:NativeGraphicsBootstrapHost
  ):0|-1=>{
    if(
      state.surfaceContexts.length>0
      &&state.surfaceContexts[0]!==0
      &&state.surfaceContexts[0]!==undefined
    )return 0;
    for(let index=0;index<state.surfaceContexts.length;index++){
      state.surfaceOffsets[index]=0;
      const dc=nativeCreateDibSurface(
        state.dib,index,state.resourceWidths[index]??0,
        state.resourceHeights[index]??0,host
      );
      state.surfaceContexts[index]=dc;
      if(dc===0||dc===undefined)return -1;
      host.selectObject(dc,state.surfaceBitmapHandles[index]);
    }
    state.bitmapObject=nativeGetBitmapObjectDword(
      state.surfaceBitmapHandles[0]??0,host.gdi()
    );
    state.paletteBytes.set(nativeBuildDefaultPalette());
    for(const dc of state.surfaceContexts){
      nativeSetDibColorTable(
        dc,0,0x100,state.paletteBytes,host.gdi()
      );
    }
    state.font=host.call(
      'CreateFontA',-0x10,8,0,0,0,0,0,0,0x86,0,0,0,0,0x0048eccc
    );
    if(state.uiGlobals.length<0x30){
      throw new RangeError('Native graphics globals are truncated');
    }
    state.uiGlobals[0x2c]=0xff;
    state.uiGlobals[0x2d]=0xff;
    state.uiGlobals[0x2e]=0xff;
    const header=new DataView(
      state.uiGlobals.buffer,state.uiGlobals.byteOffset,
      state.uiGlobals.byteLength
    );
    header.setUint32(0,0x28,true);
    header.setUint32(4,0x20,true);
    header.setUint32(8,0x10,true);
    header.setUint16(0x0c,1,true);
    header.setUint16(0x0e,1,true);
    for(const offset of [0x10,0x14,0x18,0x1c,0x20,0x24]){
      header.setUint32(offset,0,true);
    }
    state.uiGlobals[0x28]=0;
    state.uiGlobals[0x29]=0;
    state.uiGlobals[0x2a]=0;
    state.scratchBits.fill(0,0,0x40);
    const screenDC=host.call('GetDC',state.currentWindow);
    state.bitmapDC=host.call('CreateCompatibleDC',screenDC);
    state.dibBitmap=host.call(
      'CreateDIBitmap',screenDC,state.uiGlobals.subarray(0,0x2c),
      4,state.scratchBits,state.uiGlobals.subarray(0,0x2c),0
    );
    state.oldBitmap=host.call(
      'SelectObject',state.bitmapDC,state.dibBitmap
    );
    state.mapMode=host.call('SetMapMode',state.bitmapDC,1);
    state.oldFont=host.call('SelectObject',state.bitmapDC,state.font);
    host.call('GetTextMetricsA',state.bitmapDC,state.textMetrics);
    host.call('ReleaseDC',state.currentWindow,screenDC);
    const version=new DataView(
      state.versionInfo.buffer,state.versionInfo.byteOffset,
      state.versionInfo.byteLength
    );
    version.setUint32(0,0x94,true);
    host.fillVersionInfo(state.versionInfo);
    state.platformFlag=version.getUint32(0x10,true)===1?1:0;
    state.currentSurface=0;
    return 0;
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
