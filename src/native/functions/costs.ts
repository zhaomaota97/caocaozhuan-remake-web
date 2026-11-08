import {defineNativeFunction} from '../registry';
import {NATIVE_DIRECTIONS} from './movement';
import {nativeHasEquipmentCategory,type EquipmentSlot,type ItemCategory} from './equipment';
import {nativeMovementBudget,type BudgetActor,type ClassMovement} from './budget';
import {nativeTerrainCost,type TerrainMovement} from './terrain';
import {nativeActorFriendlyByte04} from './miscNativeFunctions';

export interface CostActor extends BudgetActor {
  slot:number;
  x:number;
  y:number;
  /** Runtime battle-actor byte +0x04 consumed by 0x406710. */
  affiliationByte04?:number;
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
  occupancy?:ArrayLike<number>;
}

export interface NativeMovementSearchOptions extends MovementCostOptions {
  budget:number;
  flags:number;
  origin:{x:number;y:number};
  target:{x:number;y:number};
  restrictionMode:number;
  actorFlags:number;
  mainMap:Uint8Array;
  scoreMap:Uint8Array;
  scoreCell?(x:number,y:number,cost:number):void;
  actorStatus?(slot:number):number;
}

export interface NativeMovementSearchResult {
  result:number;
  costs:Uint8Array;
}

function friendlySlot(slot:number):boolean{return slot<0x23;}

function actorIsFriendly(actor:CostActor):boolean{
  if(actor.affiliationByte04===undefined)return friendlySlot(actor.slot);
  return nativeActorFriendlyByte04({
    bytes:Uint8Array.of(0,0,0,0,actor.affiliationByte04&0xff)
  });
}

export interface NativeExpansionOccupancyContext {
  occupancyAt(x:number,y:number):number|undefined;
  actorBySlot(slot:number):CostActor|undefined;
}

function coordinateByte(value:number):number{return value&0xff;}

function mapIndex(
  x:number,y:number,width:number,height:number
):number|undefined{
  const px=coordinateByte(x),py=coordinateByte(y);
  if(px>=width||py>=height)return undefined;
  return py*width+px;
}

function mapLayer(
  map:Uint8Array,offset:number,width:number,height:number
):Uint8Array{
  const end=offset+width*height;
  if(end>map.length){
    throw new RangeError('Native movement-search map is truncated');
  }
  return map.subarray(offset,end);
}

/** Original 0x437D59; every neighbour is resolved through 0x435884. */
export const nativeStopsExpansion=defineNativeFunction(
  {
    address:'0x00437D59',name:'FUN_00437D59',
    evidence:'docs/native-main/pseudocode/00437d59.c; docs/native-main/pseudocode/00435884.c; docs/native-main/pseudocode/00406710.c'
  },
  (
    width:number,height:number,actors:CostActor[],actor:CostActor,index:number,
    items:ItemCategory[],context?:NativeExpansionOccupancyContext
  ):boolean=>{
    if(nativeHasEquipmentCategory(actor.equipmentSlots,items,0x21))return false;
    const x=index%width,y=Math.floor(index/width);
    const friendly=actorIsFriendly(actor);
    for(const [dx,dy] of NATIVE_DIRECTIONS){
      const nx=x+dx,ny=y+dy;
      if(nx<0||ny<0||nx>=width||ny>=height)continue;
      let occupant:CostActor|undefined;
      if(context){
        const slot=context.occupancyAt(nx,ny);
        occupant=slot===undefined||slot===0xff||slot>0x72
          ?undefined:context.actorBySlot(slot);
      }else{
        occupant=actors.find(unit=>unit.x===nx&&unit.y===ny);
      }
      if(occupant&&actorIsFriendly(occupant)!==friendly)return true;
    }
    return false;
  }
);

/** Original 0x438308 movement search and legacy flag-0 wrapper. */
export const nativeMovementCosts=defineNativeFunction(
  {
    address:'0x00438308',name:'FUN_00438308',
    evidence:
      'docs/native-main/pseudocode/00438308.c; saved-actor movement maps, ' +
      'target/status branches and restricted expansion'
  },
  (
    options:MovementCostOptions
  ):number[]=>{
    if('mainMap' in options){
      return nativeMovementSearchImplementation(
        options as unknown as NativeMovementSearchOptions
      ) as unknown as number[];
    }
    const {width,height,terrain,actors,actor,items,terrainTable,classTable}=options;
    const budget=nativeMovementBudget(actor,items,classTable);
    const costs=Array<number>(width*height).fill(255);
    const start=actor.y*width+actor.x;
    costs[start]=0;
    if(nativeTerrainCost(actor.classId,actor.equipmentSlots,terrain[start],items,terrainTable)===255)return costs;
    const occupied=new Map(actors.map(unit=>[unit.y*width+unit.x,unit]));
    const actorBySlot=new Map(actors.map(unit=>[unit.slot,unit]));
    const expansionContext:NativeExpansionOccupancyContext={
      occupancyAt:(x,y)=>options.occupancy?.[y*width+x]
        ??occupied.get(y*width+x)?.slot,
      actorBySlot:slot=>actorBySlot.get(slot)
    };
    let wave=0;
    while(wave<budget){
      for(let index=0;index<costs.length;index++){
        if(costs[index]!==wave)continue;
        if(
          index!==start
          &&nativeStopsExpansion(
            width,height,actors,actor,index,items,expansionContext
          )
        )continue;
        const x=index%width,y=Math.floor(index/width);
        for(const [dx,dy] of NATIVE_DIRECTIONS){
          const nx=x+dx,ny=y+dy;
          if(nx<0||ny<0||nx>=width||ny>=height)continue;
          const next=ny*width+nx;
          if(costs[next]!==255)continue;
          const step=nativeTerrainCost(actor.classId,actor.equipmentSlots,terrain[next],items,terrainTable);
          if(step===255||wave+step>budget)continue;
          const occupant=occupied.get(next);
          if(occupant&&actorIsFriendly(occupant)!==actorIsFriendly(actor))continue;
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

/**
 * Original 0x438308 movement-cost propagation and target/status search.
 *
 * `mainMap` holds the main battle layers; its +0xC80 layer stores occupant
 * slots and +0x12C0 is the propagated movement-cost layer. `scoreMap` holds
 * the +0x640 danger/score layer consumed by the native AI cell scorer.
 */
function nativeMovementSearchImplementation(
  options:NativeMovementSearchOptions
):NativeMovementSearchResult{
    const {
      width,height,actors,actor,items,terrainTable,classTable,
      mainMap,scoreMap
    }=options;
    const costs=mapLayer(mainMap,0x12c0,width,height);
    const markers=mapLayer(mainMap,0xc80,width,height);
    const startDanger=mapLayer(mainMap,0x640,width,height);
    // 0x438308 reads target slots from DAT_004AAB68 + cell. The +0x640
    // sublayer in the same allocation is the terrain-danger map, not the
    // flags-8 target map.
    const scoreTargets=mapLayer(scoreMap,0,width,height);
    const origin={
      x:coordinateByte(options.origin.x),
      y:coordinateByte(options.origin.y)
    };
    const target={
      x:coordinateByte(options.target.x),
      y:coordinateByte(options.target.y)
    };
    const startIndex=mapIndex(origin.x,origin.y,width,height);
    // 0x438308 still clears and seeds the cost layer when the target pair is
    // the origin. Target equality only affects the optional early-result
    // branches later in the loop; it does not abort range propagation.
    if(startIndex===undefined)return{result:0xff,costs};

    costs.fill(0xff);
    costs[startIndex]=0;
    const actorFriendly=actorIsFriendly(actor);
    const actorBySlot=new Map(actors.map(candidate=>[candidate.slot,candidate]));
    const expansionContext:NativeExpansionOccupancyContext={
      occupancyAt:(x,y)=>markers[y*width+x],
      actorBySlot:slot=>actorBySlot.get(slot)
    };
    const hidden=options.actorFlags&0x80;
    const mode=options.restrictionMode|0;
    if((options.flags&4)!==0&&hidden===0){
      options.scoreCell?.(origin.x,origin.y,0);
    }

    const startTerrain=nativeTerrainCost(
      actor.classId,actor.equipmentSlots,startDanger[startIndex]??0xff,
      items,terrainTable
    );
    if(startTerrain===0xff)return{result:0xff,costs};

    let wave=0;
    let expanded=true;
    while(expanded&&wave<(options.budget&0xff)){
      expanded=false;
      let nextCost=0xff;
      let nextNearest=0xff;
      for(let y=0;y<height;y++){
        for(let x=0;x<width;x++){
          const index=y*width+x;
          const current=costs[index]!;
          if(
            current>wave&&current!==0xff&&current<nextNearest
          )nextNearest=current;
          if(
            current>wave&&current!==0xff&&current<nextCost
          )nextCost=current;
          if(current!==wave)continue;
          const atOrigin=x===origin.x&&y===origin.y;
          if(
            !atOrigin
            &&mode!==0
            &&nativeStopsExpansion(
              width,height,actors,actor,index,items,expansionContext
            )
          )continue;
          for(const [dx,dy] of NATIVE_DIRECTIONS){
            const nextX=x+dx,nextY=y+dy;
            const nextIndex=mapIndex(nextX,nextY,width,height);
            if(nextIndex===undefined||costs[nextIndex]!==0xff)continue;
            const step=nativeTerrainCost(
              actor.classId,actor.equipmentSlots,
              startDanger[nextIndex]??0xff,items,terrainTable
            );
            if(step===0xff||step+current>(options.budget&0xff))continue;
            // 0x435884 normalizes every marker above the actor-table end to
            // 0xFF before the movement search compares occupancy.
            const rawMarker=markers[nextIndex]!;
            const marker=rawMarker>0x72?0xff:rawMarker;
            const occupant=marker===0xff?undefined:
              actors.find(candidate=>candidate.slot===marker);
            const markerAllowed=marker===0xff
              ||(occupant!==undefined
                &&actorIsFriendly(occupant)===actorFriendly)
              ||(mode===0&&hidden!==0);
            if(!markerAllowed)continue;

            const nextValue=current+step;
            costs[nextIndex]=nextValue;
            expanded=true;
            if(nextValue<nextCost){
              if(mode===0||hidden!==0){
                nextCost=nextValue;
              }else if(!nativeStopsExpansion(
                width,height,actors,actor,nextIndex,items,expansionContext
              )){
                nextCost=nextValue;
                if(nextNearest<nextValue)nextCost=nextNearest;
              }
            }

            if((options.flags&8)!==0){
              const slot=scoreTargets[nextIndex]!;
              if(
                slot!==0xff
                &&(options.actorStatus?.(slot)??0xff)===2
              )return{result:slot,costs};
            }
            if(
              (options.flags&2)!==0
              &&nextX===target.x&&nextY===target.y
            )return{result:1,costs};
            if((options.flags&4)!==0){
              options.scoreCell?.(nextX,nextY,nextValue);
            }
          }
        }
        if(!expanded){
          if(nextNearest!==0xff){
            nextCost=nextNearest;
            expanded=true;
          }
        }else if(nextNearest<nextCost){
          nextCost=nextNearest;
        }
      }
      wave=nextCost;
    }
  return{result:0xff,costs};
}

export function nativeMovementSearch438308(
  options:NativeMovementSearchOptions
):NativeMovementSearchResult{
  return nativeMovementCosts(
    options as unknown as MovementCostOptions
  ) as unknown as NativeMovementSearchResult;
}

