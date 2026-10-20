import {defineNativeFunction} from '../registry';

export interface ItemCategory {
  id:number;
  categoryByte:number;
  equipmentEffectCategory:number;
  baseValue:number;
  secondaryValue:number;
}

export interface EquipmentSlot {slot?:number;itemId:number;byte1?:number;byte2?:number;}

/** Original 0x407A09. */
export const nativeHasEquipmentCategory=defineNativeFunction(
  {address:'0x00407A09',name:'FUN_00407A09',evidence:'native equipment category tests'},
  (slots:EquipmentSlot[],items:ItemCategory[],category:number):boolean=>{
    for(let slot=0;slot<Math.min(3,slots.length);slot++){
      const id=slots[slot].itemId;
      if(id===255)continue;
      const item=items.find(candidate=>candidate.id===id);
      if(!item)continue;
      if(slot===2){
        if(item.categoryByte===category)return true;
      }else if(item.categoryByte<0x12&&(item.categoryByte&1)!==0&&item.equipmentEffectCategory===category){
        return true;
      }
    }
    return false;
  }
);

