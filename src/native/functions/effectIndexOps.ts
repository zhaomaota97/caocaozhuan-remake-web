import {defineNativeFunction} from '../registry';
import {
  nativeResolveEffectIndex
} from './effectDispatch';
import {
  nativePointerWord00,nativeRosterRecordPointer
} from './miscNativeFunctions';
import {
  nativeReadRecordWords1e20,type NativeLeafRecord
} from './recordLeaves';
import {
  nativeClearUiWord28,nativeUiWord2e
} from './recordFields';

export interface NativeEffectIndexHost {
  effectTable:readonly {bytes:Uint8Array}[];
  record(pointer:number):NativeLeafRecord;
}

export interface NativeEffectPosition {
  x:number;
  y:number;
}

/** Original 0x4289F8 resolve an effect and cache its screen position. */
export const nativeResolveEffectPosition4289f8=defineNativeFunction(
  {
    address:'0x004289F8',name:'FUN_004289f8',
    evidence:'docs/native-main/pseudocode/004289f8.c'
  },
  (
    keyRecord:{bytes:Uint8Array},host:NativeEffectIndexHost
  ):NativeEffectPosition|undefined=>{
    const key=nativePointerWord00(keyRecord);
    const index=nativeResolveEffectIndex(host.effectTable,key);
    if(index===0xffff)return undefined;
    const pointer=nativeRosterRecordPointer(index);
    const [x,y]=nativeReadRecordWords1e20(host.record(pointer));
    return {x:x&0xffff,y:y&0xffff};
  }
);

/** Original 0x428A69 effect record type classification. */
export const nativeResolveEffectType428a69=defineNativeFunction(
  {
    address:'0x00428A69',name:'FUN_00428a69',
    evidence:'docs/native-main/pseudocode/00428a69.c'
  },
  (
    keyRecord:{bytes:Uint8Array},host:NativeEffectIndexHost
  ):1|3|0xff=>{
    const key=nativePointerWord00(keyRecord);
    const index=nativeResolveEffectIndex(host.effectTable,key);
    if(index===0xffff)return 0xff;
    const pointer=nativeRosterRecordPointer(index);
    const type=nativeUiWord2e(host.record(pointer))&0xffff;
    if(type===0||type===1)return 1;
    if(type===2||type===3)return 3;
    return 0xff;
  }
);

export interface NativeEffectSelectionState {
  effectIndex:number;
}

/** Original 0x428B22 clear one effect record and reset the selected index. */
export const nativeClearEffectIndex428b22=defineNativeFunction(
  {
    address:'0x00428B22',name:'FUN_00428b22',
    evidence:'docs/native-main/pseudocode/00428b22.c'
  },
  (
    key:number,state:NativeEffectSelectionState,
    host:NativeEffectIndexHost
  ):0|0xffff=>{
    const index=nativeResolveEffectIndex(host.effectTable,key);
    if(index>=0x80)return 0xffff;
    nativeClearUiWord28(
      host.record(nativeRosterRecordPointer(index))
    );
    if((key&0xffff)===0x1000)state.effectIndex=0xffff;
    return 0;
  }
);
