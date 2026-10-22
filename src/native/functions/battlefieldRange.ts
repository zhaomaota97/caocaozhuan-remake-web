import {defineNativeFunction} from '../registry';

export const NATIVE_BATTLEFIELD_RANGE_CELLS=0x640;
export const NATIVE_RANGE_TILE_SIZE=0x30;

export interface NativeBattlefieldRangeBuffer {
  bytes:Uint8Array;
  width:number;
  height:number;
}

export interface NativeStrategyCursorInput extends NativeBattlefieldRangeBuffer {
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
    status:'partial',
    evidence:'docs/native-main/pseudocode/004539dc.c'
  },
  (input:NativeStrategyCursorInput):void=>{
    requireRangeBuffer(input);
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
  size:number;
  paletteIndex:number;
}

/**
 * Original 0x451DBD alternating-pixel mask. The native function caches this
 * 0x900-byte mask after clearing it and writes the palette byte at every
 * position whose x/y parity matches.
 */
export const nativeRangeHatchMask=defineNativeFunction(
  {
    address:'0x00451DBD',
    name:'FUN_00451dbd',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00451dbd.c'
  },
  (input:NativeRangeHatchMaskInput):Uint8Array=>{
    const size=input.size;
    if(size<=0||size*size>0x900)throw new RangeError('Native range hatch is oversized');
    const mask=new Uint8Array(size*size);
    for(let y=0;y<size;y++){
      for(let x=0;x<size;x++){
        if(y%2===x%2)mask[y*size+x]=input.paletteIndex&255;
      }
    }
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
 * Range-layer branches from original 0x45218F. Strategy selection uses the
 * 0x28 hatch while the movement-enabled branch draws its 0x3C/0x5A hatch and
 * then the Mark 0x0CC0 attack cursor. The native test at control-object
 * +0x64/+0x68 selects the no-movement branch only when both dwords are zero;
 * +0x64 alone selects 0x3C, while the +0x68 manual branch selects 0x5A.
 */
export const nativeBattleCellOverlayLayers=defineNativeFunction(
  {
    address:'0x0045218F',
    name:'FUN_0045218f',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045218f.c'
  },
  (input:NativeBattleCellOverlayInput):NativeBattleCellOverlayLayer[]=>{
    if(input.movementContext0x64===0&&input.manualMovement0x68===0){
      return input.attackKind==='strategy'
        &&input.attackCell!==0xff&&input.attackCell!==0
        ?[{kind:'strategy-hatch',paletteIndex:0x28}]:[];
    }
    const layers:NativeBattleCellOverlayLayer[]=[];
    if(input.movementCell!==0xff){
      layers.push({
        kind:'movement-hatch',
        paletteIndex:((input.movementContext0x64!==0?0xe2:0)+0x5a)&0xff
      });
    }
    if(input.attackKind==='attack'
      &&input.attackCell!==0xff&&input.attackCell!==0){
      layers.push({kind:'attack-mark',resourceOffset:0x0cc0});
    }
    return layers;
  }
);
