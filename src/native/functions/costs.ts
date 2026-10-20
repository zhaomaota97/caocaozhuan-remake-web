import {defineNativeFunction} from '../registry';
import {NATIVE_DIRECTIONS} from './movement';
import {nativeHasEquipmentCategory,type EquipmentSlot,type ItemCategory} from './equipment';
import {nativeMovementBudget,type BudgetActor,type ClassMovement} from './budget';
import {nativeTerrainCost,type TerrainMovement} from './terrain';

export interface CostActor extends BudgetActor {
  slot:number;
  x:number;
  y:number;
}

export interface MovementCostOptions {
  width:number;
  height:number;
  terrain:number[];
  actors:CostActor[];
  actor:CostActor;
  items:ItemCategory[];
  terrainTable:TerrainMovement[];
  classTable:ClassMovement[];
}

function friendlySlot(slot:number):boolean{return slot<35;}

/** Original 0x437D59. */
export const nativeStopsExpansion=defineNativeFunction(
  {address:'0x00437D59',name:'FUN_00437D59',evidence:'native movement adjacency fixture'},
  (width:number,height:number,actors:CostActor[],actor:CostActor,index:number,items:ItemCategory[]):boolean=>{
    if(nativeHasEquipmentCategory(actor.equipmentSlots,items,0x21))return false;
    const x=index%width,y=Math.floor(index/width),friendly=friendlySlot(actor.slot);
    for(const [dx,dy] of NATIVE_DIRECTIONS){
      const nx=x+dx,ny=y+dy;
      if(nx<0||ny<0||nx>=width||ny>=height)continue;
      const occupant=actors.find(unit=>unit.x===nx&&unit.y===ny);
      if(occupant&&friendlySlot(occupant.slot)!==friendly)return true;
    }
    return false;
  }
);

/** Original 0x438308 with flags=0 and restriction mode=1. */
export const nativeMovementCosts=defineNativeFunction(
  {address:'0x00438308',name:'FUN_00438308',evidence:'nativeMovementCosts on all saved actors'},
  (options:MovementCostOptions):number[]=>{
    const {width,height,terrain,actors,actor,items,terrainTable,classTable}=options;
    const budget=nativeMovementBudget(actor,items,classTable);
    const costs=Array<number>(width*height).fill(255);
    const start=actor.y*width+actor.x;
    costs[start]=0;
    if(nativeTerrainCost(actor.classId,actor.equipmentSlots,terrain[start],items,terrainTable)===255)return costs;
    const occupied=new Map(actors.map(unit=>[unit.y*width+unit.x,unit]));
    let wave=0;
    while(wave<budget){
      for(let index=0;index<costs.length;index++){
        if(costs[index]!==wave)continue;
        if(index!==start&&nativeStopsExpansion(width,height,actors,actor,index,items))continue;
        const x=index%width,y=Math.floor(index/width);
        for(const [dx,dy] of NATIVE_DIRECTIONS){
          const nx=x+dx,ny=y+dy;
          if(nx<0||ny<0||nx>=width||ny>=height)continue;
          const next=ny*width+nx;
          if(costs[next]!==255)continue;
          const step=nativeTerrainCost(actor.classId,actor.equipmentSlots,terrain[next],items,terrainTable);
          if(step===255||wave+step>budget)continue;
          const occupant=occupied.get(next);
          if(occupant&&friendlySlot(occupant.slot)!==friendlySlot(actor.slot))continue;
          costs[next]=wave+step;
        }
      }
      const pending=costs.filter(cost=>cost>wave&&cost!==255);
      if(!pending.length)break;
      wave=Math.min(...pending);
    }
    return costs;
  }
);

