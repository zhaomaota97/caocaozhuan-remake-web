import {defineNativeFunction} from '../registry';
import {nativeCharacterByte11} from './recordFields';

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

export function nativeBattleAttributes(baseStats:number[],states:number[],slots:NativeAttributeSlot[],items:NativeItemAttribute[]){
  const values=baseStats.map((base,index)=>nativeBattleStat(Math.min(index<3?400:300,base+nativeEquipmentAttributeTotal(slots,items,index)),states[index]));
  return {attack:values[0],defense:values[1],agility:values[3],luck:values[4],spirit:values[2]};
}

