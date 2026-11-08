import {defineNativeFunction} from '../registry';
import {nativeHasEquipmentCategory,type EquipmentSlot,type ItemCategory} from './equipment';
import {nativeClassMovementType} from './movement';

export interface TerrainMovement {movementType:number;costs:number[];adaptation?:number[];}

/** Original 0x43F7CF. */
export const nativeTerrainCost=defineNativeFunction(
  {address:'0x0043F7CF',name:'FUN_0043F7CF',evidence:'native terrain movement tables'},
  (classId:number,slots:EquipmentSlot[],terrain:number,items:ItemCategory[],table:TerrainMovement[]):number=>{
    const type=nativeClassMovementType(classId);
    if(type>=27)return 255;
    const cost=table.find(row=>row.movementType===type)?.costs[terrain];
    if(cost===undefined||cost===255)return 255;
    return nativeHasEquipmentCategory(slots,items,0x22)?1:cost;
  }
);

