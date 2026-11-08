import {defineNativeFunction} from '../registry';

export interface NativePaletteLayerState {
  count:number;
  widths:Int32Array;
  heights:Int32Array;
  markA:Uint32Array;
  markB:Uint32Array;
  markC:Uint32Array;
  markD:Uint32Array;
  markE:Uint32Array;
  zeroA:Uint32Array;
  zeroB:Uint32Array;
  four:Uint32Array;
  three:Uint32Array;
  zeroC:Uint32Array;
  zeroD:Uint32Array;
  clipZero:Uint32Array;
  clipHeight:Int32Array;
  clipWidth:Int32Array;
  clipTailZero:Uint32Array;
  secondaryHeight:Int32Array;
  secondaryWidth:Int32Array;
  viewWidth:Int32Array;
  viewHeight:Int32Array;
  pairZeros:Uint32Array;
  currentPalette:number;
  paletteWindow:unknown;
  dword4ba3b8:number;
  dword4ba210:number;
  dword4bc01c:number;
  dword4bc020:number;
  dword4bc024:number;
}

export interface NativePaletteLayerHost {
  setPalette(index:number):void;
  drawPaletteLayer():void;
  showWindow(window:unknown,command:number):void;
}

function checkedArray<T extends Uint32Array|Int32Array>(
  array:T,count:number,name:string
):T{
  if(array.length<count)throw new RangeError(
    `Native palette ${name} array is truncated`
  );
  return array;
}

/**
 * Original 0x47CF49 palette-layer state reset.
 *
 * The eleven native fixed-value arrays, per-layer clipping rectangles,
 * secondary rectangles, widths/heights and 0x200 palette refreshes are
 * preserved in their original per-index order.
 */
export const nativeResetPaletteLayers47cf49=defineNativeFunction(
  {
    address:'0x0047CF49',name:'FUN_0047cf49',
    evidence:'docs/native-main/pseudocode/0047cf49.c'
  },
  (
    state:NativePaletteLayerState,host:NativePaletteLayerHost
  ):void=>{
    const count=state.count>>>0;
    for(const [array,value,name] of [
      [state.markA,0x0f,'markA'],
      [state.markB,0x10,'markB'],
      [state.markC,0x1f,'markC'],
      [state.markD,0x10,'markD'],
      [state.markE,0x1f,'markE'],
      [state.zeroA,0,'zeroA'],
      [state.zeroB,0,'zeroB'],
      [state.four,4,'four'],
      [state.three,3,'three'],
      [state.zeroC,0,'zeroC'],
      [state.zeroD,0,'zeroD']
    ] as const){
      checkedArray(array,count,name).fill(value,0,count);
    }
    checkedArray(state.widths,count,'widths');
    checkedArray(state.heights,count,'heights');
    checkedArray(state.clipZero,count,'clipZero');
    checkedArray(state.clipHeight,count,'clipHeight');
    checkedArray(state.clipWidth,count,'clipWidth');
    checkedArray(state.clipTailZero,count,'clipTailZero');
    checkedArray(state.secondaryHeight,count,'secondaryHeight');
    checkedArray(state.secondaryWidth,count,'secondaryWidth');
    checkedArray(state.viewWidth,count,'viewWidth');
    checkedArray(state.viewHeight,count,'viewHeight');
    checkedArray(state.pairZeros,count*2,'pairZeros');

    for(let index=0;index<count;index++){
      const width=state.widths[index]!;
      const height=state.heights[index]!;
      state.clipZero[index]=0;
      state.clipHeight[index]=height-1;
      state.clipWidth[index]=width-1;
      state.clipTailZero[index]=0;
      state.secondaryHeight[index]=height-1;
      state.secondaryWidth[index]=width-1;
      state.viewWidth[index]=width;
      state.viewHeight[index]=height;
      state.pairZeros[index*2]=0;
      state.pairZeros[index*2+1]=0;
    }
    state.dword4ba3b8=0;
    state.dword4ba210=0;
    state.dword4bc01c=0;
    state.dword4bc020=0;
    state.dword4bc024=0;
    for(let index=0;index<count;index++){
      host.setPalette(index);
      host.drawPaletteLayer();
    }
    host.setPalette(state.currentPalette);
    host.showWindow(state.paletteWindow,5);
  }
);
