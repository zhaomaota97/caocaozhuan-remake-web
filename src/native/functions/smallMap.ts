import {defineNativeFunction} from '../registry';

export interface NativeSmallMapUnit {
  x:number;
  y:number;
  affiliation:number;
  flags:number;
  active:boolean;
}

export interface NativeSmallMapPaintHost {
  setInk(mode:number,color:number,secondary:number):void;
  drawRectangle(
    left:number,top:number,right:number,bottom:number,operation:number
  ):void;
}

/**
 * Original 0x44A436 small-map unit overlay.
 *
 * Actor status class +0x0C must be 2. Affiliation +0x05 selects palette
 * 0x2A, 0xAD or 0xAC, falling back to 0xAC outside 0..2. Each minimap token is
 * a five-by-five rectangle. Player tokens with both +0x0D bits 2 and 4 also
 * receive the native 3x3 palette-0x2E marker.
 */
export const nativePaintSmallMapUnits=defineNativeFunction(
  {
    address:'0x0044A436',name:'FUN_0044a436',status:'partial',
    evidence:'docs/native-main/pseudocode/0044a436.c'
  },
  (
    units:readonly NativeSmallMapUnit[],
    originX:number,originY:number,
    host:NativeSmallMapPaintHost
  ):void=>{
    for(const unit of units){
      if(!unit.active)continue;
      const affiliation=unit.affiliation<4?unit.affiliation:0;
      const color=affiliation===0
        ?0x2a
        :affiliation===1?0xad:0xac;
      host.setInk(4,color,0);
      const left=unit.x*6+originX;
      const top=unit.y*6+originY;
      host.drawRectangle(left,top,left+4,top+4,0);
      if(color!==0x2a)continue;
      if((unit.flags&2)!==2||(unit.flags&4)!==4)continue;
      host.setInk(4,0x2e,0);
      host.drawRectangle(left+1,top+1,left+3,top+3,0);
    }
    host.setInk(4,0x1f,0);
  }
);

export interface NativeSmallMapViewportState {
  visible:boolean;
  left:number;
  top:number;
  right:number;
  bottom:number;
}

export interface NativeSmallMapViewportHost {
  drawBorder(
    left:number,top:number,right:number,bottom:number,
    operation:number
  ):void;
}

function readU32(bytes:Uint8Array,offset:number):number{
  if(offset+4>bytes.length){
    throw new RangeError(`Native small-map dword +0x${offset.toString(16)} is missing`);
  }
  return (
    bytes[offset]|(bytes[offset+1]<<8)|
    (bytes[offset+2]<<16)|(bytes[offset+3]<<24)
  )>>>0;
}

/**
 * Original 0x44A6DB viewport-rectangle update. Camera and view dimensions are
 * mapped from six-pixel minimap cells; the previous rectangle is erased
 * before the current one is committed when visible.
 */
export const nativeUpdateSmallMapViewport=defineNativeFunction(
  {
    address:'0x0044A6DB',name:'FUN_0044a6db',status:'partial',
    evidence:'docs/native-main/pseudocode/0044a6db.c'
  },
  (
    view:{bytes:Uint8Array},
    originX:number,originY:number,
    state:NativeSmallMapViewportState,
    host:NativeSmallMapViewportHost
  ):void=>{
    if(state.visible){
      host.drawBorder(
        state.left,state.top,state.right,state.bottom,1
      );
    }
    state.left=Math.trunc((readU32(view.bytes,0x04)*6)/0x30)+originX;
    state.top=Math.trunc((readU32(view.bytes,0x08)*6)/0x30)+originY;
    state.right=state.left-1
      +Math.trunc((readU32(view.bytes,0x14)*6)/0x30);
    state.bottom=state.top-1
      +Math.trunc((readU32(view.bytes,0x18)*6)/0x30);
    host.drawBorder(
      state.left,state.top,state.right,state.bottom,0
    );
    state.visible=true;
  }
);

export interface NativeSmallMapRenderHost
  extends NativeSmallMapPaintHost,NativeSmallMapViewportHost {
  selectSurface(index:number):void;
  setRenderMode(mode:number):void;
  beginLayer():void;
  drawMap(
    x:number,y:number,width:number,height:number
  ):void;
  endLayer():void;
  activateMainWindow():void;
}

/**
 * Original 0x44A88A complete small-map render transaction.
 *
 * The extracted Smlmap bitmap and draw surfaces are host sinks, while surface
 * selection, mode 7, ink values, map cell scaling, unit overlay, viewport
 * update and layer close order match the native function.
 */
export const nativeRenderSmallMap=defineNativeFunction(
  {
    address:'0x0044A88A',name:'FUN_0044a88a',status:'partial',
    evidence:'docs/native-main/pseudocode/0044a88a.c'
  },
  (
    view:{bytes:Uint8Array},
    originX:number,originY:number,
    units:readonly NativeSmallMapUnit[],
    viewport:NativeSmallMapViewportState,
    host:NativeSmallMapRenderHost
  ):void=>{
    const mapWidth=Math.trunc((readU32(view.bytes,0x34)/0x30)*6);
    const mapHeight=Math.trunc((readU32(view.bytes,0x38)/0x30)*6);
    host.selectSurface(3);
    host.setRenderMode(7);
    host.setInk(0,0x12,0);
    host.beginLayer();
    host.drawMap(originX,originY,mapWidth,mapHeight);
    nativePaintSmallMapUnits(units,originX,originY,host);
    viewport.visible=false;
    nativeUpdateSmallMapViewport(
      view,originX,originY,viewport,host
    );
    host.selectSurface(3);
    host.endLayer();
    host.selectSurface(0);
    host.setInk(4,0x12,0);
    host.activateMainWindow();
  }
);
