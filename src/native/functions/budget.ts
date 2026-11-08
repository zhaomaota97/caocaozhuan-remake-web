import {defineNativeFunction} from '../registry';
import type {EquipmentSlot,ItemCategory} from './equipment';

export interface ClassMovement {id:number;baseMove:number;}
export interface BudgetActor {
  classId:number;
  statusFlags:number;
  /** Runtime actor byte +0x1D, not the class base movement value. */
  movementTier:number;
  equipmentSlots:EquipmentSlot[];
}

/**
 * Original 0x40727B / 0x407C0E stat 7 / 0x43F74F composition used by the
 * movement cost search. Each equipment bonus is added as a native byte.
 */
export const nativeMovementBudget=defineNativeFunction(
  {
    address:'0x0043F74F',name:'FUN_0043F74F',
    evidence:
      'docs/native-main/pseudocode/0043f74f.c; ' +
      'tests/fixtures/native-movement-budget-equipment.json (487 rows)'
  },
  (actor:BudgetActor,items:ItemCategory[],classes:ClassMovement[]):number=>{
    const base=classes.find(row=>row.id===actor.classId)?.baseMove;
    if(base===undefined)throw new Error(`Unknown native class ${actor.classId}`);
    let bonus=0;
    for(let slot=0;slot<Math.min(3,actor.equipmentSlots.length);slot++){
      const item=items.find(row=>row.id===actor.equipmentSlots[slot].itemId);
      if(!item)continue;
      if(item.categoryByte===0x20)bonus=(bonus+item.baseValue)&255;
      if(slot<2&&item.categoryByte<0x12&&(item.categoryByte&1)!==0&&item.equipmentEffectCategory===0x20){
        bonus=(bonus+item.secondaryValue)&255;
      }
    }
    let value=Math.min(255,base+bonus);
    if(actor.statusFlags&2)return 0;
    if(actor.movementTier>=4)value=Math.min(255,value+2);
    else if(actor.movementTier<3)value=Math.max(0,value-1);
    return value;
  }
);

