import {defineNativeFunction} from '../registry';
import {
  NATIVE_DIRECTIONS,nativeAdvanceMapPosition,nativeMapOccupancyAt,
  nativeMapTerrainAt
} from './movement';
import {nativeStopsExpansion,type CostActor} from './costs';
import type {ItemCategory} from './equipment';
import {
  nativeActorTerrainAdaptation,type NativeBattleActorRecord
} from './battleActorUtility';
import {nativeQueryObjectClass} from './wrapperFunctions';
import {nativePositionsEqual,type NativeLeafRecord} from './recordLeaves';

export interface NativeMovementPathFallbackHost {
  goal?:{x:number;y:number};
  budget?:number;
  hidden?:boolean;
  stepCost?(x:number,y:number):number;
  fallback?:boolean;
  occupancyAt?(x:number,y:number):number;
  expandBudget?(point:{x:number;y:number},amount:number,actorSlot:number):void;
}

/** Original 0x437E2E: descend costs N/E/S/W, then reverse and rotate. */
export const nativeMovementPath=defineNativeFunction(
  {address:'0x00437E2E',name:'FUN_00437E2E',evidence:'tests/fixtures/native-movement-paths.json'},
  (width:number,height:number,costs:number[],actors:CostActor[],actor:CostActor,x:number,y:number,items:ItemCategory[],fallbackHost?:NativeMovementPathFallbackHost):number[]=>{
    const goal=fallbackHost?.goal??{x:actor.x,y:actor.y};
    let currentX=x,currentY=y;
    let reached=currentX===goal.x&&currentY===goal.y;
    let remaining=fallbackHost?.budget===undefined
      ?undefined:fallbackHost.budget&0xff;
    const actorBySlot=new Map(actors.map(candidate=>[candidate.slot,candidate]));
    const expansionContext=fallbackHost?.occupancyAt?{
      occupancyAt:fallbackHost.occupancyAt,
      actorBySlot:(slot:number)=>actorBySlot.get(slot)
    }:undefined;
    const reverse:number[]=[];
    for(let count=0;count<width*height&&!reached;count++){
      let best=costs[currentY*width+currentX]??255,chosen=-1;
      for(let direction=0;direction<4;direction++){
        const [dx,dy]=NATIVE_DIRECTIONS[direction],nx=currentX+dx,ny=currentY+dy;
        if(nx<0||ny<0||nx>=width||ny>=height)continue;
        const atGoal=nx===goal.x&&ny===goal.y;
        if(
          !atGoal&&!fallbackHost?.hidden
          &&nativeStopsExpansion(
            width,height,actors,actor,ny*width+nx,items,expansionContext
          )
        )continue;
        const nextCost=costs[ny*width+nx]??255;
        if(nextCost>=best)continue;
        const step=fallbackHost?.stepCost?.(nx,ny)??1;
        if(remaining!==undefined&&(step===255||step>remaining))continue;
        best=nextCost;chosen=direction;
      }
      if(chosen<0)break;
      reverse.push((chosen+2)&3);
      const [dx,dy]=NATIVE_DIRECTIONS[chosen];
      currentX+=dx;currentY+=dy;
      if(remaining!==undefined){
        remaining-=fallbackHost?.stepCost?.(currentX,currentY)??1;
      }
      reached=currentX===goal.x&&currentY===goal.y;
    }
    if(
      !reached&&fallbackHost?.fallback
      &&fallbackHost.occupancyAt&&fallbackHost.expandBudget
    ){
      const occupant=fallbackHost.occupancyAt(currentX,currentY)&0xff;
      fallbackHost.expandBudget(
        {x:currentX,y:currentY},occupant===0xff?10:20,actor.slot&0xff
      );
    }
    if(!reached)return [];
    return reverse.reverse();
  }
);

export interface NativeBudgetExpansionHost {
  width:number;
  height:number;
  terrain:Uint8Array;
  occupancy:Uint8Array;
  movementTable:Uint8Array;
  budgetMap:Uint8Array;
  battleRecords:readonly NativeBattleActorRecord[];
  characterRecord(unitId:number):NativeLeafRecord;
  actorTableRecord(movementType:number):NativeLeafRecord;
}

/**
 * Original 0x438178 recursive movement-budget expansion. A cell is charged
 * only after terrain adaptation, target-occupancy and same-position checks;
 * class bytes 0x0F and 0x10 stop the walk, all other classes recurse through
 * four directions with the native -1/-10 remaining-budget split at 11.
 */
export const nativeExpandMovementBudget=defineNativeFunction(
  {
    address:'0x00438178',
    name:'FUN_00438178',
    evidence:'docs/native-main/pseudocode/00438178.c'
  },
  (
    start:{x:number;y:number},
    budgetValue:number,
    actorSlotValue:number,
    host:NativeBudgetExpansionHost
  ):void=>{
    const expand=(
      point:{x:number;y:number},budget:number
    ):void=>{
      if(budget<9)return;
      const actorSlot=actorSlotValue&0xff;
      const actor=host.battleRecords[actorSlot];
      if(!actor)throw new RangeError(`Native budget actor slot ${actorSlot} is missing`);
      const x=point.x&0xff,y=point.y&0xff;
      const terrain=nativeMapTerrainAt(
        x,y,host.width,host.height,host.terrain
      );
      const costIndex=x+y*host.width;
      if(costIndex>=host.budgetMap.length){
        throw new RangeError('Native movement budget map is truncated');
      }
      const adaptation=nativeActorTerrainAdaptation(
        actor,
        {
          // 0x43F84D resolves the actor's current cell through 0x403360;
          // the recursive target coordinate is not its terrain input.
          x:actor.bytes[6]??0xff,y:actor.bytes[7]??0xff,
          width:host.width,height:host.height,terrain:host.terrain
        },
        host
      )&0xff;
      if(adaptation!==0xff&&host.budgetMap[costIndex]===0){
        const occupancy=nativeMapOccupancyAt(
          x,y,host.width,host.height,host.occupancy
        );
        let charge=true;
        if(occupancy!==0xff){
          const targetPosition={bytes:Uint8Array.of(x,y)};
          const actorPosition={
            bytes:Uint8Array.of(actor.bytes[6]??0xff,actor.bytes[7]??0xff)
          };
          charge=nativePositionsEqual(
            targetPosition,actorPosition
          )!==0;
        }
        if(charge)host.budgetMap[costIndex]=(host.budgetMap[costIndex]!+budget)&0xff;
      }

      const classByte=nativeQueryObjectClass(actor,host)&0xff;
      if(classByte>0x0e&&classByte<0x11)return;
      for(let direction=0;direction<4;direction++){
        const neighbor=nativeAdvanceMapPosition(
          {initialized:true,x:0,y:0},
          point,direction,host.width,host.height,
          {initialize:()=>{}}
        );
        if(neighbor.x===0xff)continue;
        expand(
          {x:neighbor.x,y:neighbor.y},
          budget<11?budget-1:budget-10
        );
      }
    };
    expand({x:start.x&0xff,y:start.y&0xff},budgetValue|0);
  }
);

