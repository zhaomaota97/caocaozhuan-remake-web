import {defineNativeFunction} from '../registry';
import {
  nativeCharacterWord28,nativeSetUiTerrainPointer,nativeUiSetWord1a,
  nativeUiSetWord2c,nativeUiSetWord2e,nativeUiWord3a,
  type NativeRecord
} from './recordFields';

export const NATIVE_EFFECT_RECORD_COUNT=0x80;

/** Original 0x42896A: find a live key in the 128-entry effect table. */
export const nativeResolveEffectIndex=defineNativeFunction(
  {
    address:'0x0042896A',
    name:'FUN_0042896a',
    evidence:'docs/native-main/pseudocode/0042896a.c'
  },
  (table:readonly NativeRecord[],key:number):number=>{
    const expected=key&0xffff;
    for(let index=0;index<NATIVE_EFFECT_RECORD_COUNT;index++){
      const record=table[index];
      if(!record)throw new RangeError(`Missing native effect-table entry ${index}`);
      if((nativeCharacterWord28(record)&0x8000)!==0
        &&(nativeUiWord3a(record)&0xffff)===expected)return index;
    }
    return 0xffff;
  }
);

/** Original 0x428B05: invoke the native effect-table commit/refresh leaf. */
export const nativeCommitEffectTable=defineNativeFunction(
  {
    address:'0x00428B05',
    name:'FUN_00428b05',
    evidence:'docs/native-main/pseudocode/00428b05.c'
  },
  (commit:()=>void):0=>{
    commit();
    return 0;
  }
);

/**
 * Original 0x428B87. The table and resource definitions are explicit memory
 * adapters for DAT_0049CF68 and DAT_0048B920.
 */
export const nativeDispatchEffect=defineNativeFunction(
  {
    address:'0x00428B87',
    name:'FUN_00428b87',
    evidence:'docs/native-main/pseudocode/00428b87.c'
  },
  (
    key:number,
    second:number,
    third:number,
    table:NativeRecord[],
    resourceDefinitions:Uint8Array,
    commit:()=>void
  ):0|0xffffffff=>{
    const index=nativeResolveEffectIndex(table,key);
    if(index>=NATIVE_EFFECT_RECORD_COUNT)return 0xffffffff;
    const record=table[index];
    nativeUiSetWord1a(record,0);
    if(second!==-1){
      nativeUiSetWord2c(record,second);
      nativeSetUiTerrainPointer(record,second,resourceDefinitions);
    }
    if(third!==-1)nativeUiSetWord2e(record,third);
    nativeCommitEffectTable(commit);
    return 0;
  }
);
