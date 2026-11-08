import {defineNativeFunction} from '../registry';
import {
  nativeFillImageWorkArea4265ae,type NativeImageBufferHost
} from './imageBufferOps';
import {
  nativeCopyBytes,nativeResourceViewPointer,
  type NativeResourceView
} from './frameResource';

/** Captured 0x48B9D8 table reconstructed by its exact value ranges. */
export const NATIVE_INPUT_CLASS_TABLE_48B9D8=(()=>{
  const table=new Uint8Array(0x100);
  table.fill(0xff);
  table.fill(1,0,8);
  table.fill(1,16,24);
  table[0xe0]=2;
  table[0xef]=1;
  return table;
})();

/** Original 0x4266ED copy work state to the image view and clear it. */
export const nativeCopyAndClearImageWorkArea4266ed=defineNativeFunction(
  {
    address:'0x004266ED',name:'FUN_004266ed',
    evidence:'docs/native-main/pseudocode/004266ed.c'
  },
  (
    view:NativeResourceView,source:Uint8Array,host:NativeImageBufferHost
  ):void=>{
    const pointer=nativeResourceViewPointerForImage(view,host);
    nativeCopyBytes(source,host.memoryAt(pointer,0x960),0x960);
    nativeFillImageWorkArea4265ae(view,0,host);
  }
);

function nativeResourceViewPointerForImage(
  view:NativeResourceView,host:NativeImageBufferHost
):number{
  return nativeResourceViewPointer(view,200000,0,4);
}

/** Original 0x427F04 first-byte input class map write. */
export const nativeMapInputClass427f04=defineNativeFunction(
  {
    address:'0x00427F04',name:'FUN_00427f04',
    evidence:'docs/native-main/pseudocode/00427f04.c'
  },
  (input:Uint8Array,output:{value:number}):number=>{
    const value=input[0]??0;
    output.value=NATIVE_INPUT_CLASS_TABLE_48B9D8[value]!;
    return value;
  }
);

/** Original 0x427F2E advance an input pointer by the mapped class value. */
export const nativeAdvanceInputClass427f2e=defineNativeFunction(
  {
    address:'0x00427F2E',name:'FUN_00427f2e',
    evidence:'docs/native-main/pseudocode/00427f2e.c'
  },
  (input:Uint8Array):Uint8Array=>{
    const next={value:0};
    nativeMapInputClass427f04(input,next);
    return input.subarray(next.value&0xffff);
  }
);

/** Original 0x427F8E compress 4000 words from bit 1 to bit 0. */
export const nativeCompressWordFlags427f8e=defineNativeFunction(
  {
    address:'0x00427F8E',name:'FUN_00427f8e',
    evidence:'docs/native-main/pseudocode/00427f8e.c'
  },
  (values:Uint16Array):void=>{
    if(values.length<4000){
      throw new RangeError('Native 0x427F8E word table is truncated');
    }
    for(let index=0;index<4000;index++){
      values[index]=(values[index]!&2)>>1;
    }
  }
);

export interface NativeMapOverlayWordHost {
  words:Uint16Array;
  call(address:string,...args:unknown[]):number;
}

export interface NativeMapTileRenderHost {
  words:Uint16Array;
  tileIndices:Uint16Array;
  rowStride:number;
  startX:number;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x427FF2 50x80 map-overlay renderer. Only words with bit 0 or 1
 * visible emit an 8x8 sprite; each row advances by the native row stride.
 */
export const nativeRenderMapOverlay=defineNativeFunction(
  {
    address:'0x00427FF2',
    name:'FUN_00427ff2',
    evidence:
      'docs/native-main/pseudocode/00427ff2.c; exact 50x80 word walk, ' +
      'row stride, index shift and 8x8 sprite blits'
  },
  (host:NativeMapTileRenderHost):void=>{
    if(host.words.length<4000){
      throw new RangeError('Native map-overlay word table is truncated');
    }
    host.call('427e77');
    host.call('427c37');
    host.call('47d281',0,0x28,0x280,0x1b8);
    host.call('47cae3',0);
    host.call('47d1f1',0,0,0);
    let wordIndex=0;
    for(let row=0;row<0x32;row++){
      let tileIndex=row*host.rowStride;
      let x=host.startX;
      const y=(0x28+row*8)&0xffff;
      for(let column=0;column<0x50;column++){
        if((host.words[wordIndex++]!&3)!==0){
          const resource=host.call(
            '47fa40',0x004aab80,(host.tileIndices[tileIndex]??0)<<6,0,4
          );
          host.call('47e09b',x,y,8,8,resource);
        }
        x=(x+8)&0xffff;
        tileIndex++;
      }
    }
    host.call('427a94');
    host.call('47d281',0,0x28,0x280,0x1b8);
  }
);

/**
 * Original 0x428160. It compresses the first 4000 word flags, fills the same
 * entries with 9, then enters the 0x427FF2 map renderer.
 */
export const nativeResetMapOverlayWords=defineNativeFunction(
  {
    address:'0x00428160',
    name:'FUN_00428160',
    evidence:'docs/native-main/pseudocode/00428160.c'
  },
  (host:NativeMapOverlayWordHost):void=>{
    nativeCompressWordFlags427f8e(host.words);
    for(let index=0;index<4000;index++)host.words[index]=9;
    host.call('427ff2',host.words);
  }
);

/**
 * Original 0x4281B3. The native enter/render/leave calls run in order.
 */
export const nativeRebuildMapOverlay=defineNativeFunction(
  {
    address:'0x004281B3',
    name:'FUN_004281b3',
    evidence:'docs/native-main/pseudocode/004281b3.c'
  },
  (host:NativeMapOverlayWordHost):void=>{
    host.call('41e5db');
    nativeResetMapOverlayWords(host);
    host.call('41e5f6');
  }
);

/**
 * Original 0x428B11. It rebuilds the map overlay and then calls the 0x41E405
 * effect-layer finalizer before returning zero.
 */
export const nativeRebuildMapAfterEffect=defineNativeFunction(
  {
    address:'0x00428B11',
    name:'FUN_00428b11',
    evidence:'docs/native-main/pseudocode/00428b11.c'
  },
  (host:NativeMapOverlayWordHost):number=>{
    nativeRebuildMapOverlay(host);
    host.call('41e405');
    return 0;
  }
);

/** Original 0x4284C5 allocate the first clear bit in a dword. */
export const nativeAllocateFlagBit4284c5=defineNativeFunction(
  {
    address:'0x004284C5',name:'FUN_004284c5',
    evidence:'docs/native-main/pseudocode/004284c5.c'
  },
  (state:{value:number}):number=>{
    let bit=0;
    while(bit<0x20&&(state.value&(1<<bit))!==0)bit++;
    if(bit===0x20)return 0xffff;
    const mask=(1<<bit)>>>0;
    state.value=(state.value|mask)>>>0;
    // Native returns CONCAT22(mask >> 16, bit). Callers consume the low word,
    // but the registered function keeps the complete return contract.
    return ((((mask>>>16)&0xffff)<<16)|bit)>>>0;
  }
);

/** Original 0x42852F clear a flag bit below 32. */
export const nativeReleaseFlagBit42852f=defineNativeFunction(
  {
    address:'0x0042852F',name:'FUN_0042852f',
    evidence:'docs/native-main/pseudocode/0042852f.c'
  },
  (state:{value:number},bit:number):void=>{
    if((bit&0xffff)<0x20){
      state.value=(state.value&~(1<<(bit&0x1f)))>>>0;
    }
  }
);
