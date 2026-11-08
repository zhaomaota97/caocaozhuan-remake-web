import {defineNativeFunction} from '../registry';
import {
  nativeCopyMessageBlock,nativeEquipmentAdditionalEffectText,
  nativeEquipmentEffectText,type NativeUnitInfoMessageHost
} from './unitInfo';
import {
  nativeActorIndexedByte09,nativeActorPercentByte12,
  nativeItemCategoryClass,nativeItemTypeLessTwo,
  type NativeIndexedRecord
} from './miscNativeFunctions';
import {
  nativeConfigByte26,nativeActorByte2c,nativeMenuByte17
} from './recordFields';
import {NativeGameRng,nativeRandomBounded} from './rng';
import {nativePartyAvailable} from '../script/partySelectionCommand';
import {nativeClassMovementType} from './movement';
import type {NativeItemAttribute} from './attributes';

/**
 * Captured from Ekd5.exe virtual address 0x0048B230. The original scans all
 * 21 entries without breaking, so the last match is the retained category.
 */
export const ITEM_REFERENCE_IDS:readonly number[]=[
  0x00000000,0x00000001,0x00000002,0x00000003,0x00000006,
  0x00000007,0x00000009,0x0000000d,0x0000000f,0x00000010,
  0x00000011,0x00000021,0x00000022,0x00000024,0x00000039,
  0x00000054,0x0000005f,0x0000006c,0x0000006d,0x00000077,
  0x00000020
];

export interface NativeItemDescriptionHost extends NativeUnitInfoMessageHost {
  itemDefinition(index:number):NativeIndexedRecord;
}

/**
 * Original 0x40C02F fixed-message formatter with `\\n` translation.
 *
 * Despite the historical host name, the native routine is shared by item and
 * combat presentation. 0x405744 passes an attacker unit id and the character
 * record supplies +0x26 for the message row, while item callers pass an item
 * index and definition record through the same argument positions.
 */
export const nativeMessageTemplate40c02f=defineNativeFunction(
  {
    address:'0x0040C02F',name:'FUN_0040c02f',
    evidence:'docs/native-main/pseudocode/0040c02f.c'
  },
  (
    output:Uint8Array,itemIndex:number,rng:NativeGameRng,
    host:NativeItemDescriptionHost
  ):void=>{
    let messageId=0xffff;
    for(let index=0;index<ITEM_REFERENCE_IDS.length;index++){
      if(ITEM_REFERENCE_IDS[index]===itemIndex)messageId=index;
    }
    if(messageId===0xffff){
      const definition=host.itemDefinition(itemIndex);
      messageId=(
        nativeConfigByte26(definition)*3
        +nativeRandomBounded(rng,3)+0x15
      )>>>0;
    }
    const message=new Uint8Array(204);
    nativeCopyMessageBlock(message,messageId+700,host);
    let destination=0;
    for(let source=0;message[source]!==0;source++){
      if(destination>=output.length){
        throw new RangeError('Native item description output is truncated');
      }
      if(message[source]===0x5c&&message[source+1]===0x6e){
        output[destination++]=10;
        source++;
      }else{
        output[destination++]=message[source]!;
      }
    }
    if(destination>=output.length){
      throw new RangeError('Native item description output is truncated');
    }
    output[destination]=0;
  }
);

/** Compatibility name for the first call sites discovered for 0x40C02F. */
export const nativeItemDescription40c02f=nativeMessageTemplate40c02f;

export interface NativeItemThresholdHost {
  itemDefinition(index:number):NativeIndexedRecord;
}

/**
 * Original 0x40C14F item-threshold average. The bubble-sort temporary keeps
 * its last swapped value and is intentionally not reset before summation.
 */
export const nativeItemThresholdAverage40c14f=defineNativeFunction(
  {
    address:'0x0040C14F',name:'FUN_0040c14f',
    evidence:'docs/native-main/pseudocode/0040c14f.c'
  },
  (host:NativeItemThresholdHost):number=>{
    const values:number[]=[];
    for(let index=0;index<0x1a;index++){
      const definition=host.itemDefinition(index);
      if(nativePartyAvailable({
        byte2a:definition.bytes[0x2a]??0
      }))values.push(nativeActorByte2c(definition));
    }
    let temporary=0;
    for(let pass=0;pass<values.length;pass++){
      for(let index=0;index<values.length-1;index++){
        if(values[index]!<values[index+1]!){
          temporary=values[index]!;
          values[index]=values[index+1]!;
          values[index+1]=temporary;
        }
      }
    }
    let total=temporary;
    let count=0;
    while(count<values.length&&count<0xf){
      total=(total+values[count]!)>>>0;
      count++;
    }
    if(count===0)return 1;
    const average=Math.floor(total/count);
    return average<2?1:average;
  }
);

/** Captured GBK strings referenced by 0x48BC20, indexes 0 through 10. */
export const ITEM_CATEGORY_LABELS_48BC20:readonly Uint8Array[]=[
  Uint8Array.from([189,163]),
  Uint8Array.from([199,185]),
  Uint8Array.from([185,173]),
  Uint8Array.from([185,247]),
  Uint8Array.from([197,218,179,181]),
  Uint8Array.from([201,200]),
  Uint8Array.from([177,166,189,163]),
  Uint8Array.from([238,248,188,215]),
  Uint8Array.from([210,194,183,254]),
  Uint8Array.from([184,168,214,250]),
  Uint8Array.from([181,192,190,223])
];

export interface NativeItemDetailTextState {
  attribute:Uint8Array;
  secondary:Uint8Array;
  noValue:Uint8Array;
}

export interface NativeItemDetailHost extends NativeUnitInfoMessageHost {
  itemAttributes:readonly NativeItemAttribute[];
  abilityRecord(index:number):NativeIndexedRecord;
  runtimeText():NativeItemDetailTextState;
  getItem(controlId:number):unknown;
  setItemText(controlId:number,text:Uint8Array|string):void;
  setItemInt(controlId:number,value:number,signed:boolean):void;
  showWindow(item:unknown,command:number):void;
  enableWindow(item:unknown,enabled:boolean):void;
}

/** Original 0x40C843 item-detail dialog refresh. */
export const nativeRefreshItemDetail40c843=defineNativeFunction(
  {
    address:'0x0040C843',name:'FUN_0040c843',
    evidence:'docs/native-main/pseudocode/0040c843.c'
  },
  (
    definition:NativeIndexedRecord,parent:unknown,itemIndex:number,
    storedLevel:number,host:NativeItemDetailHost
  ):void=>{
    const message=new Uint8Array(204);
    nativeCopyMessageBlock(message,itemIndex,host);
    host.setItemText(0x42e,message);
    const runtime=host.runtimeText();
    host.setItemText(0x3f9,runtime.attribute);
    host.setItemText(0x3f8,definition.bytes);
    const lessThanTwo=nativeItemTypeLessTwo(definition);
    if(!lessThanTwo||storedLevel===0xff){
      const control=host.getItem(0x5ab);
      host.showWindow(control,0);
      host.setItemText(0x5ac,runtime.secondary);
    }else{
      const control=host.getItem(0x5ab);
      host.showWindow(control,5);
      host.setItemInt(0x5ac,storedLevel&0xff,false);
    }
    if(!nativeItemTypeLessTwo(definition)){
      const first=host.getItem(0x565);
      host.showWindow(first,0);
      const second=host.getItem(0x5ad);
      host.showWindow(second,0);
    }
    const category=nativeItemCategoryClass(definition)&0xff;
    const label=ITEM_CATEGORY_LABELS_48BC20[category];
    if(!label)throw new RangeError(`Missing native item category ${category}`);
    host.setItemText(0x3ff,label);
    if(definition.bytes[0x12]===0xff){
      host.setItemText(0x3fa,runtime.noValue);
    }else{
      host.setItemInt(0x3fa,nativeActorPercentByte12(definition),false);
    }
    host.setItemText(
      0x401,
      nativeEquipmentEffectText(itemIndex,storedLevel,host.itemAttributes)
    );
    host.setItemText(
      0x5af,
      nativeEquipmentAdditionalEffectText(
        itemIndex,host.itemAttributes.find(item=>item.id===(itemIndex&0xff))
      )
    );
    const categoryByte=definition.bytes[0x11]??0;
    const menuValue=nativeMenuByte17(definition);
    let previousMovementType=0xff;
    for(let index=0;index<0x26;index++){
      const movementType=nativeClassMovementType(index)&0xff;
      if(previousMovementType===movementType)continue;
      previousMovementType=movementType;
      if(categoryByte<0x12){
        const ability=nativeActorIndexedByte09(
          host.abilityRecord(index),categoryByte
        )&0xff;
        const control=host.getItem(movementType+0x5c0);
        host.enableWindow(control,ability!==0);
      }else if(categoryByte<0x3f){
        const control=host.getItem(movementType+0x5c0);
        host.enableWindow(
          control,
          menuValue===movementType||menuValue===0xff
        );
      }
    }
  }
);
