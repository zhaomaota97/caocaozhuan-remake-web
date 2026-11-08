import {defineNativeFunction} from '../registry';

export const NATIVE_BATTLEFIELD_RANGE_CELLS=0x640;
export const NATIVE_RANGE_TILE_SIZE=0x30;

export interface NativeBattlefieldRangeBuffer {
  bytes:Uint8Array;
  width:number;
  height:number;
}

export interface NativeStrategyCursorInput extends NativeBattlefieldRangeBuffer {
  viewBytes:Uint8Array;
  mode:number;
  origin:number;
  includeOrigin:boolean;
}

function requireRangeBuffer(input:NativeBattlefieldRangeBuffer):void{
  const required=input.width*input.height;
  if(input.width<=0||input.height<=0
    ||input.width*input.height>NATIVE_BATTLEFIELD_RANGE_CELLS){
    throw new RangeError(
      `Native battlefield range ${input.width}x${input.height} exceeds 0x640 cells`
    );
  }
  if(input.bytes.length<NATIVE_BATTLEFIELD_RANGE_CELLS
    ||input.bytes.length<required){
    throw new RangeError('Native battlefield range buffer is truncated');
  }
}

/**
 * Original 0x453840 range-cell writer. Native clipping treats both
 * coordinates as unsigned bytes and writes one to DAT_004AF4A8.
 */
export const nativeWriteRangeCursorCell=defineNativeFunction(
  {
    address:'0x00453840',
    name:'FUN_00453840',
    evidence:'docs/native-main/pseudocode/00453840.c'
  },
  (input:NativeBattlefieldRangeBuffer,x:number,y:number):boolean=>{
    requireRangeBuffer(input);
    const cellX=x&255,cellY=y&255;
    if(cellX>=input.width||cellY>=input.height)return false;
    input.bytes[cellY*input.width+cellX]=1;
    return true;
  }
);

/** DAT_0048DF68 cardinal direction offsets used by 0x4359F5. */
const NATIVE_CARDINAL_OFFSETS=[[0,-1],[1,0],[0,1],[-1,0]] as const;

/** Diagonal direction offsets selected by native indices four through seven. */
const NATIVE_DIAGONAL_OFFSETS=[[1,-1],[1,1],[-1,1],[-1,-1]] as const;

/**
 * Original 0x45389F cardinal-neighbour writer. It expands the packed origin
 * at range-state +0x1B86 through native directions zero through three.
 */
export const nativeWriteCardinalRangeCursor=defineNativeFunction(
  {
    address:'0x0045389F',
    name:'FUN_0045389f',
    evidence:'docs/native-main/pseudocode/0045389f.c'
  },
  (input:NativeStrategyCursorInput):void=>{
    const x=input.origin&255,y=(input.origin>>>8)&255;
    for(const [dx,dy] of NATIVE_CARDINAL_OFFSETS){
      nativeWriteRangeCursorCell(input,x+dx,y+dy);
    }
  }
);

/**
 * Original 0x453913 diagonal-neighbour writer. Native table entries at
 * DAT_0048E250 select the four diagonal directions.
 */
export const nativeWriteDiagonalRangeCursor=defineNativeFunction(
  {
    address:'0x00453913',
    name:'FUN_00453913',
    evidence:'docs/native-main/pseudocode/00453913.c'
  },
  (input:NativeStrategyCursorInput):void=>{
    const x=input.origin&255,y=(input.origin>>>8)&255;
    for(const [dx,dy] of NATIVE_DIAGONAL_OFFSETS){
      nativeWriteRangeCursorCell(input,x+dx,y+dy);
    }
  }
);

/** Original 0x453978 whole-map writer. */
export const nativeWriteWholeRangeCursor=defineNativeFunction(
  {
    address:'0x00453978',
    name:'FUN_00453978',
    evidence:'docs/native-main/pseudocode/00453978.c'
  },
  (input:NativeBattlefieldRangeBuffer):void=>{
    requireRangeBuffer(input);
    for(let y=0;y<input.height;y++){
      for(let x=0;x<input.width;x++)nativeWriteRangeCursorCell(input,x,y);
    }
  }
);

function writeEdgeSpans(
  input:NativeStrategyCursorInput,radius:number
):void{
  const x=input.origin&255,y=(input.origin>>>8)&255;
  for(let offset=0;offset<3;offset++){
    nativeWriteRangeCursorCell(input,x-1+offset,y-radius);
    nativeWriteRangeCursorCell(input,x-1+offset,y+radius);
    nativeWriteRangeCursorCell(input,x-radius,y-1+offset);
    nativeWriteRangeCursorCell(input,x+radius,y-1+offset);
  }
}

function writeManhattanRing(
  input:NativeStrategyCursorInput,radius:number
):void{
  const x=input.origin&255,y=(input.origin>>>8)&255;
  for(let dy=-radius;dy<=radius;dy++){
    for(let dx=-radius;dx<=radius;dx++){
      if(radius-Math.abs(dy)===Math.abs(dx)){
        nativeWriteRangeCursorCell(input,x+dx,y+dy);
      }
    }
  }
}

/**
 * Original 0x452898 strategy cursor mask selector. Every switch arm and its
 * write order follow the Ghidra branch; shape eleven is intentionally absent.
 */
export const nativeFillStrategyCursor=defineNativeFunction(
  {
    address:'0x00452898',
    name:'FUN_00452898',
    evidence:'docs/native-main/pseudocode/00452898.c'
  },
  (input:NativeStrategyCursorInput):void=>{
    requireRangeBuffer(input);
    const x=input.origin&255,y=(input.origin>>>8)&255;
    if(input.includeOrigin)nativeWriteRangeCursorCell(input,x,y);
    const mode=input.mode&255;
    switch(mode){
      case 0:
        nativeWriteCardinalRangeCursor(input);
        break;
      case 1:
        nativeWriteCardinalRangeCursor(input);
        nativeWriteDiagonalRangeCursor(input);
        break;
      case 2:
        nativeWriteDiagonalRangeCursor(input);
        nativeWriteRangeCursorCell(input,x-2,y);
        nativeWriteRangeCursorCell(input,x+2,y);
        nativeWriteRangeCursorCell(input,x,y-2);
        nativeWriteRangeCursorCell(input,x,y+2);
        break;
      case 3:
        nativeWriteDiagonalRangeCursor(input);
        writeEdgeSpans(input,2);
        nativeWriteRangeCursorCell(input,x-3,y);
        nativeWriteRangeCursorCell(input,x+3,y);
        nativeWriteRangeCursorCell(input,x,y-3);
        nativeWriteRangeCursorCell(input,x,y+3);
        break;
      case 4:
        nativeWriteDiagonalRangeCursor(input);
        writeEdgeSpans(input,2);
        writeEdgeSpans(input,3);
        nativeWriteRangeCursorCell(input,x-2,y-2);
        nativeWriteRangeCursorCell(input,x+2,y+2);
        nativeWriteRangeCursorCell(input,x+2,y-2);
        nativeWriteRangeCursorCell(input,x-2,y+2);
        nativeWriteRangeCursorCell(input,x-4,y);
        nativeWriteRangeCursorCell(input,x+4,y);
        nativeWriteRangeCursorCell(input,x,y-4);
        nativeWriteRangeCursorCell(input,x,y+4);
        break;
      case 5:
        nativeWriteCardinalRangeCursor(input);
        nativeWriteRangeCursorCell(input,x-2,y);
        nativeWriteRangeCursorCell(input,x+2,y);
        nativeWriteRangeCursorCell(input,x,y-2);
        nativeWriteRangeCursorCell(input,x,y+2);
        break;
      case 6:
        nativeWriteCardinalRangeCursor(input);
        nativeWriteDiagonalRangeCursor(input);
        nativeWriteRangeCursorCell(input,x-2,y);
        nativeWriteRangeCursorCell(input,x+2,y);
        nativeWriteRangeCursorCell(input,x,y-2);
        nativeWriteRangeCursorCell(input,x,y+2);
        break;
      case 7:
        writeManhattanRing(input,4);
        break;
      case 8:
        writeManhattanRing(input,4);
        writeManhattanRing(input,5);
        break;
      case 9:
        nativeWriteRangeCursorCell(input,x-2,y);
        nativeWriteRangeCursorCell(input,x+2,y);
        nativeWriteRangeCursorCell(input,x,y-2);
        nativeWriteRangeCursorCell(input,x,y+2);
        break;
      case 10:
        nativeWriteWholeRangeCursor(input);
        break;
      case 12:
        nativeWriteCardinalRangeCursor(input);
        nativeWriteDiagonalRangeCursor(input);
        writeEdgeSpans(input,2);
        nativeWriteRangeCursorCell(input,x-3,y);
        nativeWriteRangeCursorCell(input,x+3,y);
        nativeWriteRangeCursorCell(input,x,y-3);
        nativeWriteRangeCursorCell(input,x,y+3);
        break;
      case 13:
        nativeWriteCardinalRangeCursor(input);
        nativeWriteDiagonalRangeCursor(input);
        writeEdgeSpans(input,2);
        writeEdgeSpans(input,3);
        nativeWriteRangeCursorCell(input,x-2,y-2);
        nativeWriteRangeCursorCell(input,x+2,y+2);
        nativeWriteRangeCursorCell(input,x+2,y-2);
        nativeWriteRangeCursorCell(input,x-2,y+2);
        nativeWriteRangeCursorCell(input,x-4,y);
        nativeWriteRangeCursorCell(input,x+4,y);
        nativeWriteRangeCursorCell(input,x,y-4);
        nativeWriteRangeCursorCell(input,x,y+4);
        break;
      case 14:
        for(let offset=0;offset<3;offset++){
          nativeWriteRangeCursorCell(input,x-3,y-1+offset);
          nativeWriteRangeCursorCell(input,x+3,y-1+offset);
          nativeWriteRangeCursorCell(input,x-1+offset,y-3);
          nativeWriteRangeCursorCell(input,x-1+offset,y+3);
        }
        break;
      case 15:
        for(let offset=0;offset<5;offset++){
          nativeWriteRangeCursorCell(input,x-2+offset,y-3);
          nativeWriteRangeCursorCell(input,x-2+offset,y+3);
          nativeWriteRangeCursorCell(input,x-3,y-2+offset);
          nativeWriteRangeCursorCell(input,x+3,y-2+offset);
        }
        break;
      default:
        break;
    }
  }
);

/**
 * Original 0x4539DC range-cursor record setup. It clears all 0x640 cells,
 * stores mode and packed origin, then calls 0x452898 unless mode is 0xFF.
 */
export const nativePrepareStrategyCursor=defineNativeFunction(
  {
    address:'0x004539DC',
    name:'FUN_004539dc',
    evidence:'docs/native-main/pseudocode/004539dc.c'
  },
  (input:NativeStrategyCursorInput):void=>{
    requireRangeBuffer(input);
    if(input.viewBytes.length<0x1b88){
      throw new RangeError('Native battlefield range view is truncated');
    }
    input.viewBytes[0x1b85]=input.mode&0xff;
    input.viewBytes[0x1b86]=input.origin&0xff;
    input.viewBytes[0x1b87]=(input.origin>>>8)&0xff;
    input.bytes.fill(0,0,NATIVE_BATTLEFIELD_RANGE_CELLS);
    if((input.mode&255)!==0xff)nativeFillStrategyCursor(input);
  }
);

export interface NativeRangeCursorMembershipInput
  extends NativeBattlefieldRangeBuffer {
  mode:number;
  origin:number;
  x:number;
  y:number;
}

/**
 * Original 0x451ECD cursor-membership predicate. It keeps the native mode
 * one/two/three rectangle branches and the one-cell fallback byte-for-byte.
 */
export const nativeRangeCursorContains=defineNativeFunction(
  {
    address:'0x00451ECD',
    name:'FUN_00451ecd',
    evidence:'docs/native-main/pseudocode/00451ecd.c'
  },
  (input:NativeRangeCursorMembershipInput):boolean=>{
    const x=input.x&255,y=input.y&255;
    const originX=input.origin&255,originY=(input.origin>>>8)&255;
    const mode=input.mode&255;
    if(mode===1){
      return (x===originX&&originY-1<=y&&y<=originY+1)
        ||(y===originY&&originX-1<=x&&x<=originX+1);
    }
    if(mode===2){
      return originY-1<=y&&y<=originY+1
        &&originX-1<=x&&x<=originX+1;
    }
    if(mode===3){
      return (x===originX&&originY-2<=y&&y<=originY+2)
        ||(y===originY&&originX-2<=x&&x<=originX+2)
        ||(originY-1<=y&&y<=originY+1
          &&originX-1<=x&&x<=originX+1);
    }
    return x===originX&&y===originY;
  }
);

export interface NativeRangeHatchMaskInput {
  viewBytes:Uint8Array;
  paletteIndex:number;
  destination:Uint8Array;
  destinationY:number;
  host:{
    call(address:string,...args:unknown[]):unknown;
  };
}

/**
 * Original 0x451DBD alternating-pixel mask and surface draw. The fixed
 * 0x900-byte mask at +0x126F is rebuilt only when palette byte +0x6E changes;
 * the drawing-parameter and surface-blit calls remain in native order.
 */
export const nativeRangeHatchMask=defineNativeFunction(
  {
    address:'0x00451DBD',
    name:'FUN_00451dbd',
    evidence:
      'docs/native-main/pseudocode/00451dbd.c; the destination surface ' +
      'and drawing calls are host sinks'
  },
  (input:NativeRangeHatchMaskInput):Uint8Array=>{
    if(input.viewBytes.length<0x1b6f){
      throw new RangeError('Native battlefield range view is truncated');
    }
    const paletteIndex=input.paletteIndex&0xff;
    if(input.viewBytes[0x6e]!==paletteIndex){
      input.viewBytes[0x6e]=paletteIndex;
      input.viewBytes.fill(0,0x126f,0x1b6f);
      for(let y=0;y<0x30;y++){
        for(let x=0;x<0x30;x++){
          if(y%2===x%2){
            input.viewBytes[0x126f+y*0x30+x]=paletteIndex;
          }
        }
      }
    }
    const mask=input.viewBytes.subarray(0x126f,0x1b6f);
    input.host.call('47d1f1',4,0x1f,0);
    input.host.call(
      '47e09b',input.destination,input.destinationY,0x30,0x30,mask
    );
    return mask;
  }
);

/**
 * Original 0x452744 marker resource selector. Kinds zero through two use
 * the animation phase low bits to select their native Mark.e5 frames; kind
 * three always selects the selected-cell cursor. Other kinds return without
 * drawing in the original switch.
 */
export const nativeBattleMarkerResourceOffset=defineNativeFunction(
  {
    address:'0x00452744',
    name:'FUN_00452744',
    evidence:'docs/native-main/pseudocode/00452744.c'
  },
  (kind:number,phase:number):number|undefined=>{
    const animationPhase=phase&0xff;
    switch(kind&0xff){
      case 0:return 0x8bc0+(animationPhase&3)*0x900;
      case 1:return 0xafc0+(animationPhase&1)*0x900;
      case 2:return 0x1b5e0+(animationPhase&1)*0x900;
      case 3:return 0x1ec0;
      default:return undefined;
    }
  }
);

export interface NativeBattlefieldRangeViewState {
  bytes:Uint8Array;
}

function requireBattlefieldRangeView(
  state:NativeBattlefieldRangeViewState,length=0x1b86
):DataView{
  if(state.bytes.length<length){
    throw new RangeError('Native battlefield range view is truncated');
  }
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  );
}

/**
 * Original 0x451AB5 battlefield range-view initializer. The caller's existing
 * client limits at +0x2C/+0x30 constrain the visible width and the +0x38
 * capture offset constrains the height. All other fields are reset in the
 * same order as the original function.
 */
export const nativeInitializeBattlefieldRangeView=defineNativeFunction(
  {
    address:'0x00451AB5',
    name:'FUN_00451ab5',
    evidence:'docs/native-main/pseudocode/00451ab5.c'
  },
  (
    state:NativeBattlefieldRangeViewState,x:number,y:number,
    width:number,height:number,mapWidth:number,mapHeight:number
  ):void=>{
    const view=requireBattlefieldRangeView(state);
    view.setInt32(0x3c,x,true);
    view.setInt32(0x40,y,true);
    view.setInt32(0x14,width,true);
    view.setInt32(0x18,height,true);
    view.setInt32(0x04,0,true);
    view.setInt32(0x08,0,true);
    view.setInt32(0x48,0,true);
    view.setInt32(0x4c,0,true);
    view.setInt32(0x50,0,true);
    view.setUint8(0x54,0xff);
    view.setUint8(0x55,0xff);
    view.setInt32(0x58,0xffff,true);
    view.setInt32(0x5c,0xffff,true);
    view.setUint8(0x60,0);
    view.setUint8(0x61,0);
    view.setInt32(0x00,1,true);
    view.setInt32(0x64,0,true);
    view.setInt32(0x68,0,true);
    view.setUint8(0x6c,0xff);
    view.setUint8(0x6d,0xff);
    view.setUint8(0x6e,0xff);
    view.setInt32(0x34,mapWidth*NATIVE_RANGE_TILE_SIZE,true);
    view.setInt32(0x38,mapHeight*NATIVE_RANGE_TILE_SIZE,true);
    view.setInt32(
      0x24,Math.min(view.getInt32(0x2c,true),view.getInt32(0x34,true)),true
    );
    view.setInt32(
      0x28,
      Math.min(
        view.getInt32(0x30,true),
        view.getInt32(0x38,true)+0x38
      ),
      true
    );
    view.setUint8(0x1b85,0xff);
  }
);

/**
 * Original 0x451CEA overlay-mask constructor. A zero palette byte is replaced
 * by 0x1F before the alternating 48x48 mask is written at +0x96F.
 */
export const nativeSetBattlefieldOverlayMask=defineNativeFunction(
  {
    address:'0x00451CEA',
    name:'FUN_00451cea',
    evidence:'docs/native-main/pseudocode/00451cea.c'
  },
  (state:NativeBattlefieldRangeViewState,paletteIndex:number):void=>{
    requireBattlefieldRangeView(state,0x126f);
    const requested=paletteIndex&0xff;
    state.bytes[0x6d]=requested;
    const ink=requested===0?0x1f:requested;
    for(let y=0;y<NATIVE_RANGE_TILE_SIZE;y++){
      for(let x=0;x<NATIVE_RANGE_TILE_SIZE;x++){
        state.bytes[0x96f+y*NATIVE_RANGE_TILE_SIZE+x]=
          ((x+y)&1)===0?ink:0;
      }
    }
  }
);

/**
 * Original 0x453B6D exclusion-rectangle predicate. The function first requires
 * the viewport-enabled dword at +0x50, then tests the cell against the native
 * 0x453C17 rectangle at +0x44..+0x47. 0x45218F draws only when this returns
 * zero, so a match removes the cell from the range pass rather than selecting
 * it.
 */
export const nativeBattlefieldCellVisible=defineNativeFunction(
  {
    address:'0x00453B6D',
    name:'FUN_00453b6d',
    evidence:'docs/native-main/pseudocode/00453b6d.c'
  },
  (state:NativeBattlefieldRangeViewState,x:number,y:number):boolean=>{
    const view=requireBattlefieldRangeView(state,0x51);
    if(view.getInt32(0x50,true)===0)return false;
    const cellX=Math.trunc(x/NATIVE_RANGE_TILE_SIZE)&0xff;
    const cellY=Math.trunc(y/NATIVE_RANGE_TILE_SIZE)&0xff;
    const left=state.bytes[0x44]!;
    const top=state.bytes[0x45]!;
    return left<=cellX&&cellX<left+state.bytes[0x46]!
      &&top<=cellY&&cellY<top+state.bytes[0x47]!;
  }
);

export interface NativeBattlefieldCursorUpdateHost {
  drawRegion(x:number,y:number,width:number,height:number):void;
}

function nativeSubtractFloor(value:number,subtract:number):number{
  const first=value&0xff,second=subtract&0xff;
  return second<first?first-second:0;
}

/**
 * Original 0x4544D3 hover-cell update. The world cell is converted through
 * the camera fields, rejected outside the native viewport, written to
 * +0x54/+0x55, then the +0x61 zoom mode selects a 1/3/5-cell redraw.
 */
export const nativeUpdateBattlefieldCursorCell=defineNativeFunction(
  {
    address:'0x004544D3',
    name:'FUN_004544d3',
    evidence:'docs/native-main/pseudocode/004544d3.c'
  },
  (
    state:NativeBattlefieldRangeViewState,cell:{x:number;y:number},
    host:NativeBattlefieldCursorUpdateHost
  ):boolean=>{
    const view=requireBattlefieldRangeView(state,0x62);
    let x=(cell.x&0xff)-Math.trunc(view.getInt32(0x04,true)/NATIVE_RANGE_TILE_SIZE);
    let y=(cell.y&0xff)-Math.trunc(view.getInt32(0x08,true)/NATIVE_RANGE_TILE_SIZE);
    if(x<0||Math.trunc(view.getInt32(0x14,true)/NATIVE_RANGE_TILE_SIZE)<=x
      ||y<0||Math.trunc(view.getInt32(0x18,true)/NATIVE_RANGE_TILE_SIZE)<=y)return false;
    state.bytes[0x54]=x;
    state.bytes[0x55]=y;
    const mode=state.bytes[0x61]!;
    let width=1,height=1;
    if(mode!==0&&mode<3){
      x=nativeSubtractFloor(x,1);
      y=nativeSubtractFloor(y,1);
      width=3;height=3;
    }else if(mode===3){
      x=nativeSubtractFloor(x,2);
      y=nativeSubtractFloor(y,2);
      width=5;height=5;
    }
    host.drawRegion(x,y,width,height);
    return true;
  }
);

/**
 * Original 0x453EA8 effect-state mirror. The preparation callback precedes
 * copying the object's +0x18/+0x1C dwords into battlefield +0x1B70/+0x1B74.
 */
export const nativeMirrorBattlefieldEffectState=defineNativeFunction(
  {
    address:'0x00453EA8',
    name:'FUN_00453ea8',
    evidence:
      'docs/native-main/pseudocode/00453ea8.c; ' +
      'calls 0x425BC2, 0x425C26 and 0x425C37 before writing +0x1B70/+0x1B74'
  },
  (
    state:NativeBattlefieldRangeViewState,effect:{bytes:Uint8Array},
    prepare:()=>void
  ):void=>{
    const view=requireBattlefieldRangeView(state,0x1b78);
    if(effect.bytes.length<0x20){
      throw new RangeError('Native effect state is truncated');
    }
    const source=new DataView(
      effect.bytes.buffer,effect.bytes.byteOffset,effect.bytes.byteLength
    );
    prepare();
    view.setUint32(0x1b70,source.getUint32(0x18,true),true);
    view.setUint32(0x1b74,source.getUint32(0x1c,true),true);
  }
);

export interface NativeBattlefieldRangeSelectionInput {
  view:NativeBattlefieldRangeViewState;
  cursor:Uint8Array;
  actor?:{x:number;y:number};
  mapWidth:number;
  mapHeight:number;
}

/**
 * Original 0x453A40 range-selection reset. It clears all 0x640 cursor cells,
 * toggles view field +0x1B85, and marks an in-bounds selected actor cell.
 */
export const nativeResetBattlefieldRangeSelection=defineNativeFunction(
  {
    address:'0x00453A40',
    name:'FUN_00453a40',
    evidence:'docs/native-main/pseudocode/00453a40.c'
  },
  (input:NativeBattlefieldRangeSelectionInput,actorSlot:number):void=>{
    const view=requireBattlefieldRangeView(input.view);
    if(input.cursor.length<NATIVE_BATTLEFIELD_RANGE_CELLS){
      throw new RangeError('Native battlefield range buffer is truncated');
    }
    if(input.mapWidth<=0||input.mapHeight<=0
      ||input.mapWidth*input.mapHeight>NATIVE_BATTLEFIELD_RANGE_CELLS){
      throw new RangeError('Native battlefield dimensions exceed range buffer');
    }
    input.cursor.fill(0,0,NATIVE_BATTLEFIELD_RANGE_CELLS);
    if((actorSlot&0xff)===0xff){
      view.setUint8(0x1b85,0xff);
      return;
    }
    view.setUint8(0x1b85,0);
    if(!input.actor)throw new RangeError('Native selected actor is missing');
    const x=input.actor.x&0xff,y=input.actor.y&0xff;
    if(x<input.mapWidth&&y<input.mapHeight){
      input.cursor[y*input.mapWidth+x]=1;
    }
  }
);

export type NativeBattleCellOverlayLayer=
  |{kind:'movement-hatch';paletteIndex:number}
  |{kind:'attack-mark';resourceOffset:0x0cc0}
  |{kind:'strategy-hatch';paletteIndex:0x28};

export interface NativeBattleCellOverlayInput {
  movementCell:number;
  movementContext0x64:number;
  manualMovement0x68:number;
  attackCell:number;
  attackKind:'move'|'attack'|'strategy';
}

/**
 * Range-layer branches from original 0x45218F. Strategy and post-menu attack
 * targeting use the 0x28 hatch when control-object +0x64/+0x68 are both zero.
 * The movement-enabled branch draws its 0x3C/0x5A hatch and then the Mark
 * 0x0CC0 attack cursor; +0x64 alone selects 0x3C while +0x68 selects 0x5A.
 */
export const nativeBattleCellOverlayLayers=defineNativeFunction(
  {
    address:'0x0045218F',
    name:'FUN_0045218f',
    evidence:
      'docs/native-main/pseudocode/0045218f.c; indexed map/cursor buffers and ' +
      'final raster operations are supplied by the host'
  },
  (input:NativeBattleCellOverlayInput):NativeBattleCellOverlayLayer[]=>{
    if(input.movementContext0x64===0&&input.manualMovement0x68===0){
      return input.attackCell!==0xff&&input.attackCell!==0
        ?[{kind:'strategy-hatch',paletteIndex:0x28}]:[];
    }
    const layers:NativeBattleCellOverlayLayer[]=[];
    if(input.movementCell!==0xff){
      layers.push({
        kind:'movement-hatch',
        paletteIndex:((input.movementContext0x64!==0?0xe2:0)+0x5a)&0xff
      });
    }
    if(input.attackCell!==0xff&&input.attackCell!==0){
      layers.push({kind:'attack-mark',resourceOffset:0x0cc0});
    }
    return layers;
  }
);
