import {defineNativeFunction} from '../registry';
import {
  nativeRecordPointerIndex,
  nativeIndexEqualsZero
} from './miscNativeFunctions';
import {
  nativeSetMaskedWord28
} from './recordLeaves';
import {
  nativeSetUiTerrainPointer,nativeUiSetWord02,nativeUiSetWord04,
  nativeUiSetWord06,nativeUiSetWord08,nativeUiSetWord0a,
  nativeUiSetWord0c,nativeUiSetWord0e,nativeUiSetWord16,
  nativeUiSetWord18,nativeUiSetWord1a,nativeUiSetWord1e,
  nativeUiSetWord22,nativeUiSetWord2c,nativeUiSetWord2e,
  nativeUiSetWord30,nativeUiSetWord3c,nativeUnitSetFirstWord,
  nativeRosterIdentityMask,
  type NativeRecord
} from './recordFields';

function short(value:number):number{
  return (value<<16)>>16;
}

const NATIVE_EFFECT_OFFSET_Y_48B8B0=Int16Array.from([
  -1,0,1,0,0,-1,1,0
]);
const NATIVE_EFFECT_OFFSET_X_48B8C0=Int16Array.from([
  0,1,0,-1,0,-1,1,0
]);

export interface NativeEffectBoundsHost {
  dimension(kind:number):number;
}

/** Original 0x4281C7 effect footprint bounds and adjusted position. */
export const nativeAdjustEffectBounds4281c7=defineNativeFunction(
  {
    address:'0x004281C7',name:'FUN_004281c7',
    evidence:'docs/native-main/pseudocode/004281c7.c'
  },
  (
    position:{x:number;y:number},width:number,height:number,
    direction:number,host:NativeEffectBoundsHost
  ):0|1=>{
    const index=direction&0xffff;
    const span=short(height-1);
    const adjustedY=short(
      (position.y&0xffff)
      +NATIVE_EFFECT_OFFSET_Y_48B8B0[index]!-span
    );
    const adjustedX=short(
      (position.x&0xffff)+NATIVE_EFFECT_OFFSET_X_48B8C0[index]!
    );
    const endX=short(adjustedX+short(width-1));
    const bottomY=short(adjustedY-span);
    if(
      adjustedX<0||adjustedX>=host.dimension(2)
      ||endX<0||endX>=host.dimension(2)
      ||adjustedY<0||adjustedY>=host.dimension(4)
      ||bottomY<0||bottomY>=host.dimension(4)
    )return 0;
    position.x=adjustedX;
    position.y=adjustedY+span;
    return 1;
  }
);

export interface NativeEffectRecordHost {
  recordAddress(record:NativeRecord):number;
  terrainTable:Uint8Array;
}

export interface NativeEffectSelection {
  effectIndex:number;
}

/** Original 0x428C1E effect record field initialization sequence. */
export const nativeInitializeEffectRecord428c1e=defineNativeFunction(
  {
    address:'0x00428C1E',name:'FUN_00428c1e',
    evidence:'docs/native-main/pseudocode/00428c1e.c'
  },
  (
    identity:number,first:number,second:number,third:number,fourth:number,
    fifth:number,sixth:number,seventh:number,eighth:number,
    record:NativeRecord,state:NativeEffectSelection,
    host:NativeEffectRecordHost
  ):number=>{
    let mask=1;
    if((identity&0xf000)===0x1000){
      const rosterIndex=nativeRosterIdentityMask(identity);
      if(nativeIndexEqualsZero(rosterIndex)){
        state.effectIndex=nativeRecordPointerIndex(
          host.recordAddress(record)
        )&0xffff;
      }else{
        mask=0x4001;
      }
    }
    nativeUiSetWord18(record,0);
    nativeUiSetWord2e(record,eighth);
    nativeUiSetWord16(record,0);
    nativeUiSetWord1a(record,0);
    nativeUnitSetFirstWord(record,0);
    nativeUiSetWord02(record,0);
    nativeUiSetWord04(record,first);
    nativeUiSetWord06(record,second);
    nativeUiSetWord08(record,third);
    nativeUiSetWord0a(record,fourth);
    nativeUiSetWord0c(record,fifth);
    nativeUiSetWord0e(record,sixth);
    nativeUiSetWord1e(record,0xffff,0xffff);
    nativeUiSetWord22(record,0xffff,0xffff);
    nativeUiSetWord30(record,4);
    nativeUiSetWord3c(record,0xffff);
    nativeSetMaskedWord28(record,mask,mask);
    nativeUiSetWord2c(record,eighth);
    nativeSetUiTerrainPointer(record,eighth,host.terrainTable);
    return nativeRecordPointerIndex(host.recordAddress(record))&0xffff;
  }
);
