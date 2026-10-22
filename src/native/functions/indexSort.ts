import {defineNativeFunction} from '../registry';
import type {NativeLeafRecord} from './recordLeaves';
import {nativeCompareRecordFirstWords} from './miscNativeFunctions';
import {
  nativeCompareWeaponClassOrder
} from './ai';
import {
  nativeCompareCharacterLevel,nativeCompareEquipmentAttribute0,
  nativeCompareEquipmentAttribute1,nativeCompareEquipmentAttribute2
} from './attributes';

export interface NativeInsertionSortIndexesInput {
  values:Uint8Array;
  count:number;
  descending:number;
  compare(first:number,second:number):number;
}

/** Original 0x45BDC3 byte-index insertion sort. */
export const nativeInsertionSortIndexes=defineNativeFunction(
  {
    address:'0x0045BDC3',
    name:'FUN_0045bdc3',
    evidence:'docs/native-main/pseudocode/0045bdc3.c'
  },
  (input:NativeInsertionSortIndexesInput):void=>{
    const count=input.count|0;
    if(count>input.values.length)throw new RangeError('Native sort array is truncated');
    for(let current=1;current<count;current++){
      let index=current;
      while(index>0){
        const comparison=input.compare(
          input.values[index-1]!,input.values[index]!
        );
        const swap=input.descending!==0?comparison<0:comparison>0;
        if(!swap)break;
        const previous=input.values[index-1]!;
        input.values[index-1]=input.values[index]!;
        input.values[index]=previous;
        index--;
      }
    }
  }
);

export interface NativeDoubleComparatorRecord {
  object:NativeLeafRecord;
  reverse:number;
  extra:unknown;
}

/**
 * Original 0x46CFC3 comparator wrapper. Virtual slot +0x1C runs before the
 * reverse flag is applied to the signed result.
 */
export const nativeInvokeMenuComparator=defineNativeFunction(
  {
    address:'0x0046CFC3',name:'FUN_0046cfc3',
    evidence:'docs/native-main/pseudocode/0046cfc3.c'
  },
  (
    first:unknown,second:unknown,record:NativeDoubleComparatorRecord,
    host:{
      invokeSlot1c(
        object:NativeLeafRecord,first:unknown,second:unknown,extra:unknown
      ):number;
    }
  ):number=>{
    const result=host.invokeSlot1c(
      record.object,first,second,record.extra
    )|0;
    return record.reverse!==0?-result:result;
  }
);

export interface NativeCharacterSortInput {
  indexes:Uint8Array;
  count:number;
  selector:number;
  records:readonly NativeLeafRecord[];
  items:Parameters<typeof nativeCompareEquipmentAttribute0>[3];
}

/** Original 0x45DE9C character-index sort selector. */
export const nativeSortCharacterIndexes=defineNativeFunction(
  {
    address:'0x0045DE9C',
    name:'FUN_0045de9c',
    evidence:'docs/native-main/pseudocode/0045de9c.c'
  },
  (input:NativeCharacterSortInput):void=>{
    const selector=input.selector&0xffffffff;
    let compare:((first:number,second:number)=>number)|undefined;
    if(selector===0){
      compare=(first,second)=>nativeCompareRecordFirstWords(
        first,second,input.records
      );
    }else if(selector===1){
      compare=(first,second)=>nativeCompareWeaponClassOrder(
        first,second,input.records
      );
    }else if(selector===2){
      compare=(first,second)=>nativeCompareCharacterLevel(
        first,second,input.records
      );
    }else if(selector===3){
      compare=(first,second)=>nativeCompareEquipmentAttribute0(
        first,second,input.records,input.items
      );
    }else if(selector===4){
      compare=(first,second)=>nativeCompareEquipmentAttribute2(
        first,second,input.records,input.items
      );
    }else if(selector===5){
      compare=(first,second)=>nativeCompareEquipmentAttribute1(
        first,second,input.records,input.items
      );
    }
    if(!compare)return;
    nativeInsertionSortIndexes({
      values:input.indexes,count:input.count,descending:0,compare
    });
  }
);

export type NativeDefaultCharacterSortInput=Omit<NativeCharacterSortInput,'selector'>;

/** Original 0x45F7D0 default sorter; DAT_0048E3A8 is selector 1. */
export const nativeSortCharacterIndexesDefault=defineNativeFunction(
  {
    address:'0x0045F7D0',
    name:'FUN_0045f7d0',
    evidence:'docs/native-main/pseudocode/0045f7d0.c'
  },
  (input:NativeDefaultCharacterSortInput):void=>{
    nativeSortCharacterIndexes({...input,selector:1});
  }
);
