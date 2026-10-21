import {defineNativeFunction} from '../registry';
import {nativeCharacterByte11} from './recordFields';
import {nativeClampAdd} from '../script/scenarioConfigCommand';
import type {NativeLeafRecord} from './recordLeaves';

/** Original 0x43F54C. */
export const nativeActorStatModifier=defineNativeFunction(
  {address:'0x0043F54C',name:'FUN_0043F54C',evidence:'native-actor-stat-modifier.json'},
  (base:number,stateByte:number):number=>{
    if(stateByte<3)return Math.floor(base*7/10);
    if(stateByte===3)return base;
    return Math.floor(base*12/10);
  }
);

export function nativeBattleStat(base:number,stateByte:number):number{
  return Math.min(400,nativeActorStatModifier(base,stateByte));
}

export interface NativeItemAttribute {id:number;categoryByte:number;baseValue:number;growthValue:number;equipmentEffectCategory:number;secondaryValue:number;}
export interface NativeAttributeSlot {slot:number;itemId:number;byte1:number;}

/** Original 0x40C674. */
export const nativeEquipmentAttribute=defineNativeFunction(
  {address:'0x0040C674',name:'FUN_0040C674',evidence:'native-equipment-attribute.json'},
  (item:NativeItemAttribute,storedLevel:number):number=>{
    const level=storedLevel&255;
    if(item.categoryByte>=18)return item.baseValue;
    return Math.min(255,item.baseValue+Math.max(0,level-1)*item.growthValue);
  }
);

function primaryAttribute(category:number):number{
  if(category<10||category===24)return 0;
  if(category<14||category===25)return 2;
  if(category<18||category===26)return 1;
  return ({27:3,28:4,29:5,30:6,31:8,32:7} as Record<number,number>)[category]??255;
}

export interface NativeEquipmentClassRecord {
  bytes:Uint8Array;
}

/** Original 0x40681A classification-record attribute selector. */
export const nativeEquipmentClassAttribute=defineNativeFunction(
  {
    address:'0x0040681A',
    name:'FUN_0040681a',
    evidence:'docs/native-main/pseudocode/0040681a.c'
  },
  (records:readonly NativeEquipmentClassRecord[],id:number):number=>{
    const record=records[id&255];
    if(!record)throw new RangeError(`Missing native equipment classification ${id&255}`);
    return primaryAttribute(nativeCharacterByte11(record));
  }
);

/** Original 0x407C0E. */
export const nativeEquipmentAttributeTotal=defineNativeFunction(
  {address:'0x00407C0E',name:'FUN_00407C0E',evidence:'native-equipment-accumulator.json'},
  (slots:readonly NativeAttributeSlot[],items:readonly NativeItemAttribute[],attribute:number):number=>{
    let total=0;
    for(const slot of slots){
      if(slot.slot<0||slot.slot>2||slot.itemId===255)continue;
      const item=items.find(row=>row.id===slot.itemId);
      if(!item)throw new Error(`Missing native item ${slot.itemId}`);
      if(primaryAttribute(item.categoryByte)===attribute)total+=slot.slot===2?item.baseValue:nativeEquipmentAttribute(item,slot.byte1);
      const secondary=({24:0,25:2,26:1,27:3,28:4,29:5,30:6,31:8,32:7} as Record<number,number>)[item.equipmentEffectCategory]??255;
      if(slot.slot<2&&item.categoryByte<18&&(item.categoryByte&1)!==0&&secondary===attribute)total+=item.secondaryValue;
    }
    return total&255;
  }
);

/** Original 0x4072BD equipment attribute 8 with the native floor of 10. */
export const nativeEquipmentAttributeSlotScore=defineNativeFunction(
  {
    address:'0x004072BD',
    name:'FUN_004072bd',
    evidence:'docs/native-main/pseudocode/004072bd.c'
  },
  (slots:readonly NativeAttributeSlot[],items:readonly NativeItemAttribute[]):number=>
    Math.max(10,nativeEquipmentAttributeTotal(slots,items,8))
);

/** Original 0x407126 character byte +0x15 plus equipment attribute 0, cap 400. */
export const nativeEquipmentAttribute0Value=defineNativeFunction(
  {
    address:'0x00407126',
    name:'FUN_00407126',
    evidence:'docs/native-main/pseudocode/00407126.c'
  },
  (
    character:NativeLeafRecord,
    slots:readonly NativeAttributeSlot[],
    items:readonly NativeItemAttribute[]
  ):number=>nativeClampAdd(
    readCharacterByte(character,0x15),
    nativeEquipmentAttributeTotal(slots,items,0)&255,
    400
  )
);

/** Original 0x407157 character byte +0x16 plus equipment attribute 1, cap 400. */
export const nativeEquipmentAttribute1Value=defineNativeFunction(
  {
    address:'0x00407157',
    name:'FUN_00407157',
    evidence:'docs/native-main/pseudocode/00407157.c'
  },
  (
    character:NativeLeafRecord,
    slots:readonly NativeAttributeSlot[],
    items:readonly NativeItemAttribute[]
  ):number=>nativeClampAdd(
    readCharacterByte(character,0x16),
    nativeEquipmentAttributeTotal(slots,items,1)&255,
    400
  )
);

/** Original 0x407188 character byte +0x17 plus equipment attribute 2, cap 400. */
export const nativeEquipmentAttribute2Value=defineNativeFunction(
  {
    address:'0x00407188',
    name:'FUN_00407188',
    evidence:'docs/native-main/pseudocode/00407188.c'
  },
  (
    character:NativeLeafRecord,
    slots:readonly NativeAttributeSlot[],
    items:readonly NativeItemAttribute[]
  ):number=>nativeClampAdd(
    readCharacterByte(character,0x17),
    nativeEquipmentAttributeTotal(slots,items,2)&255,
    400
  )
);

/** Original 0x4071B9 character byte +0x18 plus equipment attribute 3, cap 300. */
export const nativeEquipmentAttribute3Value=defineNativeFunction(
  {
    address:'0x004071B9',
    name:'FUN_004071B9',
    evidence:'docs/native-main/pseudocode/004071b9.c'
  },
  (
    character:NativeLeafRecord,
    slots:readonly NativeAttributeSlot[],
    items:readonly NativeItemAttribute[]
  ):number=>nativeClampAdd(
    readCharacterByte(character,0x18),
    nativeEquipmentAttributeTotal(slots,items,3)&255,
    300
  )
);

/** Original 0x4071EA character byte +0x19 plus equipment attribute 4, cap 300. */
export const nativeEquipmentAttribute4Value=defineNativeFunction(
  {
    address:'0x004071EA',
    name:'FUN_004071ea',
    evidence:'docs/native-main/pseudocode/004071ea.c'
  },
  (
    character:NativeLeafRecord,
    slots:readonly NativeAttributeSlot[],
    items:readonly NativeItemAttribute[]
  ):number=>nativeClampAdd(
    readCharacterByte(character,0x19),
    nativeEquipmentAttributeTotal(slots,items,4)&255,
    300
  )
);

function readCharacterByte(character:NativeLeafRecord,offset:number):number{
  const value=character.bytes[offset];
  if(value===undefined)throw new RangeError(`Native character byte +0x${offset.toString(16)} is missing`);
  return value;
}

export function nativeBattleAttributes(baseStats:number[],states:number[],slots:NativeAttributeSlot[],items:NativeItemAttribute[]){
  const values=baseStats.map((base,index)=>nativeBattleStat(Math.min(index<3?400:300,base+nativeEquipmentAttributeTotal(slots,items,index)),states[index]));
  return {attack:values[0],defense:values[1],agility:values[3],luck:values[4],spirit:values[2]};
}

function characterEquipmentSlots(
  character:NativeLeafRecord
):NativeAttributeSlot[]{
  return Array.from({length:3},(_,slot)=>({
    slot,itemId:readCharacterByte(character,0x2e+slot*3),
    byte1:readCharacterByte(character,0x2f+slot*3)
  }));
}

function compareCharacterAttribute(
  first:number,second:number,characters:readonly NativeLeafRecord[],
  value:(character:NativeLeafRecord)=>number
):number{
  const a=characters[first&255],b=characters[second&255];
  if(!a||!b)throw new RangeError('Native character comparison record is missing');
  return value(b)-value(a);
}

/** Original 0x45DDD0 equipment-attribute 0 comparator, second minus first. */
export const nativeCompareEquipmentAttribute0=defineNativeFunction(
  {
    address:'0x0045DDD0',
    name:'FUN_0045ddd0',
    evidence:'docs/native-main/pseudocode/0045ddd0.c'
  },
  (
    first:number,second:number,characters:readonly NativeLeafRecord[],
    items:readonly NativeItemAttribute[]
  ):number=>compareCharacterAttribute(first,second,characters,
    character=>nativeEquipmentAttribute0Value(
      character,characterEquipmentSlots(character),items
    )
  )
);

/** Original 0x45DE14 equipment-attribute 2 comparator, second minus first. */
export const nativeCompareEquipmentAttribute2=defineNativeFunction(
  {
    address:'0x0045DE14',
    name:'FUN_0045de14',
    evidence:'docs/native-main/pseudocode/0045de14.c'
  },
  (
    first:number,second:number,characters:readonly NativeLeafRecord[],
    items:readonly NativeItemAttribute[]
  ):number=>compareCharacterAttribute(first,second,characters,
    character=>nativeEquipmentAttribute2Value(
      character,characterEquipmentSlots(character),items
    )
  )
);

/** Original 0x45DE58 equipment-attribute 1 comparator, second minus first. */
export const nativeCompareEquipmentAttribute1=defineNativeFunction(
  {
    address:'0x0045DE58',
    name:'FUN_0045de58',
    evidence:'docs/native-main/pseudocode/0045de58.c'
  },
  (
    first:number,second:number,characters:readonly NativeLeafRecord[],
    items:readonly NativeItemAttribute[]
  ):number=>compareCharacterAttribute(first,second,characters,
    character=>nativeEquipmentAttribute1Value(
      character,characterEquipmentSlots(character),items
    )
  )
);

/** Original 0x45DD81 character level comparator, second minus first. */
export const nativeCompareCharacterLevel=defineNativeFunction(
  {
    address:'0x0045DD81',
    name:'FUN_0045dd81',
    evidence:'docs/native-main/pseudocode/0045dd81.c'
  },
  (first:number,second:number,characters:readonly NativeLeafRecord[]):number=>
    compareCharacterAttribute(first,second,characters,character=>
      readCharacterByte(character,0x2c)
    )
);

