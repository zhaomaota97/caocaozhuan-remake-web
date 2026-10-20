import {defineNativeFunction} from '../registry';
import type {EquipmentSlot,ItemCategory} from './equipment';

export interface RangeClass {id:number;range:number;}
export interface RangeActor {classId:number;equipmentSlots:EquipmentSlot[];x:number;y:number;}
export interface TargetShape {id:number;fullMap:boolean;offsets:number[][];}

/** Original 0x43F8BE / 0x407AF2. */
export const nativeAttackRange=defineNativeFunction(
  {address:'0x0043F8BE',name:'FUN_0043F8BE',evidence:'data/mappings/slot08-attack-ranges.json'},
  (actor:RangeActor,items:ItemCategory[],classes:RangeClass[]):number=>{
    let range=classes.find(row=>row.id===actor.classId)?.range??255;
    for(const [index,slot] of actor.equipmentSlots.entries()){
      const item=items.find(row=>row.id===slot.itemId);
      if(!item)continue;
      if(index<2&&item.categoryByte<18&&(item.categoryByte&1)!==0&&item.equipmentEffectCategory===42)range=item.secondaryValue;
      if(index===2&&item.categoryByte===42)range=item.baseValue;
    }
    return range;
  }
);

/** Target geometry used by 0x407AF2 and 0x43F8BE callers. */
export function nativeInAttackRange(actor:RangeActor,target:{x:number;y:number},range:number,shapes:TargetShape[],flags=0):boolean{
  if(range===255)return false;
  if((flags&1)!==0&&actor.x===target.x&&actor.y===target.y)return true;
  const shape=shapes.find(row=>row.id===(range&127));
  return Boolean(shape&&(shape.fullMap||shape.offsets.some(([dx,dy])=>actor.x+dx===target.x&&actor.y+dy===target.y)));
}

