import {defineNativeFunction} from '../registry';

/**
 * Original 0x430948 checkerboard mask update.
 */
export const nativeApplyCheckerboardMask430948=defineNativeFunction(
  {
    address:'0x00430948',name:'FUN_00430948',
    evidence:'docs/native-main/pseudocode/00430948.c'
  },
  (
    pixels:Uint8Array,widthValue:number,heightValue:number,
    clearValue:number,setValue:number
  ):void=>{
    const width=widthValue>>>0;
    const height=heightValue>>>0;
    if(width*height>pixels.length){
      throw new RangeError('Native checkerboard buffer is truncated');
    }
    for(let y=0;y<height;y++){
      for(let x=0;x<width;x++){
        if((x&1)!==(y&1))continue;
        const offset=y*width+x;
        pixels[offset]=clearValue===0
          ?(pixels[offset]===0?0:setValue)
          :0;
      }
    }
  }
);

export interface NativeBattleOpeningState {
  bytes:Uint8Array;
  interruptFlag:number;
}

/** Original 0x43327A opening battle-record reset. */
export const nativeResetBattleOpening43327a=defineNativeFunction(
  {
    address:'0x0043327A',name:'FUN_0043327a',
    evidence:'docs/native-main/pseudocode/0043327a.c'
  },
  (state:NativeBattleOpeningState):void=>{
    if(state.bytes.length<0x6c){
      throw new RangeError('Native battle-opening record is truncated');
    }
    state.interruptFlag=0;
    const view=new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    );
    for(let index=0;index<8;index++){
      view.setInt32(index*0x0c,0xffff,true);
      view.setInt32(index*0x0c+4,0,true);
      view.setInt32(index*0x0c+8,0,true);
    }
    view.setInt32(0x60,8,true);
    view.setInt32(0x64,0x170,true);
    view.setInt32(0x68,1,true);
  }
);

export interface NativeBattleOpeningHost {
  call(address:string,...args:unknown[]):number;
}

/** Original 0x433310 opening reset and actor presentation refresh. */
export const nativeBeginBattleOpening433310=defineNativeFunction(
  {
    address:'0x00433310',name:'FUN_00433310',
    evidence:
      'docs/native-main/pseudocode/00433310.c; exact reset, 0x40BC37/' +
      '0x40BBA8 refresh order and interrupt return'
  },
  (
    state:NativeBattleOpeningState,host:NativeBattleOpeningHost
  ):number=>{
    nativeResetBattleOpening43327a(state);
    host.call('40bc37');
    host.call('40bba8');
    return state.interruptFlag;
  }
);
