import {defineNativeFunction} from '../registry';
import {
  nativeRegisterProcessCallback,type NativeCallbackHost
} from './processCallbacks';
import {
  nativeDrawTextWithShadow,type NativeCoreTextHost,type NativeTextRect
} from './uiDrawingWrappers';
import {
  nativeSelectPalette40b540,type NativePaletteHost,
  type NativePaletteRecord
} from './wrapperFunctions';
import {
  nativeInitializeControlLifecycle,
  type NativeControlLifecycleGlobal,
  type NativeControlLifecycleState
} from './toolbarControl';
import {
  nativeActorByte2c
} from './recordFields';
import {nativeUnitByte2b} from './accessors';
import {nativeFormatUnitName} from './recordLeaves';
import {nativeEquipmentTierThreshold} from './equipment';
import {
  nativeIndexedResourceBase,nativePointerFirstDwordEqualsOne,
  nativePointerPositiveValue,nativePointerSecondDword
} from './miscNativeFunctions';
import {
  nativeExpandIndexedRow,type NativeIndexedRowExpansionState
} from './windowSurfaceState';
import {
  nativeGetDisplayBitDepth4096a0,type NativeDisplayDepthHost
} from './gdiWrappers';

export interface NativeTileObject {
  bytes:Uint8Array;
  info?:Uint8Array;
  pixels?:Uint8Array;
  infoHandle?:unknown;
  pixelHandle?:unknown;
  paletteHandle?:unknown;
  colorBitmapHandle?:unknown;
  maskBitmapHandle?:unknown;
}

function readU32(record:{bytes:Uint8Array},offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native tile object is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

function writeU32(
  record:{bytes:Uint8Array},offset:number,value:number
):void{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native tile object is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

function readI32(record:{bytes:Uint8Array},offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native tile object is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getInt32(offset,true);
}

/** Original 0x40B830 seven-dword tile-object reset. */
export const nativeResetTileObject40b830=defineNativeFunction(
  {
    address:'0x0040B830',name:'FUN_0040b830',
    evidence:'docs/native-main/pseudocode/0040b830.c'
  },
  (record:NativeTileObject):NativeTileObject=>{
    for(let offset=0;offset<7;offset++)writeU32(record,offset*4,0);
    return record;
  }
);

/** Original 0x40AC82 tile-object dimensions in native 0x30 units. */
export const nativeInitializeTileObject40ac82=defineNativeFunction(
  {
    address:'0x0040AC82',name:'FUN_0040ac82',
    evidence:'docs/native-main/pseudocode/0040ac82.c'
  },
  (
    record:NativeTileObject,widthTiles:number,heightTiles:number
  ):NativeTileObject=>{
    nativeResetTileObject40b830(record);
    writeU32(record,0x24,widthTiles*0x30);
    writeU32(record,0x28,heightTiles*0x30);
    writeU32(record,0x20,0);
    return record;
  }
);

/**
 * Original 0x40A79D tile-palette mismatch probe. The 72 stored RGB triples at
 * +0x34 are compared against indexed source entries 0xAE onward.
 */
export const nativeTilePaletteMismatch=defineNativeFunction(
  {
    address:'0x0040A79D',name:'FUN_0040a79d',
    evidence:'docs/native-main/pseudocode/0040a79d.c'
  },
  (
    tile:NativeTileObject,expansion:NativeIndexedRowExpansionState
  ):0|1=>{
    if(tile.bytes.length<0x34+0x48*3){
      throw new RangeError('Native tile palette table is truncated');
    }
    const expanded=new Uint8Array(3);
    for(let index=0;index<0x48;index++){
      const row=nativeExpandIndexedRow(
        expansion,0xae+index,1,expanded
      );
      const offset=0x34+index*3;
      if(
        tile.bytes[offset]!==row[0]
        ||tile.bytes[offset+1]!==row[1]
        ||tile.bytes[offset+2]!==row[2]
      )return 1;
    }
    return 0;
  }
);

export interface NativeTileCleanupHost {
  releasePointer(pointer:unknown):void;
  deleteObject(object:unknown):void;
}

function tileDword(tile:NativeTileObject,offset:number):number{
  return readU32(tile,offset);
}

function writeTileDword(
  tile:NativeTileObject,offset:number,value:number
):void{
  writeU32(tile,offset,value);
}

/** Original 0x409CAA tile/DIB object cleanup. */
export const nativeCleanupTile409caa=defineNativeFunction(
  {
    address:'0x00409CAA',name:'FUN_00409caa',
    evidence:'docs/native-main/pseudocode/00409caa.c'
  },
  (tile:NativeTileObject,host:NativeTileCleanupHost):void=>{
    if(tileDword(tile,0x18)!==0){
      host.releasePointer(tileDword(tile,4));
      host.releasePointer(tileDword(tile,0));
    }
    writeTileDword(tile,0x18,0);
    writeTileDword(tile,4,0);
    nativeReleaseTileAux40a4f0(tile,{free:host.releasePointer});
    writeTileDword(tile,0,0);
    for(const offset of [0x0c,0x10,0x14]){
      if(tileDword(tile,offset)!==0){
        host.deleteObject(tileDword(tile,offset));
        writeTileDword(tile,offset,0);
      }
    }
  }
);

/** Original 0x40B890 tile cleanup wrapper. */
export const nativeCleanupTile40b890=defineNativeFunction(
  {
    address:'0x0040B890',name:'FUN_0040b890',
    evidence:'docs/native-main/pseudocode/0040b890.c'
  },
  (tile:NativeTileObject,host:NativeTileCleanupHost):void=>{
    nativeCleanupTile409caa(tile,host);
  }
);

export interface NativeTileDestroyHost extends NativeTileCleanupHost {
  deleteDC(dc:unknown):void;
}

/** Original 0x40ACBC tile-object destruction. */
export const nativeDestroyTile40acbc=defineNativeFunction(
  {
    address:'0x0040ACBC',name:'FUN_0040acbc',
    evidence:'docs/native-main/pseudocode/0040acbc.c'
  },
  (
    tile:NativeTileObject,displayContext:unknown,
    host:NativeTileDestroyHost
  ):void=>{
    if(displayContext!==0&&displayContext!==undefined){
      host.deleteDC(displayContext);
    }
    if(tileDword(tile,0x20)!==0){
      host.deleteObject(tileDword(tile,0x20));
    }
    nativeCleanupTile40b890(tile,host);
  }
);

/** Original 0x4096F2 detach-and-cleanup tile bitmap ownership. */
export const nativeDetachTileBitmap4096f2=defineNativeFunction(
  {
    address:'0x004096F2',name:'FUN_004096f2',
    evidence:'docs/native-main/pseudocode/004096f2.c'
  },
  (tile:NativeTileObject,host:NativeTileCleanupHost):number=>{
    const bitmap=tileDword(tile,0x10);
    writeTileDword(tile,0x10,0);
    nativeCleanupTile409caa(tile,host);
    return bitmap;
  }
);

export interface NativeTileResourceHost extends NativeTileCleanupHost {
  loadBitmapResource(
    module:unknown,resourceId:number
  ):{
    data:Uint8Array;
    infoHandle:unknown;
    pixelHandle:unknown;
  }|undefined;
}

/** Original 0x40971D bitmap-resource loading and DIB section split. */
export const nativeLoadTileResource40971d=defineNativeFunction(
  {
    address:'0x0040971D',name:'FUN_0040971d',
    evidence:'docs/native-main/pseudocode/0040971d.c'
  },
  (
    tile:NativeTileObject,module:unknown,resourceId:number,
    host:NativeTileResourceHost
  ):boolean=>{
    nativeCleanupTile409caa(tile,host);
    const resource=host.loadBitmapResource(
      module,resourceId&0xffff
    );
    if(!resource)return false;
    tile.info=resource.data;
    tile.pixels=resource.data;
    tile.infoHandle=resource.infoHandle;
    tile.pixelHandle=resource.pixelHandle;
    writeTileDword(tile,0,Number(resource.infoHandle)>>>0);
    const paletteSize=nativeTilePaletteSize409eec(tile)&0xffff;
    const pixelOffset=0x28+paletteSize*4;
    tile.pixels=resource.data.subarray(pixelOffset);
    writeTileDword(tile,4,Number(resource.pixelHandle)>>>0);
    return true;
  }
);

export interface NativeTileAuxReleaseHost {
  free(pointer:unknown):void;
}

/** Original 0x40A4F0 tile auxiliary pointer release. */
export const nativeReleaseTileAux40a4f0=defineNativeFunction(
  {
    address:'0x0040A4F0',name:'FUN_0040a4f0',
    evidence:'docs/native-main/pseudocode/0040a4f0.c'
  },
  (tile:NativeTileObject,host:NativeTileAuxReleaseHost):void=>{
    host.free(tileDword(tile,8));
    writeTileDword(tile,8,0);
  }
);

/** Original 0x409C11 DIB-info absolute height accessor. */
export const nativeTileSourceHeight409c11=defineNativeFunction(
  {
    address:'0x00409C11',name:'FUN_00409c11',
    evidence:'docs/native-main/pseudocode/00409c11.c'
  },
  (state:{header?:NativeTileObject}):number=>{
    if(!state.header)return 0;
    const height=readI32(state.header,8);
    return height<0?-height:height;
  }
);

/** Original 0x409C47 DIB byte-size calculation. */
export const nativeTileBitmapByteSize409c47=defineNativeFunction(
  {
    address:'0x00409C47',name:'FUN_00409c47',
    evidence:'docs/native-main/pseudocode/00409c47.c'
  },
  (tile:NativeTileObject):number=>{
    if(!tile.info)return 0;
    const imageSize=readU32({bytes:tile.info},0x14);
    if(imageSize!==0)return imageSize|0;
    const width=readU32({bytes:tile.info},4)|0;
    const bits=readU16({bytes:tile.info},0x0e);
    const rowBits=(Math.imul(width,bits)+0x1f)|0;
    const alignedRowBits=(
      (rowBits+((rowBits>>31)&0x1f))>>5
    )*0x20;
    return (
      ((alignedRowBits+((alignedRowBits>>31)&7))>>3)
      *readI32({bytes:tile.info},8)
    )|0;
  }
);

export interface NativeTileMirrorHost {
  allocate(size:number):{handle:unknown;bytes:Uint8Array};
  free(handle:unknown):void;
  showError():void;
}

/**
 * Original 0x40A363 bottom-up pixel mirror for the CreateBitmap API. The
 * allocation is stored at tile +0x08 and released through 0x40A4F0.
 */
export const nativeMirrorTileRows40a363=defineNativeFunction(
  {
    address:'0x0040A363',name:'FUN_0040a363',
    evidence:'docs/native-main/pseudocode/0040a363.c'
  },
  (
    tile:NativeTileObject,host:NativeTileMirrorHost
  ):Uint8Array|undefined=>{
    if(!tile.info||!tile.pixels)return undefined;
    const height=nativeTileSourceHeight409c11({
      header:{bytes:tile.info}
    });
    if(height===0)return undefined;
    nativeReleaseTileAux40a4f0(tile,{free:host.free});
    const size=nativeTileBitmapByteSize409c47(tile);
    const allocation=host.allocate(size);
    writeTileDword(tile,8,Number(allocation.handle)>>>0);
    if(!allocation.handle){
      host.showError();
      return undefined;
    }
    const width=readU32({bytes:tile.info},4)|0;
    const bits=readU16({bytes:tile.info},0x0e);
    const rowBits=(Math.imul(width,bits)+0x0f)|0;
    const destinationStride=(
      (rowBits+((rowBits>>31)&0x0f))>>4
    )*2;
    const sourceStride=Math.floor((size>>>0)/(height>>>0));
    for(let row=0;row<height;row++){
      for(let column=0;column<sourceStride;column++){
        allocation.bytes[column+row*destinationStride]
          =tile.pixels[column+(height-row-1)*sourceStride]!;
      }
    }
    return allocation.bytes;
  }
);

/**
 * Original 0x40A4A2 selects the original pixel buffer or the 0x40A363
 * bottom-up mirror according to the DIB height sign and requested mode.
 */
export const nativeTilePixels40a4a2=defineNativeFunction(
  {
    address:'0x0040A4A2',name:'FUN_0040a4a2',
    evidence:'docs/native-main/pseudocode/0040a4a2.c'
  },
  (
    tile:NativeTileObject,mode:number,host:NativeTileMirrorHost
  ):Uint8Array|undefined=>{
    if(tileDword(tile,4)===0)return undefined;
    const positiveHeight=nativePointerPositiveValue(
      tileDword(tile,0),
      tile.info?readI32({bytes:tile.info},8):0
    );
    if(
      (mode===1&&positiveHeight)||(mode===0&&!positiveHeight)
    )return nativeMirrorTileRows40a363(tile,host);
    return tile.pixels;
  }
);

export interface NativeTileBitmapHost extends NativeTileMirrorHost {
  createBitmap(
    width:number,height:number,planes:number,bits:number,
    pixels:Uint8Array
  ):number;
  deleteObject(object:unknown):void;
}

/** Original 0x409B6D same-depth CreateBitmap path. */
export const nativeCreateTileBitmap409b6d=defineNativeFunction(
  {
    address:'0x00409B6D',name:'FUN_00409b6d',
    evidence:'docs/native-main/pseudocode/00409b6d.c'
  },
  (tile:NativeTileObject,host:NativeTileBitmapHost):number=>{
    if(tileDword(tile,0)===0||tileDword(tile,4)===0)return 0;
    if(tileDword(tile,0x10)!==0){
      host.deleteObject(tileDword(tile,0x10));
    }
    const pixels=nativeTilePixels40a4a2(tile,1,host);
    if(!pixels)return 0;
    const bits=readU16({bytes:tile.info!},0x0e);
    const planes=readU16({bytes:tile.info!},0x0c);
    const height=nativeTileSourceHeight409c11({
      header:{bytes:tile.info!}
    });
    const width=nativePointerSecondDword(
      tileDword(tile,0),readU32({bytes:tile.info!},4)|0
    );
    writeTileDword(
      tile,0x10,host.createBitmap(width,height,planes,bits,pixels)
    );
    nativeReleaseTileAux40a4f0(tile,{free:host.free});
    return tileDword(tile,0x10);
  }
);

export interface NativeTileDibBitmapHost {
  createDibBitmap(
    dc:unknown,info:Uint8Array,pixels:Uint8Array
  ):number;
  deleteObject(object:unknown):void;
}

/** Original 0x409B08 alternate-depth CreateDIBitmap path. */
export const nativeCreateTileDibBitmap409b08=defineNativeFunction(
  {
    address:'0x00409B08',name:'FUN_00409b08',
    evidence:'docs/native-main/pseudocode/00409b08.c'
  },
  (
    tile:NativeTileObject,dc:unknown,host:NativeTileDibBitmapHost
  ):number=>{
    if(tileDword(tile,0)===0||tileDword(tile,4)===0)return 0;
    if(tileDword(tile,0x10)!==0){
      host.deleteObject(tileDword(tile,0x10));
    }
    if(!tile.info||!tile.pixels)return 0;
    writeTileDword(
      tile,0x10,host.createDibBitmap(dc,tile.info,tile.pixels)
    );
    return tileDword(tile,0x10);
  }
);

/** Original 0x409EEC tile palette-entry count. */
export const nativeTilePaletteSize409eec=defineNativeFunction(
  {
    address:'0x00409EEC',name:'FUN_00409eec',
    evidence:'docs/native-main/pseudocode/00409eec.c'
  },
  (tile:NativeTileObject):number=>{
    if(!tile.info||!tile.pixels)return 0;
    const colorsUsed=readU32({bytes:tile.info},0x20);
    if(colorsUsed===0){
      const bits=readU16({bytes:tile.info},0x0e);
      if(bits===1||bits===2||bits===4||bits===8)return (1<<bits)>>>0;
    }
    return colorsUsed;
  }
);

export interface NativeTilePaletteHost extends NativeTileBufferHost {
  createHalftonePalette(dc:unknown):unknown;
  createPalette(entries:Uint8Array):unknown;
  selectPalette(dc:unknown,palette:unknown,background:number):unknown;
  realizePalette(dc:unknown):number;
}

/** Original 0x409D6E LOGPALETTE construction or halftone fallback. */
export const nativeCreateTilePalette409d6e=defineNativeFunction(
  {
    address:'0x00409D6E',name:'FUN_00409d6e',
    evidence:'docs/native-main/pseudocode/00409d6e.c'
  },
  (tile:NativeTileObject,dc:unknown,host:NativeTilePaletteHost):0|1=>{
    const count=nativeTilePaletteSize409eec(tile)&0xffff;
    if(count===0){
      if(dc===0||dc===undefined)return 0;
      const palette=host.createHalftonePalette(dc);
      writeTileDword(tile,0x0c,Number(palette)>>>0);
      tile.paletteHandle=palette;
      return palette?1:0;
    }
    const allocation=host.allocate(count*4+4);
    if(!allocation.handle)return 0;
    const entries=allocation.bytes;
    const data=new DataView(
      entries.buffer,entries.byteOffset,entries.byteLength
    );
    data.setUint16(0,0x0300,true);
    data.setUint16(2,count,true);
    for(let index=0;index<count;index++){
      const destination=4+index*4;
      const source=0x28+index*4;
      entries[destination]=tile.info![source+2]!;
      entries[destination+1]=tile.info![source+1]!;
      entries[destination+2]=tile.info![source]!;
      entries[destination+3]=0;
    }
    const palette=host.createPalette(entries);
    writeTileDword(tile,0x0c,Number(palette)>>>0);
    tile.paletteHandle=palette;
    host.free(allocation.handle);
    return palette?1:0;
  }
);

export interface NativeTilePaletteUseHost
  extends NativeTilePaletteHost,NativeDisplayDepthHost {}

/** Original 0x409F80 palette selection and realization for low-depth DCs. */
export const nativeApplyTilePalette409f80=defineNativeFunction(
  {
    address:'0x00409F80',name:'FUN_00409f80',
    evidence:'docs/native-main/pseudocode/00409f80.c'
  },
  (tile:NativeTileObject,dc:unknown,host:NativeTilePaletteUseHost):number=>{
    const depth=nativeGetDisplayBitDepth4096a0(dc,host);
    if(depth>=9)return 0;
    if(tileDword(tile,0x0c)===0){
      nativeCreateTilePalette409d6e(tile,dc,host);
    }
    if(tileDword(tile,0x0c)===0)return 0;
    host.selectPalette(dc,tileDword(tile,0x0c),0);
    return host.realizePalette(dc);
  }
);

export interface NativeTileStretchDibHost extends NativeTilePaletteUseHost {
  setStretchBltMode(dc:unknown,mode:number):void;
  stretchDibBits(
    destination:unknown,destinationX:number,destinationY:number,
    destinationWidth:number,destinationHeight:number,
    sourceX:number,sourceY:number,sourceWidth:number,sourceHeight:number,
    pixels:Uint8Array,info:Uint8Array,usage:number,operation:number
  ):void;
}

/** Original 0x409FE8 StretchDIBits path. */
export const nativeStretchTileDib409fe8=defineNativeFunction(
  {
    address:'0x00409FE8',name:'FUN_00409fe8',
    evidence:'docs/native-main/pseudocode/00409fe8.c'
  },
  (
    tile:NativeTileObject,dc:unknown,destinationX:number,destinationY:number,
    destinationWidth:number,destinationHeight:number,
    host:NativeTileStretchDibHost
  ):0|1=>{
    if(tileDword(tile,0)===0||tileDword(tile,4)===0)return 0;
    if(!tile.info||!tile.pixels)return 0;
    if(destinationWidth<0){
      destinationWidth=nativePointerSecondDword(
        tileDword(tile,0),readU32({bytes:tile.info},4)|0
      );
    }
    if(destinationHeight<0){
      destinationHeight=nativeTileSourceHeight409c11({
        header:{bytes:tile.info}
      });
    }
    nativeApplyTilePalette409f80(tile,dc,host);
    host.setStretchBltMode(dc,3);
    const sourceHeight=nativeTileSourceHeight409c11({
      header:{bytes:tile.info}
    });
    const sourceWidth=nativePointerSecondDword(
      tileDword(tile,0),readU32({bytes:tile.info},4)|0
    );
    host.stretchDibBits(
      dc,destinationX,destinationY,destinationWidth,destinationHeight,
      0,0,sourceWidth,sourceHeight,tile.pixels,tile.info,0,0xcc0020
    );
    return 1;
  }
);

export interface NativeTileBitmapStretchHost extends NativeTileBitmapHost {
  createCompatibleDC(dc:unknown):unknown;
  selectObject(dc:unknown,object:unknown):unknown;
  setStretchBltMode(dc:unknown,mode:number):void;
  stretchBlt(
    destination:unknown,destinationX:number,destinationY:number,
    destinationWidth:number,destinationHeight:number,
    source:unknown,sourceX:number,sourceY:number,
    sourceWidth:number,sourceHeight:number,operation:number
  ):void;
  deleteDC(dc:unknown):void;
}

/** Original 0x40A095 same-depth bitmap StretchBlt path. */
export const nativeStretchTileBitmap40a095=defineNativeFunction(
  {
    address:'0x0040A095',name:'FUN_0040a095',
    evidence:'docs/native-main/pseudocode/0040a095.c'
  },
  (
    tile:NativeTileObject,dc:unknown,destinationX:number,destinationY:number,
    destinationWidth:number,destinationHeight:number,
    host:NativeTileBitmapStretchHost
  ):0|1=>{
    if(tileDword(tile,0x10)===0&&nativeCreateTileBitmap409b6d(tile,host)===0){
      return 0;
    }
    if(!tile.info)return 0;
    if(destinationWidth<0){
      destinationWidth=nativePointerSecondDword(
        tileDword(tile,0),readU32({bytes:tile.info},4)|0
      );
    }
    if(destinationHeight<0){
      destinationHeight=nativeTileSourceHeight409c11({
        header:{bytes:tile.info}
      });
    }
    const source=host.createCompatibleDC(dc);
    host.selectObject(source,tileDword(tile,0x10));
    host.setStretchBltMode(dc,3);
    const sourceHeight=nativeTileSourceHeight409c11({
      header:{bytes:tile.info}
    });
    const sourceWidth=nativePointerSecondDword(
      tileDword(tile,0),readU32({bytes:tile.info},4)|0
    );
    host.stretchBlt(
      dc,destinationX,destinationY,destinationWidth,destinationHeight,
      source,0,0,sourceWidth,sourceHeight,0xcc0020
    );
    host.deleteDC(source);
    return 1;
  }
);

export interface NativeTileStretchHost
  extends NativeTileStretchDibHost,NativeTileBitmapStretchHost {}

/** Original 0x40A154 depth-based tile stretch dispatch. */
export const nativeStretchTile40a154=defineNativeFunction(
  {
    address:'0x0040A154',name:'FUN_0040a154',
    evidence:'docs/native-main/pseudocode/0040a154.c'
  },
  (
    tile:NativeTileObject,dc:unknown,destinationX:number,destinationY:number,
    destinationWidth:number,destinationHeight:number,
    host:NativeTileStretchHost
  ):0|1=>{
    if(tileDword(tile,0)===0||!tile.info)return 0;
    const depth=nativeGetDisplayBitDepth4096a0(dc,host);
    if(depth===readU16({bytes:tile.info},0x0e)){
      return nativeStretchTileBitmap40a095(
        tile,dc,destinationX,destinationY,
        destinationWidth,destinationHeight,host
      ) as 0|1;
    }
    return nativeStretchTileDib409fe8(
      tile,dc,destinationX,destinationY,
      destinationWidth,destinationHeight,host
    );
  }
);

export interface NativeTileColorHost {
  paletteBytes():ArrayLike<number>;
  depthHost():NativeDisplayDepthHost;
  remapPixels(
    tile:NativeTileObject,width:number,height:number,
    channel0:number,channel1:number,channel2:number,
    transparentIndex:number,mode:number
  ):void;
}

/**
 * Original 0x40AA39 tile color application. Low bit-depth output delegates
 * only the 0x4306AA pixel remap; higher depth applies the native per-entry
 * palette scaling in place.
 */
export const nativeApplyTileColor40aa39=defineNativeFunction(
  {
    address:'0x0040AA39',name:'FUN_0040aa39',
    evidence:'docs/native-main/pseudocode/0040aa39.c'
  },
  (
    tile:NativeTileObject,color:number,mode:number,
    indexed:NativeIndexedRowExpansionState,host:NativeTileColorHost
  ):0|1=>{
    const indexedOutput=new Uint8Array(3);
    nativeExpandIndexedRow(indexed,0x12,1,indexedOutput);
    const palette=host.paletteBytes();
    let channel2=(color>>>16)&0xff;
    let channel1=(color>>>8)&0xff;
    let channel0=color&0xff;
    if((color&0x01000000)!==0){
      const index=(color&0xff)*3;
      // Native stores each shifted palette byte in a signed char before using
      // it as a color channel, so the high nibble is truncated with the byte.
      channel0=((palette[index+1]??0)<<4)&0xff;
      channel2=((palette[index]??0)<<4)&0xff;
      channel1=((palette[index+2]??0)<<4)&0xff;
    }
    const depth=nativeGetDisplayBitDepth4096a0(undefined,host.depthHost());
    const valid=tileDword(tile,0x18)!==0;
    if(depth<9||!valid){
      if(indexedOutput[0]!>0x0e){
        host.remapPixels(
          tile,0x30,0x30,channel0,channel1,channel2,0x16,mode
        );
        return 1;
      }
      return 0;
    }
    if(!tile.info){
      return 0;
    }
    const info=tile.info;
    const total=(info[0x82]??0)+(info[0x81]??0)+(info[0x80]??0);
    if(total===0)return 0;
    // 0x40AA39 consumes only the low word returned by 0x409EEC. The high
    // word belongs to the native pointer-shaped return value and must not
    // enlarge the palette-entry loop.
    const count=nativeTilePaletteSize409eec(tile)&0xffff;
    for(let index=0;index<count;index++){
      const offset=0x28+index*4;
      const entryTotal=(info[offset]??0)+(info[offset+1]??0)
        +(info[offset+2]??0);
      info[offset]=Math.min(0xff,Math.trunc(
        channel2*entryTotal/total
      ));
      info[offset+1]=Math.min(0xff,Math.trunc(
        channel1*entryTotal/total
      ));
      info[offset+2]=Math.min(0xff,Math.trunc(
        channel0*entryTotal/total
      ));
    }
    return 1;
  }
);

export interface NativeTileColorBitmapHost
  extends NativeDisplayDepthHost,NativeTileBitmapHost,
    NativeTileDibBitmapHost {}

/** Original 0x40A51C eight-bit color-bitmap preparation wrapper. */
export const nativePrepareTileColorBitmap40a51c=defineNativeFunction(
  {
    address:'0x0040A51C',name:'FUN_0040a51c',
    evidence:'docs/native-main/pseudocode/0040a51c.c'
  },
  (
    tile:NativeTileObject,host:NativeTileColorBitmapHost
  ):number=>{
    if(!tile.info)return 0;
    const dc=host.createDisplayDC();
    const depth=nativeGetDisplayBitDepth4096a0(dc,host);
    if(depth===readU16({bytes:tile.info},0x0e)){
      nativeCreateTileBitmap409b6d(tile,host);
    }else{
      nativeCreateTileDibBitmap409b08(tile,dc,host);
    }
    host.deleteDC(dc);
    const bitmap=tileDword(tile,0x10);
    tile.colorBitmapHandle=bitmap;
    return bitmap;
  }
);

export interface NativeTileMaskHost extends NativeTileMirrorHost {
  createMonoBitmap(
    width:number,height:number,bits:Uint8Array
  ):number;
}

/** Original 0x40A58A transparent-color monochrome mask generation. */
export const nativeCreateTileMask40a58a=defineNativeFunction(
  {
    address:'0x0040A58A',name:'FUN_0040a58a',
    evidence:'docs/native-main/pseudocode/0040a58a.c'
  },
  (
    tile:NativeTileObject,transparent:number,
    host:NativeTileMaskHost
  ):number=>{
    if(!tile.info||tileDword(tile,4)===0)return 0;
    if(readU16({bytes:tile.info},0x0e)!==8)return 0;
    const width=readU32({bytes:tile.info},4)|0;
    const height=nativeTileSourceHeight409c11({
      header:{bytes:tile.info}
    });
    if(height===0)return 0;
    const maskStride=Math.trunc((width+0xf)/0x10)*2;
    const allocation=host.allocate(maskStride*height);
    if(!allocation.handle){
      host.showError();
      return 0;
    }
    const source=nativeTilePixels40a4a2(tile,1,host);
    if(source){
      const sourceStride=Math.floor(
        (nativeTileBitmapByteSize409c47(tile)>>>0)/(height>>>0)
      );
      for(let y=0;y<height;y++){
        for(let x=0;x<width;x++){
          if(source[y*sourceStride+x]===(transparent&0xff)){
            const offset=y*maskStride+(x>>>3);
            allocation.bytes[offset]!|=1<<(7-(x&7));
          }
        }
      }
      writeTileDword(
        tile,0x14,host.createMonoBitmap(width,height,allocation.bytes)
      );
      tile.maskBitmapHandle=tileDword(tile,0x14);
    }
    host.free(allocation.handle);
    nativeReleaseTileAux40a4f0(tile,{free:host.free});
    return tileDword(tile,0x14);
  }
);

export interface NativeTileImageListBaseHost {
  createImageList(
    width:number,height:number,flags:number,initial:number,grow:number
  ):unknown;
  addToImageList(
    imageList:unknown,colorBitmap:unknown,maskBitmap:unknown
  ):void;
  destroyImageList(imageList:unknown):void;
  showError():void;
  colorBitmapHost():NativeTileColorBitmapHost;
  maskHost():NativeTileMaskHost;
}

export interface NativeTileImageListHost
  extends NativeTileImageListBaseHost {
  drawImageList(
    imageList:unknown,index:number,dc:unknown,x:number,y:number,flags:number
  ):void;
}

/** Original 0x40A1C2 single-tile ImageList draw path. */
export const nativeDrawTileCell40a1c2=defineNativeFunction(
  {
    address:'0x0040A1C2',name:'FUN_0040a1c2',
    evidence:'docs/native-main/pseudocode/0040a1c2.c'
  },
  (
    tile:NativeTileObject,dc:unknown,x:number,y:number,
    transparent:number,flags:number,host:NativeTileImageListHost
  ):0|1=>{
    if(!tile.info)return 0;
    const width=readU32({bytes:tile.info},4)|0;
    const height=nativeTileSourceHeight409c11({
      header:{bytes:tile.info}
    });
    const imageList=host.createImageList(width,height,0xff,1,1);
    if(!imageList){
      host.showError();
      return 0;
    }
    if(tileDword(tile,0x10)===0){
      nativePrepareTileColorBitmap40a51c(tile,host.colorBitmapHost());
    }
    if(tileDword(tile,0x14)===0){
      nativeCreateTileMask40a58a(tile,transparent,host.maskHost());
    }
    if(tileDword(tile,0x10)===0||tileDword(tile,0x14)===0){
      host.destroyImageList(imageList);
      return 0;
    }
    host.addToImageList(
      imageList,tileDword(tile,0x10),tileDword(tile,0x14)
    );
    host.drawImageList(imageList,0,dc,x,y,flags);
    host.destroyImageList(imageList);
    return 1;
  }
);

export interface NativeTileImageListExHost
  extends NativeTileImageListBaseHost {
  drawImageListEx(
    imageList:unknown,index:number,dc:unknown,x:number,y:number,
    width:number,height:number,background:number,foreground:number,
    flags:number
  ):void;
}

/** Original 0x40A28B ImageList_DrawEx path with background/foreground colors. */
export const nativeDrawTileCellEx40a28b=defineNativeFunction(
  {
    address:'0x0040A28B',name:'FUN_0040a28b',
    evidence:'docs/native-main/pseudocode/0040a28b.c'
  },
  (
    tile:NativeTileObject,dc:unknown,x:number,y:number,
    foreground:number,background:number,flags:number,transparent:number,
    host:NativeTileImageListExHost
  ):0|1=>{
    if(!tile.info)return 0;
    const height=nativeTileSourceHeight409c11({
      header:{bytes:tile.info}
    });
    const width=readU32({bytes:tile.info},4)|0;
    const imageList=host.createImageList(width,height,0xff,1,1);
    if(!imageList){
      host.showError();
      return 0;
    }
    if(tileDword(tile,0x10)===0){
      nativePrepareTileColorBitmap40a51c(tile,host.colorBitmapHost());
    }
    if(tileDword(tile,0x14)===0){
      nativeCreateTileMask40a58a(tile,transparent,host.maskHost());
    }
    if(tileDword(tile,0x10)===0||tileDword(tile,0x14)===0){
      host.destroyImageList(imageList);
      return 0;
    }
    host.addToImageList(
      imageList,tileDword(tile,0x10),tileDword(tile,0x14)
    );
    host.drawImageListEx(
      imageList,0,dc,x,y,0,0,background,foreground,flags
    );
    host.destroyImageList(imageList);
    return 1;
  }
);

function readU16(record:{bytes:Uint8Array},offset:number):number{
  if(offset+2>record.bytes.length){
    throw new RangeError('Native tile header is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint16(offset,true);
}

export interface NativeTileBufferHost {
  allocate(size:number):{handle:unknown;bytes:Uint8Array};
  free(handle:unknown):void;
}

/**
 * Original 0x4099F5 row copy into the DIB pixel buffer. Source rows advance
 * by width while destination rows advance by width plus 4-byte alignment.
 */
export const nativeCopyTileRows4099f5=defineNativeFunction(
  {
    address:'0x004099F5',name:'FUN_004099f5',
    evidence:'docs/native-main/pseudocode/004099f5.c'
  },
  (
    tile:NativeTileObject,source:Uint8Array,
    host:NativeTileBufferHost
  ):unknown=>{
    if(!tile.info){
      throw new RangeError('Native tile DIB header is missing');
    }
    const width=readU32({bytes:tile.info},4)|0;
    const height=nativeTileSourceHeight409c11({
      header:tile.info?{bytes:tile.info}:undefined
    });
    const remainder=((width%4)+4)%4;
    const padding=remainder===0?0:4-remainder;
    if(tile.pixelHandle!==undefined)host.free(tile.pixelHandle);
    tile.pixels=undefined;tile.pixelHandle=undefined;
    const size=tile.info
      ?readU32({bytes:tile.info},0x14)
      :(width+padding)*height;
    const allocation=host.allocate(size);
    tile.pixelHandle=allocation.handle;
    tile.pixels=allocation.bytes;
    writeTileDword(tile,4,Number(allocation.handle)>>>0);
    if(!allocation.bytes.length)return 0;
    const stride=width+padding;
    for(let row=0;row<height;row++){
      const sourceStart=row*width;
      const destinationStart=row*stride;
      if(
        sourceStart+width>source.length
        ||destinationStart+width>allocation.bytes.length
      ){
        throw new RangeError('Native tile source rows are truncated');
      }
      allocation.bytes.set(
        source.subarray(sourceStart,sourceStart+width),destinationStart
      );
    }
    return allocation.handle;
  }
);

/**
 * Original 0x40995F resizes an existing eight-bit DIB and copies source rows.
 * Header writes are rolled back when the 0x4099F5 allocation/copy fails.
 */
export const nativeResizeTileRows40995f=defineNativeFunction(
  {
    address:'0x0040995F',name:'FUN_0040995f',
    evidence:'docs/native-main/pseudocode/0040995f.c'
  },
  (
    tile:NativeTileObject,source:Uint8Array,width:number,height:number,
    host:NativeTileBufferHost
  ):0|1=>{
    if(tileDword(tile,0x18)===0||!tile.info)return 0;
    if(readU16({bytes:tile.info},0x0e)!==8)return 0;
    writeU32({bytes:tile.info},4,width);
    writeU32({bytes:tile.info},8,-height);
    const sum=(width+3)|0;
    const stride=((sum+((sum>>31)&3))>>2)*4;
    writeU32({bytes:tile.info},0x14,stride*height);
    if(nativeCopyTileRows4099f5(tile,source,host))return 1;
    writeU32({bytes:tile.info},4,0);
    writeU32({bytes:tile.info},8,0);
    writeU32({bytes:tile.info},0x14,0);
    return 0;
  }
);

export interface NativeTileInitializationHost
  extends NativeTileCleanupHost,NativeTileBufferHost {
  paletteBytes():ArrayLike<number>;
  readSource(pointer:number):Uint8Array;
  showError():void;
}

/**
 * Original 0x40979D 8-bit DIB and palette initialization.
 */
export const nativeInitializeTileSurface40979d=defineNativeFunction(
  {
    address:'0x0040979D',name:'FUN_0040979d',
    evidence:'docs/native-main/pseudocode/0040979d.c'
  },
  (
    tile:NativeTileObject,sourcePointer:number,width:number,height:number,
    host:NativeTileInitializationHost
  ):0|1=>{
    nativeCleanupTile409caa(tile,host);
    const allocation=host.allocate(0x428);
    tile.info=allocation.bytes;
    tile.infoHandle=allocation.handle;
    writeTileDword(tile,0,Number(allocation.handle)>>>0);
    if(!allocation.bytes.length){
      host.showError();
      return 0;
    }
    const info=allocation.bytes;
    const data=new DataView(info.buffer,info.byteOffset,info.byteLength);
    data.setUint32(0,0x28,true);
    data.setInt32(4,width,true);
    data.setInt32(8,-height,true);
    data.setUint16(0x0c,1,true);
    data.setUint16(0x0e,8,true);
    data.setUint32(0x10,0,true);
    data.setUint32(
      0x14,
      Math.floor((width+3)/4)*4*height,true
    );
    data.setUint32(0x18,0,true);
    data.setUint32(0x1c,0,true);
    data.setUint32(0x20,0x100,true);
    data.setUint32(0x24,0,true);
    const palette=host.paletteBytes();
    for(let index=0;index<0x100;index++){
      const offset=0x28+index*4;
      info[offset]=(palette[index*3]??0)<<4;
      info[offset+2]=(palette[index*3+1]??0)<<4;
      info[offset+1]=(palette[index*3+2]??0)<<4;
      info[offset+3]=0;
    }
    if(nativeCopyTileRows4099f5(
      tile,host.readSource(sourcePointer),host
    )===0){
      host.showError();
      host.free(tile.infoHandle);
      host.free(tile.pixelHandle);
      tile.info=undefined;tile.infoHandle=undefined;
      tile.pixels=undefined;tile.pixelHandle=undefined;
      writeTileDword(tile,0,0);
      writeTileDword(tile,4,0);
      return 0;
    }
    writeTileDword(tile,0x18,1);
    return 1;
  }
);

export interface NativeTilePreparationHost
  extends NativeTileInitializationHost {
  resourcePointer(selector:number):number;
  tileColorHost():NativeTileColorHost;
  createCompatibleBitmap(
    dc:unknown,width:number,height:number
  ):unknown;
  selectObject(dc:unknown,object:unknown):unknown;
  fillRect(
    dc:unknown,left:number,top:number,right:number,bottom:number,
    color:number
  ):unknown;
  deleteObject(object:unknown):void;
  tileImageHost():NativeTileImageListHost;
}

/**
 * Original 0x40A83B tile surface preparation. The dirty-state comparisons,
 * resource selection, 48-pixel tile loops, ImageList cell path and cleanup
 * order are native. Only the low-depth 0x4306AA pixel remap reached through
 * 0x40AA39 remains an explicit host boundary.
 */
export const nativePrepareTile40a83b=defineNativeFunction(
  {
    address:'0x0040A83B',name:'FUN_0040a83b',
    evidence:'docs/native-main/pseudocode/0040a83b.c'
  },
  (
    tile:NativeTileObject,dc:unknown,color:number,mode:number,
    modeRecord:{bytes:Uint8Array},paletteState:NativeIndexedRowExpansionState,
    host:NativeTilePreparationHost
  ):0|1=>{
    const paletteMismatch=nativeTilePaletteMismatch(tile,paletteState);
    const stale=tileDword(tile,0x20)===0
      ||tileDword(tile,0x1c)!==color
      ||(tileDword(tile,0x2c)!==0&&mode===0)
      ||(tileDword(tile,0x2c)===0&&mode!==0)
      ||paletteMismatch!==0
      ||tileDword(tile,0x30)!==(modeRecord.bytes[0]??0);
    if(!stale)return 1;
    writeTileDword(tile,0x30,modeRecord.bytes[0]??0);
    const selector=nativeIndexedResourceBase(readU32(modeRecord,0));
    if(selector===-1)return 0;
    const pointer=host.resourcePointer(selector);
    if(!nativeInitializeTileSurface40979d(
      tile,pointer,0x30,0x30,host
    ))return 0;
    if(!nativeApplyTileColor40aa39(
      tile,color,mode,paletteState,host.tileColorHost()
    )){
      nativeCleanupTile409caa(tile,host);
      return 0;
    }
    writeTileDword(tile,0x1c,color);
    writeTileDword(tile,0x2c,mode);
    nativeExpandIndexedRow(
      paletteState,0xae,0x48,
      tile.bytes.subarray(0x34,0x34+0xae*3)
    );
    if(tileDword(tile,0x20)===0){
      const bitmap=host.createCompatibleBitmap(
        dc,tileDword(tile,0x24),tileDword(tile,0x28)
      );
      writeTileDword(tile,0x20,Number(bitmap)>>>0);
      if(!bitmap){
        nativeCleanupTile409caa(tile,host);
        return 0;
      }
    }
    host.selectObject(dc,tileDword(tile,0x20));
    const brush=host.fillRect(
      dc,0,0,tileDword(tile,0x24),tileDword(tile,0x28),color
    );
    for(let y=0;y<tileDword(tile,0x28);y+=0x30){
      for(let x=0;x<tileDword(tile,0x24);x+=0x30){
        nativeDrawTileCell40a1c2(
          tile,dc,x,y,0,1,host.tileImageHost()
        );
      }
    }
    host.deleteObject(brush);
    nativeCleanupTile409caa(tile,host);
    return 1;
  }
);

export interface NativeTileDrawHost {
  createCompatibleContext(context:unknown):unknown;
  prepareTile(
    tile:NativeTileObject,context:unknown,color:number,mode:number
  ):boolean;
  blitTile(
    context:unknown,destinationX:number,destinationY:number,
    width:number,height:number,sourceX:number,sourceY:number
  ):void;
}

/**
 * Original 0x40AD27 tiled 48-pixel background fill. Tile generation through
 * 0x40A83B and BitBlt remain host sinks; clipping, modulo and iteration order
 * stay native.
 */
export const nativeDrawTiledBackground40ad27=defineNativeFunction(
  {
    address:'0x0040AD27',name:'FUN_0040ad27',
    evidence:'docs/native-main/pseudocode/0040ad27.c'
  },
  (
    tile:NativeTileObject,context:unknown,color:number,
    rect:NativeTextRect,origin:{x:number;y:number},mode:number,
    modeRecord:{bytes:Uint8Array},host:NativeTileDrawHost
  ):0|1=>{
    if(nativeIndexedResourceBase(readU32(modeRecord,0))===-1)return 0;
    host.createCompatibleContext(context);
    if(!host.prepareTile(tile,context,color,mode))return 0;
    const width=readU32(tile,0x24)|0;
    const height=readU32(tile,0x28)|0;
    let sourceX=(origin.x+rect.left)%0x30;
    if(sourceX<0)sourceX+=0x30;
    let sourceY=(origin.y+rect.top)%0x30;
    if(sourceY<0)sourceY+=0x30;
    for(let y=rect.top;y<rect.bottom;){
      const copyHeight=Math.min(rect.bottom-y,height-sourceY);
      for(let x=rect.left;x<rect.right;){
        const copyWidth=Math.min(rect.right-x,width-sourceX);
        host.blitTile(
          context,x,y,copyWidth,copyHeight,sourceX,sourceY
        );
        x+=width-sourceX;
        sourceX=0;
      }
      y+=height-sourceY;
      sourceY=0;
    }
    return 1;
  }
);

export interface NativeOwnerDrawState {
  equipment:{
    bytes:Uint8Array;
    dialog:unknown;
  };
  drawItem(address:number):NativeDrawItemRecord;
  tiles:readonly [NativeTileObject,NativeTileObject];
  initialized:boolean;
  modeRecord:{bytes:Uint8Array};
  palette:NativePaletteRecord;
}

export interface NativeOwnerDrawHost
  extends NativeCoreTextHost,NativePaletteHost,NativeCallbackHost,
    NativeTileDrawHost {
  dialogItem(dialog:unknown,controlId:number):unknown;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:unknown
  ):number;
  recordAt(address:number):{bytes:Uint8Array};
  cursorPosition():{x:number;y:number};
  isWindowEnabled(window:unknown):boolean;
  pointInRect(
    rect:NativeTextRect,point:{x:number;y:number}
  ):boolean;
  textExtent(
    context:unknown,text:string,length:number
  ):{width:number;height:number};
  createRectRegion(rect:NativeTextRect):unknown;
  selectClipRegion(context:unknown,region:unknown):unknown;
  fillRect(context:unknown,rect:NativeTextRect,color:number):void;
  createPen(color:number):unknown;
  selectObject(context:unknown,object:unknown):unknown;
  moveTo(context:unknown,x:number,y:number):void;
  lineTo(context:unknown,x:number,y:number):void;
  deleteObject(object:unknown):void;
  className(index:number):string;
  textLength(text:string):number;
}

export interface NativeDrawItemRecord {
  bytes:Uint8Array;
  context:unknown;
}

const OWNER_NORMAL_COLOR=0x1000013;
const OWNER_SELECTED_COLOR=0x10000aa;
const OWNER_NORMAL_TEXT=0x100001e;
const OWNER_DISABLED_TEXT=0x1000018;
const OWNER_FIRST_LABEL='\u6700\u591a\u6b66\u5c06\u6570';
const OWNER_SECOND_LABEL='\u90e8\u961f\u5c5e\u6027';

/**
 * Original 0x46A1A3 owner-draw for the equipment/party list. The selected-row
 * tile, hover detection, one-pixel clip expansion, two-pass text shadow,
 * separator pens and class-name color rule follow the native branch order.
 */
export const nativeDrawEquipmentListItem=defineNativeFunction(
  {
    address:'0x0046A1A3',name:'FUN_0046a1a3',
    evidence:'docs/native-main/pseudocode/0046a1a3.c'
  },
  (
    state:NativeOwnerDrawState,drawItem:NativeDrawItemRecord,
    host:NativeOwnerDrawHost
  ):number=>{
    if(!state.initialized){
      state.initialized=true;
      nativeInitializeTileObject40ac82(state.tiles[0],2,5);
      nativeInitializeTileObject40ac82(state.tiles[1],2,5);
      nativeRegisterProcessCallback(0x0046a693,host);
    }
    let tile=state.tiles[0];
    let backgroundColor=OWNER_NORMAL_COLOR;
    let textColor=OWNER_NORMAL_TEXT;
    let shadowColor=nativePointerFirstDwordEqualsOne(state.modeRecord)
      ?0x00ffffff:0xffffffff;
    const itemIndex=readU32(drawItem,8);
    const itemWindow=readU32(drawItem,0x14);
    const context=drawItem.context;
    const paintRect={
      left:readI32(drawItem,0x1c),top:readI32(drawItem,0x20),
      right:readI32(drawItem,0x24),bottom:readI32(drawItem,0x28)
    };
    const list=host.dialogItem(state.equipment.dialog,0x44a);
    const listRect={left:0,top:0,right:0,bottom:0};
    host.sendMessage(list,0x152,0,listRect);
    const cursor=host.cursorPosition();
    cursor.x-=listRect.left+1;
    cursor.y-=(
      listRect.top+paintRect.bottom-paintRect.top+7
    );
    const hover=host.pointInRect(paintRect,cursor)
      &&host.sendMessage(list,0x157,0,0)!==0;
    if(hover){
      tile=state.tiles[1];
      backgroundColor=OWNER_SELECTED_COLOR;
      textColor=0x00ffffff;
      shadowColor=0xffffffff;
    }
    const enabled=host.isWindowEnabled(list);
    if(!enabled){
      textColor=OWNER_DISABLED_TEXT;
      shadowColor=0x00ffffff;
    }
    if(itemWindow===list){
      nativeSelectPalette40b540(state.palette,context as number,1,host);
      let offsetY=0;
      const topIndex=host.sendMessage(list,0x15b,0,0);
      const itemHeight=host.sendMessage(list,0x154,0,0);
      if(topIndex!==-1&&itemHeight!==-1)offsetY=topIndex*itemHeight;
      if(paintRect.left>0){
        paintRect.left--;
        paintRect.right++;
        paintRect.top--;
        paintRect.bottom++;
      }
      const region=host.createRectRegion(paintRect);
      host.selectClipRegion(context,region);
      if(nativeDrawTiledBackground40ad27(
        tile,context,backgroundColor,paintRect,{x:0,y:offsetY},0,
        state.modeRecord,host
      )===0){
        host.fillRect(context,paintRect,backgroundColor);
      }
      const itemData=host.sendMessage(
        list,0x148,itemIndex,0
      );
      if(itemData!==-1){
        const record=host.recordAt(itemData);
        const textRect={...paintRect};
        textRect.left=paintRect.left+(paintRect.left>0?4:5);
        const firstNameBytes=nativeFormatUnitName(record);
        const firstName=new TextDecoder('gbk').decode(firstNameBytes);
        textRect.right=textRect.left+host.textExtent(
          context,OWNER_FIRST_LABEL,host.textLength(OWNER_FIRST_LABEL)
        ).width;
        nativeDrawTextWithShadow(
          context,firstName,firstNameBytes.length,textRect,0x25,
          textColor,shadowColor,undefined,host
        );
        textRect.left=textRect.right+5;
        textRect.right=textRect.left+7+host.textExtent(
          context,OWNER_SECOND_LABEL,host.textLength(OWNER_SECOND_LABEL)
        ).width;
        const light=host.createPen(0x00ffffff);
        const gray=host.createPen(0x00c0c0c0);
        const prior=host.selectObject(context,gray);
        host.moveTo(context,textRect.left,textRect.top);
        host.lineTo(context,textRect.left,textRect.bottom);
        textRect.left++;
        host.selectObject(context,light);
        host.moveTo(context,textRect.left,textRect.top);
        host.lineTo(context,textRect.left,textRect.bottom);
        textRect.left++;
        host.selectObject(context,prior);
        host.deleteObject(light);
        host.deleteObject(gray);
        textRect.left+=5;
        if(!hover&&host.isWindowEnabled(list)){
          const classIndex=nativeUnitByte2b(record);
          if(nativeEquipmentTierThreshold(
            classIndex,nativeActorByte2c(record)
          )){
            textColor=0x80;
          }
        }
        const classIndex=nativeUnitByte2b(record);
        const className=host.className(classIndex);
        nativeDrawTextWithShadow(
          context,className,host.textLength(className),
          textRect,0x25,textColor,shadowColor,undefined,host
        );
      }
      host.deleteObject(region);
    }
    return 0;
  }
);

export interface NativeTileControlConstructorState
  extends NativeControlLifecycleState {
  tile:NativeTileObject;
  field0c:unknown;
  field14?:unknown;
}

/** Original 0x47B2D0 six-dword tile-control constructor. */
export const nativeInitializeTileControl47b2d0=defineNativeFunction(
  {
    address:'0x0047B2D0',name:'FUN_0047b2d0',
    evidence:'docs/native-main/pseudocode/0047b2d0.c'
  },
  (
    state:NativeTileControlConstructorState,
    global:NativeControlLifecycleGlobal
  ):NativeTileControlConstructorState=>{
    nativeInitializeControlLifecycle(state,global);
    nativeResetTileObject40b830(state.tile);
    state.currentVtable=0x004876d0;
    state.field0c=0;
    state.field14=0;
    return state;
  }
);

/** Original 0x47B350 four-dword tile-control constructor. */
export const nativeInitializeTileControl47b350=defineNativeFunction(
  {
    address:'0x0047B350',name:'FUN_0047b350',
    evidence:'docs/native-main/pseudocode/0047b350.c'
  },
  (
    state:NativeTileControlConstructorState,
    global:NativeControlLifecycleGlobal
  ):NativeTileControlConstructorState=>{
    nativeInitializeControlLifecycle(state,global);
    nativeResetTileObject40b830(state.tile);
    state.currentVtable=0x004876e0;
    state.field0c=0;
    return state;
  }
);
