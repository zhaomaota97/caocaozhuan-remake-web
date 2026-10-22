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
  nativeIndexedResourceBase,nativePointerFirstDwordEqualsOne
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
    address:'0x0040AA39',name:'FUN_0040aa39',status:'partial',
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
      channel0=(palette[index+1]??0)<<4;
      channel2=(palette[index]??0)<<4;
      channel1=(palette[index+2]??0)<<4;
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
    const count=nativeTilePaletteSize409eec(tile);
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
  expandPalette(tile:NativeTileObject,start:number,count:number):void;
  createCompatibleBitmap(
    dc:unknown,width:number,height:number
  ):unknown;
  selectObject(dc:unknown,object:unknown):unknown;
  fillRect(
    dc:unknown,left:number,top:number,right:number,bottom:number,
    color:number
  ):unknown;
  deleteObject(object:unknown):void;
  drawCell(
    tile:NativeTileObject,dc:unknown,x:number,y:number,
    transparent:number,flag:number
  ):boolean;
}

/**
 * Original 0x40A83B tile surface preparation. The dirty-state comparisons,
 * resource selection, 48-pixel tile loops and cleanup order are native. The
 * uncaptured DIB fill code at 0x40979D/0x40AA39 and cell ImageList path at
 * 0x40A1C2 remain explicit host boundaries.
 */
export const nativePrepareTile40a83b=defineNativeFunction(
  {
    address:'0x0040A83B',name:'FUN_0040a83b',status:'partial',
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
    host.expandPalette(tile,0xae,0x48);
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
        host.drawCell(tile,dc,x,y,0,1);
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
    address:'0x0040AD27',name:'FUN_0040ad27',status:'partial',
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
    address:'0x0046A1A3',name:'FUN_0046a1a3',status:'partial',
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
