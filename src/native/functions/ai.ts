import {defineNativeFunction} from '../registry';
import {
  nativeAdvanceMapPosition,nativeClassMovementType,nativeMapOccupancyAt,
  nativeMapTerrainAt,nativeMovementType,type NativeCharacterRecordHost,
  type NativeMapPositionHost,type NativeMapPositionState
} from './movement';
import {
  nativeActorFriendlyByte04,nativeMapCellInBounds,nativeReadFirstDwordActor,
  nativeSetBoundedEffectState,nativeTripleByte2e
} from './miscNativeFunctions';
import targetShapes from '../../../data/rules/target-shapes.json';
import {
  runBattleSelectionLoop,
  type NativeBattleSelectionLoopHost,
  type NativeBattleSelectionState
} from './battleSelectionLoop';
import {nativeWindowDword10} from './recordFields';
import {nativeMenuByte1e} from './recordFields';
import {
  nativeRecordByte0c,nativeRecordByte0e,nativeUnitFlagMask,nativeUnitByte2b,
  nativeUnitStateMask
} from './accessors';
import {
  nativeEffectRelationClass,nativePositionsEqual,
  nativeSetRecordByte0dBits,nativeUnsignedFloorSubtract
} from './recordLeaves';
import {nativeQueryObjectClass} from './wrapperFunctions';
import {nativePaletteSelector41def0} from './paletteFade';
import {nativeClampDifference} from '../script/scenarioConfigCommand';
import {
  nativeEquipmentEffectValue,nativeEquipmentSlotEligibility,
  nativeHasEquipmentCategory,
  type EquipmentSlot,type ItemCategory,type NativeEquipmentTables
} from './equipment';
import {NativeGameRng,nativeRandomChance} from './rng';
import {
  nativeAuxiliaryPresentation,type NativeAuxiliaryActor
} from './animation';
import {nativeMovementPath} from './path';
import type {CostActor} from './costs';
import {
  nativeAttackRange,type RangeActor,type RangeClass
} from './attackRange';
import {nativeCharacterMaxHp} from './growth';
import {
  nativeActorStatModifier,nativeEquipmentAttribute0Value,
  nativeEquipmentAttribute1Value,type NativeAttributeSlot,
  type NativeItemAttribute
} from './attributes';
import {
  nativeOrdinaryDamage,type CombatStats
} from './combat';
import {
  nativeActorTerrainAdaptation
} from './battleActorUtility';
import {
  nativeCharacterAttackTargetShape
} from './wrapperFunctions';
import {
  nativeEffectRangeTargetSlots,nativeMultiTargetScore
} from './effects';

export interface NativeAiCandidateScanState {
  width:number;
  height:number;
  occupancy:ArrayLike<number>;
  mapLayerA:Uint8Array;
  mapLayerB:Uint8Array;
  battleRecords:readonly {bytes:Uint8Array}[];
  candidates:number[];
}

/**
 * Original 0x437A04 single-cell AI candidate scan.
 *
 * Flag bit 7 suppresses both map-layer writes. Flag bit 0 selects same-side
 * candidates when clear and opposing-side candidates when set. The marker
 * branch writes one at map-layer-B offset 0xC80.
 */
export const nativeScanAiCandidateCell=defineNativeFunction(
  {
    address:'0x00437A04',
    name:'FUN_00437a04',
    evidence:'docs/native-main/pseudocode/00437a04.c'
  },
  (
    x:number,y:number,actorSlot:number,flags:number,mode:number,
    state:NativeAiCandidateScanState
  ):void=>{
    const px=x&0xff,py=y&0xff;
    if(px>=state.width||py>=state.height)return;
    const index=py*state.width+px;
    if(((flags>>>0)&0x80)===0){
      if(index>=state.mapLayerA.length-0x12c0||index>=state.mapLayerB.length){
        throw new RangeError('Native AI candidate map layer is truncated');
      }
      state.mapLayerA[0x12c0+index]=actorSlot&0xff;
      state.mapLayerB[index]=actorSlot&0xff;
    }
    if((mode&0xff)===0){
      const occupant=nativeMapOccupancyAt(
        px,py,state.width,state.height,state.occupancy
      );
      if(occupant===0xff)return;
      const actor=state.battleRecords[actorSlot&0xff];
      const target=state.battleRecords[occupant];
      if(!actor||!target)return;
      const same=(
        nativeActorFriendlyByte04(actor)
        ===nativeActorFriendlyByte04(target)
      );
      if(
        (((flags>>>0)&1)===0?!same:same)
        &&nativeWindowDword10(target)>>>0!==0
      )state.candidates.push(occupant);
    }else{
      if(index+0xc80>=state.mapLayerB.length){
        throw new RangeError('Native AI candidate marker layer is truncated');
      }
      state.mapLayerB[0xc80+index]=1;
    }
  }
);

/** Original 0x437BFA four-cardinal-direction candidate scan. */
export const nativeScanAiCandidateCardinals=defineNativeFunction(
  {
    address:'0x00437BFA',
    name:'FUN_00437bfa',
    evidence:'docs/native-main/pseudocode/00437bfa.c'
  },
  (
    position:{x:number;y:number},flags:number,mode:number,actorSlot:number,
    scan:NativeAiCandidateScanState,mapPosition:NativeMapPositionState,
    host:NativeMapPositionHost
  ):void=>{
    for(let direction=0;direction<4;direction++){
      nativeAdvanceMapPosition(
        mapPosition,position,direction,
        scan.width,scan.height,host
      );
      if(mapPosition.x!==0xff){
        nativeScanAiCandidateCell(
          mapPosition.x,mapPosition.y,actorSlot,flags,mode,scan
        );
      }
    }
  }
);

const NATIVE_AI_DIAGONAL_OFFSETS=[[1,-1],[1,1],[-1,1],[-1,-1]] as const;

/** Original 0x437C7A four-diagonal-direction candidate scan. */
export const nativeScanAiCandidateDiagonals=defineNativeFunction(
  {
    address:'0x00437C7A',
    name:'FUN_00437c7a',
    evidence:'docs/native-main/pseudocode/00437c7a.c'
  },
  (
    position:{x:number;y:number},flags:number,mode:number,actorSlot:number,
    scan:NativeAiCandidateScanState
  ):void=>{
    for(const [dx,dy] of NATIVE_AI_DIAGONAL_OFFSETS){
      nativeScanAiCandidateCell(
        (position.x+dx)&0xff,(position.y+dy)&0xff,
        actorSlot,flags,mode,scan
      );
    }
  }
);

/** Original 0x437CE9 complete-map candidate scan. */
export const nativeScanAiCandidateMap=defineNativeFunction(
  {
    address:'0x00437CE9',
    name:'FUN_00437ce9',
    evidence:'docs/native-main/pseudocode/00437ce9.c'
  },
  (
    actorSlot:number,flags:number,mode:number,
    scan:NativeAiCandidateScanState
  ):void=>{
    for(let y=0;y<scan.height;y++){
      for(let x=0;x<scan.width;x++){
        nativeScanAiCandidateCell(
          x,y,actorSlot,flags,mode,scan
        );
      }
    }
  }
);

export interface NativeAiAttackScoreInput {
  currentHp:number;maxHp:number;predictedDamage:number;attackerMode:number;targetFlags:number;
  targetIdentity:number;leaderMatch:boolean;covered:boolean;sameSide:boolean;candidateRisk:boolean;targetSlot?:number;
  specialRangeScore?:number;
}

/**
 * Original 0x435BF2 position-candidate append. Out-of-bounds and empty cells
 * return the input cursor unchanged. Mode 0 selects the opposite faction,
 * mode 1 selects the same faction and mode 2 accepts every occupied slot.
 */
export const nativeAppendAiPositionCandidate=defineNativeFunction(
  {
    address:'0x00435BF2',
    name:'FUN_00435bf2',
    evidence:'docs/native-main/pseudocode/00435bf2.c'
  },
  (input:{
    actor:{bytes:Uint8Array};
    x:number;y:number;mode:number;
    width:number;height:number;occupancy:ArrayLike<number>;
    battleRecords:readonly {bytes:Uint8Array}[];
    output:Uint8Array;outputIndex:number;
  }):number=>{
    const {x,y,width,height,occupancy}=input;
    if(!nativeMapCellInBounds(x,y,width,height))return input.outputIndex;
    const slot=nativeMapOccupancyAt(x,y,width,height,occupancy);
    if(slot===0xff)return input.outputIndex;
    const candidate=input.battleRecords[slot];
    if(!candidate)return input.outputIndex;
    const sourceFriendly=nativeActorFriendlyByte04(input.actor);
    const targetFriendly=nativeActorFriendlyByte04(candidate);
    const mode=input.mode&255;
    const accepted=mode===0
      ?sourceFriendly!==targetFriendly
      :mode===1?sourceFriendly===targetFriendly:mode===2;
    if(!accepted)return input.outputIndex;
    if(input.outputIndex>=input.output.length){
      throw new RangeError('Native AI candidate output is truncated');
    }
    input.output[input.outputIndex]=slot;
    return input.outputIndex+1;
  }
);

/** Original 0x43FFED -> 0x43B470 -> 0x4077D0 class filtering. */
export function nativeAiClassFiltered(classId:number):boolean{
  return [8,9,10,11,18,19,20].includes(nativeClassMovementType(classId));
}

/** Original 0x438A20 ordinary score branch. */
export const nativeAiOrdinaryAttackScore=defineNativeFunction(
  {address:'0x00438A20',name:'FUN_00438A20',evidence:'native-ai-attack-score-validation.json'},
  (input:NativeAiAttackScoreInput):number=>{
    let score=0;
    if(!input.sameSide){
      score=2;
      if(input.predictedDamage>=input.currentHp)score=80;
      else if(Math.floor(input.predictedDamage*10/input.maxHp)!==0)score=16;
      else if(Math.floor(input.currentHp*100/input.maxHp)<41)score=16;
      else if(input.attackerMode===1)score=10;
    }
    if(input.targetFlags&8)score+=8;
    if(score!==0&&input.targetIdentity<174)score+=input.leaderMatch||input.targetSlot===35?8:4;
    if(input.covered&&score<75)return 0;
    if(input.specialRangeScore!==undefined)score=input.specialRangeScore;
    if(input.candidateRisk&&score>1)score-=1;
    return Math.max(0,score);
  }
);

export interface NativeAiCandidateUnit {id:string;side:string;hp:number;x:number;y:number;nativeHidden?:boolean;}

/** Original 0x437A04 candidate boundary. */
export function nativeAiCandidates<T extends NativeAiCandidateUnit>(actor:T,units:T[],width:number,height:number,relation:'opposing'|'allied'='opposing'):T[]{
  return units.filter(target=>{
    if(target===actor||target.hp<=0||target.nativeHidden)return false;
    if(target.x<0||target.y<0||target.x>=width||target.y>=height)return false;
    const same=target.side===actor.side;
    return relation==='allied'?same:!same;
  });
}

export function nearestNativeCandidate<T extends NativeAiCandidateUnit>(actor:T,units:T[],width:number,height:number):T|undefined{
  return nativeAiCandidates(actor,units,width,height).sort((a,b)=>
    (Math.abs(a.x-actor.x)+Math.abs(a.y-actor.y))-(Math.abs(b.x-actor.x)+Math.abs(b.y-actor.y))||a.id.localeCompare(b.id))[0];
}

/** Original 0x438965 selector. */
export const selectNativeAiCandidate=defineNativeFunction(
  {
    address:'0x00438965',
    name:'FUN_00438965',
    evidence:'native-ai-candidate-selection-validation.json'
  },
  (candidates:readonly number[],scoreFor:(slot:number)=>number):{score:number;target:number}=>{
    let score=0,target=255;
    for(const slot of candidates){
      if(slot<0||slot>=115)break;
      const value=scoreFor(slot)&255;
      if(value>score){score=value;target=slot;}
    }
    return {score,target};
  }
);

export interface NativeAiOccupant {slot:number;groupSlot:number;hp:number;x:number;y:number;}

export function collectNativeAdjacentCandidates(origin:{x:number;y:number},shape:number,width:number,height:number,actorGroupSlot:number,occupants:NativeAiOccupant[]):number[]{
  const kind=shape&127;
  const offsets=kind===0
    ?[[0,-1],[1,0],[0,1],[-1,0]]
    :kind===1
      ?[[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]]
      :targetShapes.shapes.find(row=>row.id===kind)?.offsets;
  if(!offsets)throw new RangeError(`Unknown native ordered AI shape ${shape}`);
  const result:number[]=[];
  for(const [dx,dy] of offsets){
    const x=origin.x+dx,y=origin.y+dy;
    if(x<0||y<0||x>=width||y>=height)continue;
    const occupant=occupants.find(row=>row.x===x&&row.y===y);
    if(occupant&&occupant.hp!==0&&(occupant.groupSlot<35)!==(actorGroupSlot<35))result.push(occupant.slot);
  }
  return result;
}

/** Original 0x420422 outer faction predicate. */
export function nativeTargetRelation(
  actorSlot:number,targetSlot:number,relation:number,
  actorAffiliationByte04?:number,targetAffiliationByte04?:number
):boolean{
  const actorFriendly=(actorAffiliationByte04??actorSlot)<35;
  const targetFriendly=(targetAffiliationByte04??targetSlot)<35;
  if(relation===0)return actorFriendly!==targetFriendly;
  if(relation===1)return actorFriendly===targetFriendly;
  return true;
}

export interface NativeTurnActor {
  slot:number;
  unitId:number;
  x?:number;
  y?:number;
  hp:number;
  mp?:number;
  maxHp:number;
  maxMp?:number;
  direction?:number;
  classId:number;
  attackMode:number;
  actorFlags:number;
  nativeHidden:boolean;
  statusClass?:number;
  occupancyMarker?:number;
  terrainRelationClass?:boolean;
  nativeUnitByte2b?:number;
  aiOrderByte?:number;
}

function nativeAiClassType(classId:number):number{
  return nativeClassMovementType(classId);
}

function nativeAiClassGroupFilter(classId:number):boolean{
  return [8,9,10,11,18,19,20].includes(nativeAiClassType(classId));
}

/** Original 0x43FFED actor class filter through 0x4077D0. */
export const nativeActorClassFiltered=defineNativeFunction(
  {
    address:'0x0043FFED',
    name:'FUN_0043ffed',
    evidence:'docs/native-main/pseudocode/0043ffed.c'
  },
  (classId:number):boolean=>nativeAiClassGroupFilter(classId)
);

/** Original 0x43B470 class-to-movement-type accessor. */
export const nativeActorMovementType=defineNativeFunction(
  {
    address:'0x0043B470',
    name:'FUN_0043b470',
    evidence:'docs/native-main/pseudocode/0043b470.c'
  },
  (
    actor:{bytes:Uint8Array},host:NativeCharacterRecordHost
  ):number=>nativeMovementType(
    host.characterRecord(nativeReadFirstDwordActor(actor))
  )
);

export interface NativeLowHealthActor {
  unitId:number;
  hp:number;
  maxHp:number;
  classByte2b:number;
  movementType:number;
}

/** Original 0x43A1F4 low-health predicate. */
export const nativeActorLowHealth=defineNativeFunction(
  {
    address:'0x0043A1F4',
    name:'FUN_0043a1f4',
    evidence:'docs/native-main/pseudocode/0043a1f4.c'
  },
  (actor:NativeLowHealthActor):boolean=>{
    if(actor.hp===0)return false;
    if(actor.unitId<0xae)return actor.hp<=Math.floor(actor.maxHp*2/5);
    if((actor.classByte2b&255)===0x31||(actor.movementType&255)===0x32)return false;
    return actor.hp<=Math.floor(actor.maxHp/5);
  }
);

export interface NativeAiRangeWriteHost {
  width:number;
  height:number;
  actorTable:readonly {bytes:Uint8Array}[];
  occupancy:ArrayLike<number>;
  actorMap:Uint8Array;
  rangeMap:Uint8Array;
  candidates:number[];
}

export interface NativeAiRangeDataHost {
  characterRecord(unitId:number):{bytes:Uint8Array};
  items:readonly NativeItemAttribute[];
  classes:readonly RangeClass[];
}

export interface NativeAiRangeMapHost
  extends NativeAiRangeWriteHost,NativeAiRangeDataHost {
  terrain:Uint8Array;
  dangerMap:Uint8Array;
  temporaryFlag:number;
  setTemporaryFlag(value:number):void;
  state4c:number;
  state28:number;
  state20:number;
  state44:number;
}

function nativeAiRangeActor(
  actor:{bytes:Uint8Array},host:NativeAiRangeDataHost
):RangeActor{
  const character=host.characterRecord(nativeReadFirstDwordActor(actor));
  return{
    classId:nativeUnitByte2b(character),
    equipmentSlots:[0,1,2].map(index=>({
      slot:index,itemId:nativeTripleByte2e(character,index)
    })),
    x:actor.bytes[6]??0xff,
    y:actor.bytes[7]??0xff
  };
}

function nativeAiLowHealth(
  actor:{bytes:Uint8Array},host:NativeAiRangeMapHost
):boolean{
  const unitId=nativeReadFirstDwordActor(actor);
  const character=host.characterRecord(unitId);
  return nativeActorLowHealth({
    unitId,
    hp:nativeWindowDword10(actor),
    maxHp:nativeCharacterMaxHp(character,{items:host.items}),
    classByte2b:nativeUnitByte2b(character),
    movementType:nativeActorMovementType(
      actor,{characterRecord:host.characterRecord}
    )
  });
}

function nativeFillAiAttackRange(
  actor:{bytes:Uint8Array},origin:{x:number;y:number},
  shape:number,host:NativeAiRangeWriteHost
):void{
  host.candidates.length=0;
  const scan:NativeAiCandidateScanState={
    width:host.width,height:host.height,occupancy:host.occupancy,
    mapLayerA:host.actorMap,mapLayerB:host.rangeMap,
    battleRecords:host.actorTable,candidates:host.candidates
  };
  const slot=actor.bytes[4]??0xff;
  const normalizedShape=shape&127;
  const cells=normalizedShape===10
    ?Array.from({length:host.width*host.height},(_,index)=>index)
    :normalizedShape===11?[]:nativeOrderedShapeOffsets(normalizedShape)
      .flatMap(([dx,dy])=>{
        const x=origin.x+dx,y=origin.y+dy;
        return x<0||y<0||x>=host.width||y>=host.height
          ?[]:[y*host.width+x];
      });
  for(const cell of cells){
    nativeScanAiCandidateCell(
      cell%host.width,Math.trunc(cell/host.width),
      slot,0,0,scan
    );
  }
}

/**
 * Original 0x43A28A AI range/danger map setup. The first map is filled with
 * 0xFF and receives each living opposing actor's 0x436586 shape; the second
 * map starts at zero and receives +0x32 on terrain relation cells for a
 * low-health actor whose mode is neither 2 nor 4.
 */
export const nativeInitializeAiRangeMaps=defineNativeFunction(
  {
    address:'0x0043A28A',
    name:'FUN_0043a28a',
    evidence:
      'docs/native-main/pseudocode/0043a28a.c; map storage is a host sink'
  },
  (actor:{bytes:Uint8Array},_parameter:number,host:NativeAiRangeMapHost):void=>{
    const shape=nativeAttackRange(
      nativeAiRangeActor(actor,host),[...host.items],[...host.classes]
    )&0xff;
    host.setTemporaryFlag(0);
    host.rangeMap.fill(0xff,0,host.width*host.height);
    for(let slot=0;slot<0x73;slot++){
      const candidate=host.actorTable[slot];
      if(
        !candidate
        ||nativeActorFriendlyByte04(candidate)===nativeActorFriendlyByte04(actor)
        ||nativeRecordByte0c(candidate)!==2
      )continue;
      const origin={
        x:candidate.bytes[6]??0xff,y:candidate.bytes[7]??0xff
      };
      nativeFillAiAttackRange(candidate,origin,shape,host);
    }

    host.dangerMap.fill(0,0,host.width*host.height);
    if(nativeAiLowHealth(actor,host)){
      const mode=nativeRecordByte0e(actor);
      if(mode!==2&&mode!==4){
        for(let y=0;y<host.height;y++){
          for(let x=0;x<host.width;x++){
            const index=y*host.width+x;
            if(nativeEffectRelationClass(host.terrain[index]??0xff)!==0){
              host.dangerMap[index]=(host.dangerMap[index]!+0x32)&0xff;
            }
          }
        }
        host.setTemporaryFlag(host.temporaryFlag|1);
      }
    }
    host.state4c=0;
    host.state28=0xff;
    host.state20=0xff;
    host.state44=0xff;
  }
);

export interface NativeAiPathTargetHost {
  actorTable:readonly {bytes:Uint8Array}[];
  fallbackPosition:Uint8Array;
  state1c:number;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x43A7C9 AI path-target selection. The mode-shape-8 scan falls
 * back to the mode-wide scan, then verifies reachability through shape 2 and
 * builds the path before committing the shape-4 target.
 */
export const nativeSelectAiPathTarget=defineNativeFunction(
  {
    address:'0x0043A7C9',
    name:'FUN_0043a7c9',
    evidence:'docs/native-main/pseudocode/0043a7c9.c'
  },
  (
    actor:{bytes:Uint8Array},modeValue:number,
    host:NativeAiPathTargetHost
  ):void=>{
    const mode=modeValue&0xff;
    const x=actor.bytes[6]??0xff,y=actor.bytes[7]??0xff;
    let slot=host.call(
      '438308',actor,x|(y<<8),mode,8,0xff,0xff,1
    )&0xff;
    if(slot===0xff){
      slot=host.call(
        '438308',actor,x|(y<<8),0xff,8,0xff,0xff,1
      )&0xff;
      if(slot===0xff){
        host.fallbackPosition[0]=x;
        host.fallbackPosition[1]=y;
        return;
      }
      const target=host.actorTable[slot];
      if(!target)throw new RangeError(`Native AI target slot ${slot} is missing`);
      const targetX=target.bytes[6]??0xff,targetY=target.bytes[7]??0xff;
      let reachable=host.call(
        '438308',actor,targetX|(targetY<<8),0xff,2,x,y,1
      )&0xff;
      if(reachable!==1){
        reachable=host.call(
          '438308',actor,targetX|(targetY<<8),0xff,2,x,y,0
        )&0xff;
      }
      if(reachable!==0xff){
        host.call(
          '437e2e',actor,targetX|(targetY<<8),x|(y<<8),mode,1
        );
        host.call(
          '438308',actor,x|(y<<8),mode,4,0xff,0xff,1
        );
      }
      return;
    }
    host.state1c=1;
    host.call('438308',actor,x|(y<<8),mode,4,0xff,0xff,1);
  }
);

export interface NativeAiExecutePathHost {
  targetPosition:Uint8Array;
  width:number;
  height:number;
  pathContext(actor:{bytes:Uint8Array}):{
    width:number;height:number;costs:number[];
    actors:CostActor[];actorCost:CostActor;items:ItemCategory[];
    occupancyAt?(x:number,y:number):number;
  };
  call(address:string,...args:unknown[]):number|Promise<number>;
}

/**
 * Original 0x43A956 AI path execution. It builds the 0xFF-mode path from the
 * actor cell to DAT_004B2C20, optionally performs the preparatory 0x441488
 * action, advances one map step per path byte, then sets flag 4 and refreshes
 * the source occupancy.
 */
export const nativeExecuteAiPath=defineNativeFunction(
  {
    address:'0x0043A956',
    name:'FUN_0043a956',
    evidence:'docs/native-main/pseudocode/0043a956.c'
  },
  async (actor:{bytes:Uint8Array},host:NativeAiExecutePathHost):Promise<void>=>{
    if(nativeRecordByte0c(actor)!==2)return;
    if(host.targetPosition[0]===0xff)return;
    const origin={x:actor.bytes[6]??0xff,y:actor.bytes[7]??0xff};
    const target={
      x:host.targetPosition[0]!,y:host.targetPosition[1]!
    };
    if(nativePositionsEqual(
      {bytes:host.targetPosition},
      {bytes:Uint8Array.of(actor.bytes[6]??0xff,actor.bytes[7]??0xff)}
    )!==0)return;
    const context=host.pathContext(actor);
    const path=nativeMovementPath(
      context.width,context.height,context.costs,context.actors,
      context.actorCost,target.x,target.y,context.items,
      context.occupancyAt?{occupancyAt:context.occupancyAt}:undefined
    );
    if(path.length===0||path[0]===-1)return;
    const hiddenFlag=nativeUnitFlagMask(actor,0x80);
    if(!hiddenFlag){
      await host.call('441488',actor,0,0xff,0xff);
    }else{
      await host.call('45503f',0x004b4250,actor.bytes[6]!,actor.bytes[7]!);
    }
    await host.call('442ae4',actor);
    let delayCounter=0;
    let index=0;
    let current={x:actor.bytes[6]??0xff,y:actor.bytes[7]??0xff};
    while(nativePositionsEqual(
      {bytes:host.targetPosition},
      {bytes:Uint8Array.of(actor.bytes[6]??0xff,actor.bytes[7]??0xff)}
    )===0){
      const direction=path[index++]??-1;
      if(direction<0)break;
      const next=nativeAdvanceMapPosition(
        {initialized:true,x:0,y:0},current,direction,host.width,host.height,
        {initialize:()=>{}}
      );
      if(next.x===0xff)continue;
      await host.call('44201b',actor,direction);
      actor.bytes[6]=next.x;
      actor.bytes[7]=next.y;
      current={x:next.x,y:next.y};
      if(!hiddenFlag&&delayCounter>99)delayCounter++;
    }
    if(!hiddenFlag)nativeSetRecordByte0dBits(actor,4);
    await host.call('442abb',actor);
    await host.call('44a88a',0x004b3d08);
  }
);

export interface NativeAiTargetActionHost
  extends NativeAiRangeWriteHost,NativeAiRangeDataHost {
  equipmentTables:NativeEquipmentTables;
  terrain:ArrayLike<number>;
  actorTableRecord(movementType:number):{bytes:Uint8Array};
  leaderIdentity:number;
  commitTargetAction?(actor:{bytes:Uint8Array}):void;
  traceTargetScores?(scores:ReadonlyArray<{slot:number;score:number}>):void;
  call(address:string,...args:unknown[]):number|Promise<number>;
}

function nativeAiEquipmentSlots(
  character:{bytes:Uint8Array}
):NativeAttributeSlot[]{
  return[0,1,2].map(index=>({
    slot:index,itemId:nativeTripleByte2e(character,index),
    byte1:character.bytes[0x2f+index*3]??0xff
  }));
}

function nativeAiCombatStats(
  actor:{bytes:Uint8Array},host:NativeAiTargetActionHost
):CombatStats{
  const character=host.characterRecord(nativeReadFirstDwordActor(actor));
  const equipmentSlots=nativeAiEquipmentSlots(character);
  const x=actor.bytes[6]??0xff,y=actor.bytes[7]??0xff;
  const adaptation=nativeActorTerrainAdaptation(
    actor,
    {x,y,width:host.width,height:host.height,terrain:host.terrain},
    {
      characterRecord:host.characterRecord,
      actorTableRecord:host.actorTableRecord
    }
  );
  return{
    slot:actor.bytes[4]??0,
    attack:Math.min(400,nativeActorStatModifier(
      nativeEquipmentAttribute0Value(
        character,equipmentSlots,[...host.items]
      ),
      actor.bytes[0x18]??3
    )),
    defense:Math.min(400,nativeActorStatModifier(
      nativeEquipmentAttribute1Value(
        character,equipmentSlots,[...host.items]
      ),
      actor.bytes[0x19]??3
    )),
    adaptation,
    nativeLevel:character.bytes[0x2c]??0,
    hp:nativeWindowDword10(actor),
    mp:0,
    agility:0,
    luck:0,
    classId:nativeUnitByte2b(character),
    statusFlags:actor.bytes[0x1e]??0,
    actorFlags:actor.bytes[0x0d]??0,
    equipmentSlots
  };
}

function nativeAiTargetCoversActor(
  target:{bytes:Uint8Array},actor:{bytes:Uint8Array},
  host:NativeAiTargetActionHost
):boolean{
  const shape=nativeAttackRange(
    nativeAiRangeActor(target,host),
    [...host.items],[...host.classes]
  );
  const cells=nativeRangeCells(
    {x:target.bytes[6]??0xff,y:target.bytes[7]??0xff},
    shape,false,host.width,host.height
  );
  return cells.includes(
    (actor.bytes[7]??0xff)*host.width+(actor.bytes[6]??0xff)
  );
}

export function nativeAiAttackTargetScore(
  actor:{bytes:Uint8Array},targetSlot:number,
  host:NativeAiTargetActionHost
):number{
  const target=host.actorTable[targetSlot];
  if(!target)return 0;
  const actorStats=nativeAiCombatStats(actor,host);
  const targetStats=nativeAiCombatStats(target,host);
  const targetCharacter=host.characterRecord(
    nativeReadFirstDwordActor(target)
  );
  const targetIdentity=nativeReadFirstDwordActor(target);
  const currentHp=nativeWindowDword10(target);
  const maxHp=nativeCharacterMaxHp(
    targetCharacter,{items:host.items}
  );
  const predictedDamage=nativeOrdinaryDamage(
    actorStats,targetStats,[...host.items]
  );
  const input={
    currentHp,maxHp,predictedDamage,
    attackerMode:nativeRecordByte0e(actor),
    targetFlags:nativeUnitStateMask(target,8),
    targetIdentity,targetSlot,
    leaderMatch:targetIdentity===(host.leaderIdentity&0xffff),
    covered:false,
    sameSide:
      nativeActorFriendlyByte04(actor)===nativeActorFriendlyByte04(target),
    candidateRisk:false
  };
  const baseScore=nativeAiOrdinaryAttackScore(input);
  const targetShape=nativeCharacterAttackTargetShape(actor,{
    characterRecord:host.characterRecord,
    hasPlusEquipment:character=>nativeHasEquipmentCategory(
      nativeAiEquipmentSlots(character),host.items,0x2b
    ),
    plusValue:character=>nativeEquipmentEffectValue(
      character,0x2b,host.equipmentTables
    )
  });
  let specialRangeScore:number|undefined;
  if(targetShape!==0xff&&targetShape!==0){
    const occupants=host.actorTable.flatMap((record,slot)=>{
      if(!record||nativeWindowDword10(record)===0)return [];
      return[{
        slot,x:record.bytes[6]??0xff,y:record.bytes[7]??0xff,
        hp:nativeWindowDword10(record),
        nativeHidden:nativeUnitFlagMask(record,0x80)
      }];
    });
    const targets=nativeEffectRangeTargetSlots({
      actorSlot:actor.bytes[4]??0,targetSlot,
      shape:targetShape,targetKind:1,occupants,
      width:host.width,height:host.height
    });
    specialRangeScore=nativeMultiTargetScore({
      targets,baseScore,category:0,effectId:0xff,
      predictedDamage,targetCurrentHp:currentHp,targetMaxHp:maxHp,
      targetState:target.bytes[0x18]??0,targetFlags:target.bytes[0x1e]??0,
      eligibleMask:0,actorIdentity:targetIdentity,
      statsForSlot:slot=>{
        const record=host.actorTable[slot];
        if(!record)throw new RangeError(`Missing native AI score slot ${slot}`);
        return{
          currentHp:nativeWindowDword10(record),
          maxHp:nativeCharacterMaxHp(
            host.characterRecord(nativeReadFirstDwordActor(record)),
            {items:host.items}
          ),
          state18:record.bytes[0x18]??0,
          state19:record.bytes[0x19]??0,
          flags1e:record.bytes[0x1e]??0
        };
      },
      predictedDamageForSlot:slot=>{
        const record=host.actorTable[slot];
        if(!record)return 0;
        return nativeOrdinaryDamage(
          actorStats,nativeAiCombatStats(record,host),[...host.items]
        );
      }
    });
  }
  return nativeAiOrdinaryAttackScore({
    ...input,
    covered:nativeActorClassFiltered(actorStats.classId),
    candidateRisk:nativeAiTargetCoversActor(target,actor,host),
    specialRangeScore
  });
}

/**
 * Original 0x43AAFB AI target action. The 0x12C0+0x640 map is cleared before
 * the attack shape scan. A usable target enters the forced action branch; a
 * dead primary target with the native equipment predicate triggers one map
 * rebuild and secondary target scan before flags 2 and 4 are committed.
 */
export const nativeExecuteAiTargetAction=defineNativeFunction(
  {
    address:'0x0043AAFB',
    name:'FUN_0043aafb',
    evidence:
      'docs/native-main/pseudocode/0043aafb.c; actor-table storage and ' +
      'result presentation calls are host sinks'
  },
  async (actor:{bytes:Uint8Array},host:NativeAiTargetActionHost):Promise<void>=>{
    if(host.actorMap.length<0x12c0+0x640){
      throw new RangeError('Native AI target map is truncated');
    }
    host.actorMap.fill(0xff,0x12c0,0x12c0+0x640);
    nativeQueryObjectClass(actor,host);
    const origin={x:actor.bytes[6]??0xff,y:actor.bytes[7]??0xff};
    const rangeActor=nativeAiRangeActor(actor,host);
    const shape=nativeAttackRange(
      rangeActor,[...host.items],[...host.classes]
    );
    nativeFillAiAttackRange(actor,origin,shape,host);
    const targetScores:Array<{slot:number;score:number}>=[];
    let target=selectNativeAiCandidate(
      host.candidates,slot=>{
        const score=nativeAiAttackTargetScore(actor,slot,host)&255;
        targetScores.push({slot,score});
        return score;
      }
    ).target&0xff;
    host.traceTargetScores?.(targetScores);
    const hidden=nativeUnitFlagMask(actor,0x80);
    const mode=nativeRecordByte0e(actor);
    if(hidden||mode===4)return;
    const character=host.characterRecord(nativeReadFirstDwordActor(actor));
    const itemId=nativeTripleByte2e(character,0);
    if(nativeEquipmentSlotEligibility(
      character,itemId,host.equipmentTables.itemRecord(itemId),
      host.equipmentTables
    )===0)return;
    if(target===0xff||nativeUnitFlagMask(actor,2)||mode===4)return;

    const actorSlot=actor.bytes[4]!&0xff;
    let targetActor=host.actorTable[target];
    if(!targetActor)throw new RangeError(`Native AI action target ${target} is missing`);
    await host.call('435829',actorSlot,target);
    await host.call('441488',actor,1,target,0xff);
    await host.call('4064f1',0x004927f0,actorSlot,target);
    if(
      nativeWindowDword10(targetActor)===0
      &&nativeHasEquipmentCategory(
        rangeActor.equipmentSlots,host.items,0x2e
      )
    ){
      host.actorMap.fill(0xff,0x12c0,0x12c0+0x640);
      nativeFillAiAttackRange(actor,origin,shape,host);
      target=selectNativeAiCandidate(
        host.candidates,slot=>nativeAiAttackTargetScore(actor,slot,host)
      ).target&0xff;
      if(target!==0xff){
        targetActor=host.actorTable[target];
        if(!targetActor)throw new RangeError(`Native AI retry target ${target} is missing`);
        await host.call('435829',actorSlot,target);
        await host.call('4064f1',0x004927f0,actorSlot,target);
      }
    }
    if(host.commitTargetAction){
      host.commitTargetAction(actor);
    }else{
      nativeSetRecordByte0dBits(actor,2);
      nativeSetRecordByte0dBits(actor,4);
      await host.call('453b13',0x004b4250);
    }
  }
);

export interface NativeAiStatusMessageHost {
  auxiliaryContext(actor:{bytes:Uint8Array}):{
    x:number;y:number;sideLeft:boolean;
    actors:readonly NativeAuxiliaryActor[];
    occupancy:ArrayLike<number>;width:number;height:number;
  }|undefined;
  characterRecord(unitId:number):{bytes:Uint8Array};
  equipmentSlots(unitId:number):readonly EquipmentSlot[];
  items:readonly ItemCategory[];
  rng:NativeGameRng;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x43C7D6 AI status-message controller. The 0x9E branch terminates
 * immediately; masks 2/4/8/0x10 emit their native message ids, with the mask-8
 * branch using max(10, value mod 15) and suppressing the remaining 0x90 branch
 * when that derived value is zero.
 */
export const nativeDispatchAiStatusMessage=defineNativeFunction(
  {
    address:'0x0043C7D6',
    name:'FUN_0043c7d6',
    evidence:'docs/native-main/pseudocode/0043c7d6.c'
  },
  (actor:{bytes:Uint8Array},host:NativeAiStatusMessageHost):void=>{
    if(nativeRecordByte0c(actor)!==2)return;
    const emit=(id:number)=>{
      host.call('45aa5c',nativeReadFirstDwordActor(actor),6,id,1);
    };
    const auxiliary=host.auxiliaryContext(actor);
    if(
      nativeMenuByte1e(actor)!==0
      &&auxiliary
      &&nativeAuxiliaryPresentation(auxiliary).length!==0
    ){
      emit(0x9e);
      return;
    }
    const value=nativeResolveAiBehaviorValue(actor,1,host)&0xff;
    if(
      nativeUnitStateMask(actor,2)!==0
      &&nativeRandomChance(host.rng,value)
    )emit(0x82);
    if(
      nativeUnitStateMask(actor,4)!==0
      &&nativeRandomChance(host.rng,value)
    )emit(0x84);
    let skipRemaining=false;
    if(nativeUnitStateMask(actor,8)!==0){
      if(value!==100){
        const derived=Math.max(
          10,nativeUnsignedFloorSubtract(value,15)&0xff
        );
        if(!nativeRandomChance(host.rng,derived)){
          skipRemaining=true;
        }else{
          emit(0x88);
        }
      }else{
        emit(0x88);
      }
    }
    if(
      !skipRemaining&&nativeUnitStateMask(actor,0x10)!==0
      &&nativeRandomChance(host.rng,value)
    ){
      emit(0x90);
    }
  }
);

export interface NativeAiTerrainProbeHost {
  width:number;
  height:number;
  map:Uint8Array;
  terrain:Uint8Array;
  actorTable:readonly {bytes:Uint8Array}[];
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x4401A8 AI cell compatibility probe. The 0xC80-offset map stores
 * an actor slot; empty or non-status-1 cells fall through to the 0x43F7CF
 * terrain adaptation probe.
 */
export const nativeProbeAiTerrainCell=defineNativeFunction(
  {
    address:'0x004401A8',
    name:'FUN_004401a8',
    evidence:'docs/native-main/pseudocode/004401a8.c'
  },
  (
    actor:unknown,point:{x:number;y:number},host:NativeAiTerrainProbeHost
  ):number=>{
    const x=point.x&0xff,y=point.y&0xff;
    const slot=host.map[0xc80+y*host.width+x]??0xff;
    if(
      slot===0xff
      ||nativeRecordByte0c(host.actorTable[slot]!)===1
    ){
      const terrain=nativeMapTerrainAt(
        x,y,host.width,host.height,host.terrain
      );
      if((host.call('43f7cf',actor,terrain)&0xff)!==0xff)return 1;
    }
    return 0;
  }
);

export interface NativeAiTargetPositionHost {
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x440252 AI target-position settle. A -1 pending byte compares
 * +9/+6, copies the current pair and writes presentation byte 3; otherwise it
 * forwards byte 4 and the pending byte to 0x4402FC.
 */
export const nativeSettleAiTargetPosition=defineNativeFunction(
  {
    address:'0x00440252',
    name:'FUN_00440252',
    evidence:'docs/native-main/pseudocode/00440252.c'
  },
  (actor:{bytes:Uint8Array},host:NativeAiTargetPositionHost):boolean=>{
    const pending=actor.bytes[8]??0xff;
    if(pending===0xff){
      if(nativePositionsEqual(
        {bytes:actor.bytes.subarray(9,11)},
        {bytes:actor.bytes.subarray(6,8)}
      )===0)return false;
      const mode=nativeRecordByte0e(actor);
      if(mode===0||mode===4){
        actor.bytes[9]=actor.bytes[6]??0xff;
        actor.bytes[10]=actor.bytes[7]??0xff;
        nativeSetBoundedEffectState(actor,3);
      }
      return true;
    }
    return (host.call(
      '4402fc',actor.bytes[4]??0xff,pending
    )&0xffffffff)!==0;
  }
);

export interface NativeAiActorTurnState {
  targetPosition:Uint8Array;
  targetSlot:number;
  targetKind:number;
  pendingActorTarget:number;
  state1c:number;
  temporaryFlag:number;
  specialEnd:boolean;
}

export interface NativeAiActorTurnHost {
  state:NativeAiActorTurnState;
  actorRecord(slot:number):{bytes:Uint8Array};
  call(address:string,...args:unknown[]):unknown;
}

function readActorU8(actor:{bytes:Uint8Array},offset:number):number{
  const value=actor.bytes[offset];
  if(value===undefined){
    throw new RangeError('Native AI actor record is truncated');
  }
  return value;
}

function copyCoordinate(
  destination:Uint8Array,source:ArrayLike<number>
):void{
  if(destination.length<2){
    throw new RangeError('Native AI coordinate buffer is truncated');
  }
  destination[0]=source[0]??0xff;
  destination[1]=source[1]??0xff;
}

/**
 * Original 0x43AD1C per-actor AI turn state machine. Native leaf calls remain
 * ordered through the host; map storage, presentation and the shared target
 * globals are explicit integration inputs.
 */
export const nativeRunAiActorTurn43ad1c=defineNativeFunction(
  {
    address:'0x0043AD1C',
    name:'FUN_0043ad1c',
    evidence:
      'docs/native-main/pseudocode/0043ad1c.c; native leaf execution, map ' +
      'storage and presentation are host inputs'
  },
  async (
    actor:{bytes:Uint8Array},rangeParameter:number,
    host:NativeAiActorTurnHost
  ):Promise<void>=>{
    const state=host.state;
    const call=(address:string,...args:unknown[])=>
      host.call(address,...args);
    const hidden=nativeUnitFlagMask(actor,0x80);
    const budget=hidden
      ?100
      :Number(call('43f74f',actor))&0xff;
    state.pendingActorTarget=0xff;
    state.state1c=0;
    call('45f650',0x004b5df0,nativeReadFirstDwordActor(actor));

    const pending=readActorU8(actor,8);
    if(pending!==0xff){
      const pendingActor=host.actorRecord(pending);
      if(nativeRecordByte0c(pendingActor)!==2){
        actor.bytes[8]=0xff;
        call('442669',actor,1);
      }
    }

    if(
      nativeRecordByte0c(actor)!==2
      ||nativeUnitFlagMask(actor,2)
      ||nativeUnitStateMask(actor,8)
    )return;

    call('43a28a',actor,rangeParameter);
    const current=actor.bytes.subarray(6,8);
    const local={
      target:new Uint8Array(2),
      pending:new Uint8Array(2)
    };
    const mode=nativeRecordByte0e(actor);

    const routeTarget=(target:Uint8Array)=>{
      call('437e2e',actor,target,current,budget,1);
      call(
        '438308',actor,current,budget,4,0xff,0xff,1
      );
    };
    const reachableAndRoute=(target:Uint8Array,routeMode:number)=>{
      const first=Number(call(
        '438308',actor,target,0xff,2,current[0],current[1],routeMode
      ))&0xff;
      if(first===0xff)return false;
      routeTarget(target);
      return true;
    };

    if(
      (state.temporaryFlag&1)===0
      ||hidden
      // `param_1` is `uint *`, so the recovered `param_1[1]` test is
      // actor byte +0x04 rather than the upper unit-ID byte +0x01.
      ||readActorU8(actor,4)===0x23
    ){
      switch(mode){
        case 0:
        case 4:{
          const actorTarget=readActorU8(actor,8);
          if(actorTarget===0xff){
            copyCoordinate(local.target,actor.bytes.subarray(9,11));
          }else{
            const targetActor=host.actorRecord(actorTarget);
            copyCoordinate(local.target,targetActor.bytes.subarray(6,8));
            const targetMode=nativeRecordByte0e(targetActor);
            if(targetMode===0||targetMode===4){
              call('43b490',targetActor,local.pending);
              copyCoordinate(state.targetPosition,local.pending);
            }
          }
          if(!hidden){
            const slot=Number(call(
              '438308',actor,current,budget,8,0xff,0xff,1
            ))&0xff;
            if(actorTarget===0xff||slot!==actorTarget){
              call(
                '438178',local.target,10,readActorU8(actor,4)
              );
              if(!reachableAndRoute(local.target,1)){
                const fallback=Number(call(
                  '438308',actor,local.target,0xff,2,
                  current[0],current[1],0
                ))&0xff;
                if(fallback===0xff){
                  call('43a7c9',actor,budget);
                }else{
                  routeTarget(local.target);
                }
              }
            }else{
              call(
                  '438178',local.target,0x14,readActorU8(actor,4)
              );
              call(
                '438308',actor,current,budget,4,0xff,0xff,1
              );
            }
          }else{
            const routed=Number(call(
              '438308',actor,current,0xff,2,
              local.target[0],local.target[1],1
            ))&0xff;
            if(routed===1){
              copyCoordinate(state.targetPosition,local.target);
            }else{
              const fallback=Number(call(
                '438308',actor,current,0xff,2,
                local.target[0],local.target[1],0
              ))&0xff;
              if(fallback===0){
                copyCoordinate(state.targetPosition,current);
                copyCoordinate(actor.bytes.subarray(9,11),current);
              }else{
                copyCoordinate(state.targetPosition,local.target);
              }
            }
          }
          break;
        }
        case 1:
          call('43a7c9',actor,budget);
          break;
        case 2:
          call(
            '438308',actor,current,0,4,0xff,0xff,1
          );
          copyCoordinate(state.targetPosition,current);
          break;
        case 3:{
          const slot=Number(call(
            '438308',actor,current,budget,8,0xff,0xff,1
          ))&0xff;
          if(slot===0xff){
            copyCoordinate(state.targetPosition,current);
          }else{
            call(
              '438308',actor,current,budget,4,0xff,0xff,1
            );
          }
          break;
        }
      }
    }else{
      const friendly=Boolean(call('406710',actor));
      if(!friendly){
        const leader=host.actorRecord(0x4b313c);
        if(nativeRecordByte0c(leader)===2){
          copyCoordinate(local.target,leader.bytes.subarray(6,8));
        }else{
          local.target[0]=0xff;
          local.target[1]=0xff;
        }
      }else{
        const slotZero=host.actorRecord(0);
        copyCoordinate(local.target,slotZero.bytes.subarray(6,8));
      }
      if(local.target[0]===0xff){
        call('43a7c9',actor,budget);
      }else{
        call(
          '438178',local.target,10,readActorU8(actor,4)
        );
        if(!reachableAndRoute(local.target,1)){
          const fallback=Number(call(
            '438308',actor,local.target,0xff,2,
            current[0],current[1],0
          ))&0xff;
          if(fallback===0xff){
            call('43a7c9',actor,budget);
          }else{
            routeTarget(local.target);
          }
        }
      }
    }

    await call('43a956',actor);
    call('440252',actor);
    if(!hidden&&mode!==4){
      if((state.targetKind&0xff)===0xff){
        await call('43aafb',actor);
      }else{
        await call(
          '441488',actor,2,state.targetSlot&0xff,
          state.targetKind&0xff
        );
        // The native 0x43DC99 path applies its target-resource writes before
        // 0x43AD1C returns to the side loop. The browser host implements the
        // same path asynchronously, so the pending target transaction must be
        // awaited before the next actor is scored.
        await call('43dc99',actor,state.targetKind&0xff);
        if((state.targetKind&0xff)===0x39)state.specialEnd=true;
      }
    }
    if(!hidden&&nativeUnitFlagMask(actor,4)){
      call('442718',actor,2);
    }
  }
);

export interface NativeAiBehaviorValueHost {
  characterRecord(unitId:number):{bytes:Uint8Array};
  equipmentSlots(unitId:number):readonly EquipmentSlot[];
  items:readonly ItemCategory[];
}

/**
 * Original 0x43C738 AI behavior value. Mode zero returns 60 minus the
 * character selector for classes below 0x33, otherwise 10. Other modes test
 * equipment category 0x14 and return 100 when present, else the selector.
 */
export const nativeResolveAiBehaviorValue=defineNativeFunction(
  {
    address:'0x0043C738',
    name:'FUN_0043c738',
    evidence:'docs/native-main/pseudocode/0043c738.c'
  },
  (
    actor:{bytes:Uint8Array},modeValue:number,
    host:NativeAiBehaviorValueHost
  ):number=>{
    const unitId=nativeReadFirstDwordActor(actor);
    const character=host.characterRecord(unitId);
    const value=nativePaletteSelector41def0(character,0)&0xff;
    if((modeValue|0)===0){
      return value<0x33?nativeClampDifference(0x3c,value):10;
    }
    return nativeHasEquipmentCategory(
      host.equipmentSlots(unitId),host.items,0x14
    )?100:value;
  }
);

export interface NativeAiAdjacentOccupancyHost {
  width:number;
  height:number;
  occupancy:Uint8Array;
  actorTable:readonly {bytes:Uint8Array}[];
}

/**
 * Original 0x4402FC four-direction occupancy probe. It starts from the actor
 * cell and returns one when any cardinal neighbour contains the requested slot.
 */
export const nativeProbeAdjacentActorOccupancy=defineNativeFunction(
  {
    address:'0x004402FC',
    name:'FUN_004402fc',
    evidence:'docs/native-main/pseudocode/004402fc.c'
  },
  (
    slotValue:number,targetSlot:number,host:NativeAiAdjacentOccupancyHost
  ):number=>{
    const actor=host.actorTable[slotValue&0xff];
    if(!actor)throw new RangeError(`Native adjacent-probe actor ${slotValue&0xff} is missing`);
    if((targetSlot&0xff)===0xff)return 0;
    const origin={x:actor.bytes[6]??0xff,y:actor.bytes[7]??0xff};
    for(let direction=0;direction<4;direction++){
      const next=nativeAdvanceMapPosition(
        {initialized:true,x:0,y:0},origin,direction,host.width,host.height,
        {initialize:()=>{}}
      );
      if(next.x===0xff)continue;
      if(nativeMapOccupancyAt(
        next.x,next.y,host.width,host.height,host.occupancy
      )===(targetSlot&0xff))return 1;
    }
    return 0;
  }
);

/** Original 0x43FF54 class-side byte +0x05 predicate. */
export const nativeActorClassByte5Empty=defineNativeFunction(
  {
    address:'0x0043FF54',
    name:'FUN_0043ff54',
    evidence:'docs/native-main/pseudocode/0043ff54.c'
  },
  (recordOrValue:number|{bytes:Uint8Array}):boolean=>{
    const value=typeof recordOrValue==='number'
      ?recordOrValue
      :recordOrValue.bytes[5];
    if(value===undefined)throw new RangeError('Native actor byte +0x05 is missing');
    return (value&255)===0;
  }
);

function nativeAiState10Filter(actor:NativeTurnActor):boolean{
  if(actor.hp===0)return false;
  if(actor.unitId<0xae)return actor.hp<=Math.floor(actor.maxHp*2/5);
  if(actor.nativeUnitByte2b===0x31||nativeAiClassType(actor.classId)===50)return false;
  return actor.hp<=Math.floor(actor.maxHp/5);
}

function nativeAiWeaponGroupFilter(classId:number):boolean{
  const type=nativeAiClassType(classId);
  // 0x44005D accepts movement type 2 or 4/5. Type 3 belongs to the later
  // 0x43FF6E long-frame pass, not this weapon-group pass.
  return type===2||type===4||type===5;
}

/** Original 0x44005D weapon-group actor predicate. */
export const nativeAiWeaponGroup=defineNativeFunction(
  {address:'0x0044005D',name:'FUN_0044005d',evidence:'docs/native-main/pseudocode/0044005d.c'},
  (classId:number):boolean=>nativeAiWeaponGroupFilter(classId)
);

/** Original 0x4400A2 two-handed weapon-group class predicate. */
export const nativeAiTwoHandedWeaponGroup=defineNativeFunction(
  {
    address:'0x004400A2',
    name:'FUN_004400a2',
    evidence:'docs/native-main/pseudocode/004400a2.c'
  },
  (classId:number):boolean=>[2,4].includes(nativeAiClassType(classId))
);

/** Original 0x4400E1 broad weapon-path class predicate. */
export const nativeAiWeaponPathGroup=defineNativeFunction(
  {
    address:'0x004400E1',
    name:'FUN_004400e1',
    evidence:'docs/native-main/pseudocode/004400e1.c'
  },
  (classId:number):boolean=>
    [0,1,7,9,10,14,15,18].includes(nativeAiClassType(classId))
);

/** DAT_00486408: native weapon-class ordering table. */
export const NATIVE_WEAPON_CLASS_ORDER=Uint8Array.from([
  0x19,0x00,0x12,0x0d,0x03,0x04,0x01,0x02,0x07,
  0x0f,0x0e,0x06,0x0c,0x10,0x11,0x05,0x0b,0x08,
  0x0a,0x09,0x13,0x14,0x17,0x18,0x15,0x16,0x1a
]);

/** Original 0x407872 weapon-class ordering value. */
export const nativeWeaponClassOrder=defineNativeFunction(
  {
    address:'0x00407872',
    name:'FUN_00407872',
    evidence:'docs/native-main/pseudocode/00407872.c'
  },
  (classId:number):number=>{
    const value=classId&255;
    const movement=nativeAiClassType(value);
    let index=0;
    while(index<0x1b&&movement!==NATIVE_WEAPON_CLASS_ORDER[index])index++;
    let order=(0x1b-index)*3;
    if(value<0x27)order+=value%3;
    return order&255;
  }
);

/** Original 0x45DD32 weapon-class order comparator, second minus first. */
export const nativeCompareWeaponClassOrder=defineNativeFunction(
  {
    address:'0x0045DD32',
    name:'FUN_0045dd32',
    evidence:'docs/native-main/pseudocode/0045dd32.c'
  },
  (
    first:number,second:number,characters:readonly {bytes:Uint8Array}[]
  ):number=>{
    const a=characters[first&255],b=characters[second&255];
    if(!a||!b)throw new RangeError('Native character class-order record is missing');
    return (nativeWeaponClassOrder(b.bytes[0x2b]??0)&255)
      -(nativeWeaponClassOrder(a.bytes[0x2b]??0)&255);
  }
);

function nativeAiMovementGroupFilter(classId:number):boolean{
  return [0,3,4,11,13,17,20].includes(nativeAiClassType(classId));
}

/** Original 0x44F980 actor AI-order byte +0x0B write. */
export const nativeSetAiOrderByte=defineNativeFunction(
  {address:'0x0044F980',name:'FUN_0044f980',evidence:'docs/native-main/pseudocode/0044f980.c'},
  (actor:NativeTurnActor,order:number):number=>{
    actor.aiOrderByte=order&255;
    return actor.aiOrderByte;
  }
);

/**
 * Original 0x44DA7A. Six ordered passes assign actor byte +0x0B. Inputs
 * without recovered native fields use their zero/255 sentinel values.
 */
export const nativeAiActionOrder=defineNativeFunction(
  {
    address:'0x0044DA7A',
    name:'FUN_0044da7a',
    evidence:'docs/native-main/pseudocode/0044da7a.c'
  },
  (
    actors:readonly NativeTurnActor[],enemyPhase:boolean
  ):Map<number,number>=>{
    const order=new Map<number,number>();
    const minimum=enemyPhase?0x23:0;
    const maximum=enemyPhase?0x73:0x23;
    const sideActors=actors
      .filter(actor=>actor.slot>=minimum&&actor.slot<maximum)
      .sort((first,second)=>first.slot-second.slot);
    // 0x44DA7A first writes 0xFF to every +0x0B record in the selected side
    // range. It never assigns order bytes to the opposite side.
    for(const actor of sideActors)nativeSetAiOrderByte(actor,0xff);
    let next=0;
    const passes:[((actor:NativeTurnActor)=>boolean),((actor:NativeTurnActor)=>boolean),
      ((actor:NativeTurnActor)=>boolean),((actor:NativeTurnActor)=>boolean),
      ((actor:NativeTurnActor)=>boolean),((actor:NativeTurnActor)=>boolean)]=[
      actor=>actor.terrainRelationClass===true,
      nativeAiState10Filter,
      actor=>nativeAiClassGroupFilter(actor.classId)&&nativeAiClassType(actor.classId)!==9,
      actor=>nativeAiWeaponGroup(actor.classId),
      actor=>nativeAiMovementGroupFilter(actor.classId),
      ()=>true
    ];
    for(const pass of passes){
      for(const actor of sideActors){
        if(actor.aiOrderByte!==0xff||(actor.statusClass??2)!==2)continue;
        if(!pass(actor))continue;
        nativeSetAiOrderByte(actor,next);
        order.set(actor.slot,next++);
      }
    }
    return order;
  }
);

/**
 * Original 0x44E851 actor-selection subset. Phase 0 scans slots 0..34 and
 * phase 1 scans 35..114. Each order index is visited before processing actors.
 */
export const nativeAiPhaseOrder=defineNativeFunction(
  {address:'0x0044E851',name:'FUN_0044e851',evidence:'docs/native-main/pseudocode/0044e851.c'},
  (
    actors:readonly NativeTurnActor[],phase:0|1,
    order:ReadonlyMap<number,number>,
    control?:{
      state:NativeBattleSelectionState;
      host:NativeBattleSelectionLoopHost;
    }
  ):number[]=>{
    if(control){
      runBattleSelectionLoop(control.state,control.host);
      return [];
    }
    const minimum=phase===0?0:0x23;
    const maximum=phase===0?0x23:0x73;
    const eligible=actors.filter(actor=>{
      if(actor.slot<minimum||actor.slot>=maximum||actor.hp<=0||actor.nativeHidden)return false;
      if((actor.statusClass??2)!==2)return false;
      if(actor.attackMode===7)return false;
      if((actor.actorFlags&4)!==0||(actor.actorFlags&2)!==0)return false;
      return order.has(actor.slot);
    });
    return eligible.sort((a,b)=>
      (order.get(a.slot)!-order.get(b.slot)!)||(a.slot-b.slot)
    ).map(actor=>actor.slot);
  }
);

export interface NativeAiCellScoreInput {
  baseScore:number;
  attackScore:number;
  effectScore:number;
  terrainScore:number;
  sameCell:boolean;
  disabled:boolean;
  actionMode:number;
  effectBlocked:boolean;
  occupied:number;
  excluded:boolean;
  currentMaximum:number;
  attackTarget:number;
  effectTarget:number;
  effectKind:number;
  currentTarget:number;
  currentKind:number;
  currentPosition:readonly [number,number];
}

export interface NativeAiCellScoreResult {
  score:number;
  maximum:number;
  target:number;
  kind:number;
  position:[number,number];
  updated:boolean;
}

/**
 * Original 0x43A529 score aggregation. Cell coordinates are supplied by the
 * caller; the validated matrix uses native cardinally ordered candidate [4,5].
 */
export const nativeAggregateAiCellScore=defineNativeFunction(
  {
    address:'0x0043A529',
    name:'FUN_0043a529',
    evidence:'native-ai-cell-score-validation.json'
  },
  (input:NativeAiCellScoreInput,cell:[number,number]=[4,5]):NativeAiCellScoreResult=>{
    let score=input.baseScore&255,attack=0,effect=0;
    let maximum=input.currentMaximum&255,target=input.currentTarget&255;
    let kind=input.currentKind&255;
    let position:[number,number]=[input.currentPosition[0]&255,input.currentPosition[1]&255];
    const occupied=input.occupied&255;
    if(occupied===0xff||input.sameCell){
      if(!input.disabled){
        if((input.actionMode&255)!==4){
          attack=input.attackScore&255;
          if(!input.effectBlocked)effect=input.effectScore&255;
          score=(score+Math.max(attack,effect))&255;
        }
        score=Math.min(255,score+(input.terrainScore&255));
        if(input.sameCell&&attack===0)score=Math.min(255,score+1);
      }
      if(input.excluded)score=0;
      if(score>maximum){
        maximum=score;
        if(effect>attack){
          target=input.effectTarget&255;
          kind=input.effectKind&255;
        }else{
          target=input.attackTarget&255;
          kind=0xff;
        }
        position=[cell[0]&255,cell[1]&255];
      }
    }
    return {
      score,maximum,target,kind,position,
      updated:score>input.currentMaximum
    };
  }
);

/** Original 0x43A4BF terrain/occupancy reward. */
export const nativeAiTerrainScore=defineNativeFunction(
  {
    address:'0x0043A4BF',
    name:'FUN_0043a4bf',
    evidence:'docs/native-main/pseudocode/0043a4bf.c'
  },
  (terrain:number,adaptation:number):number=>{
    const terrainClass=terrain&255;
    if(terrainClass>=18&&terrainClass<=22)return 8;
    const value=adaptation&255;
    return value>10?value-10:0;
  }
);

export interface NativeAiResultInput {
  active:boolean;
  actorFlag0x80:boolean;
  actorFlag0x04:boolean;
  actorFlag0x08:boolean;
  actorFlag0x02:boolean;
  actionMode:number;
  resultKind:number;
  resultTarget:number;
}

export interface NativeAiResultConsumption {
  processTargets:boolean;
  action:'none'|'attack'|'effect';
  target:number;
  effectKind:number;
  specialEnd:boolean;
  afterCalls:[string,string];
  setActorFlag0x02:boolean;
}

/** The result-consumption tail of the complete 0x43AD1C state machine. */
export function nativeConsumeAiActionResult(
  input:NativeAiResultInput
):NativeAiResultConsumption{
    const afterCalls:['0x0043A956','0x00440252']=['0x0043A956','0x00440252'];
    if(!input.active||input.actorFlag0x02||input.actorFlag0x08){
      return {
        processTargets:false,action:'none',target:input.resultTarget&255,
        effectKind:input.resultKind&255,specialEnd:false,afterCalls,setActorFlag0x02:false
      };
    }
    const effectKind=input.resultKind&255;
    return {
      processTargets:true,
      action:effectKind===0xff?'attack':'effect',
      target:input.resultTarget&255,
      effectKind,
      specialEnd:effectKind===0x39,
      afterCalls,
      setActorFlag0x02:!input.actorFlag0x80&&input.actorFlag0x04
    };
}

/** Original 0x436586 range-cell geometry with native map clipping. */
export const nativeRangeCells=defineNativeFunction(
  {
    address:'0x00436586',
    name:'FUN_00436586',
    evidence:'native-target-shapes.json'
  },
  (origin:{x:number;y:number},shapeValue:number,includeOrigin:boolean,width:number,height:number):number[]=>{
    const shape=shapeValue&127;
    if(shape===11)return includeOrigin?[origin.y*width+origin.x]:[];
    if(shape===10){
      return Array.from({length:width*height},(_,index)=>index);
    }
    const row=targetShapes.shapes.find(entry=>entry.id===shape);
    if(!row)throw new Error(`Unknown native target shape ${shape}`);
    const cells=new Set<number>();
    for(const [dx,dy] of row.offsets){
      const x=origin.x+dx,y=origin.y+dy;
      if(x<0||y<0||x>=width||y>=height)continue;
      cells.add(y*width+x);
    }
    if(includeOrigin)cells.add(origin.y*width+origin.x);
    return [...cells].sort((a,b)=>a-b);
  }
);

export interface NativeRangeOccupant {
  slot:number;
  x:number;
  y:number;
  hp:number;
  nativeHidden?:boolean;
  affiliationByte04?:number;
}

const NATIVE_TARGET_DIAGONALS=[[1,-1],[1,1],[-1,1],[-1,-1]] as const;

function nativeOrderedShapeOffsets(shape:number):readonly number[][]{
  const cross=[[0,-1],[1,0],[0,1],[-1,0]];
  const axes=(radius:number)=>[
    [-radius,0],[radius,0],[0,-radius],[0,radius]
  ];
  const stripeValues=[-1,0,1];
  const stripes=(radius:number)=>[
    ...stripeValues.flatMap(value=>[
      [value,-radius],[value,radius]
    ]),
    ...stripeValues.flatMap(value=>[
      [radius,value],[-radius,value]
    ])
  ];
  const third=[
    ...NATIVE_TARGET_DIAGONALS,...stripes(2),...axes(3)
  ];
  const fourth=[
    ...NATIVE_TARGET_DIAGONALS,...stripes(2),...stripes(3),
    [-2,-2],[2,2],[2,-2],[-2,2],...axes(4)
  ];
  const ring=(radius:number)=>{
    const points:number[][]=[];
    for(let y=-radius;y<=radius;y++){
      for(let x=-radius;x<=radius;x++){
        if(Math.abs(x)+Math.abs(y)===radius)points.push([x,y]);
      }
    }
    return points;
  };
  return ({
    0:cross,
    1:[...cross,...NATIVE_TARGET_DIAGONALS],
    2:[...NATIVE_TARGET_DIAGONALS,...axes(2)],
    3:third,
    4:fourth,
    5:[...cross,...axes(2)],
    6:[...cross,...NATIVE_TARGET_DIAGONALS,...axes(2)],
    7:ring(4),
    8:[...ring(4),...ring(5)],
    9:axes(2),
    11:[],
    12:[...cross,...third],
    13:[...cross,...fourth],
    14:Array.from({length:3},(_,value)=>value-1).flatMap(value=>[
      [-3,value],[3,value],[value,-3],[value,3]
    ]),
    15:Array.from({length:5},(_,value)=>value-2).flatMap(value=>[
      [value,-3],[value,3],[-3,value],[3,value]
    ])
  } as Record<number,number[][]>)[shape]??[];
}

export function nativeShapeTargetSlots(
  actorSlot:number,origin:{x:number;y:number},shape:number,relation:number,
  includeOrigin:boolean,occupants:readonly NativeRangeOccupant[],
  width:number,height:number,occupancy?:ArrayLike<number>
):number[]{
  const result:number[]=[];
  const actorAffiliationByte04=occupants.find(
    row=>row.slot===actorSlot
  )?.affiliationByte04;
  const normalizedShape=shape&127;
  const cells:number[]=[];
  if(includeOrigin)cells.push(origin.y*width+origin.x);
  if(normalizedShape===10){
    cells.push(...Array.from(
      {length:width*height},(_,index)=>index
    ));
  }else{
    for(const [dx,dy] of nativeOrderedShapeOffsets(normalizedShape)){
      const x=origin.x+dx,y=origin.y+dy;
      if(x<0||y<0||x>=width||y>=height)continue;
      cells.push(y*width+x);
    }
  }
  for(const cell of cells){
    const x=cell%width,y=Math.floor(cell/width);
    const occupancySlot=occupancy?nativeMapOccupancyAt(
      x,y,width,height,occupancy
    ):undefined;
    const occupant=occupancySlot===undefined
      ?occupants.find(row=>row.x===x&&row.y===y&&row.hp>0&&!row.nativeHidden)
      :occupancySlot===0xff?undefined:occupants.find(row=>
        row.slot===occupancySlot&&row.hp>0&&!row.nativeHidden
      );
    if(!occupant||!nativeTargetRelation(
      actorSlot,occupant.slot,relation&255,
      actorAffiliationByte04,occupant.affiliationByte04
    ))continue;
    result.push(occupant.slot);
  }
  return result;
}

/** Original 0x436586 return selection after the ordered candidate list. */
export function nativePreferredShapeTarget(
  candidates:readonly number[],preferredValue:number
):number{
  const preferred=preferredValue&255;
  if(candidates.includes(preferred))return preferred;
  return candidates.length===0?0xff:candidates[candidates.length-1]!&255;
}

export interface NativeModeRangeTargetInput {
  actorSlot:number;
  origin:{x:number;y:number};
  mode:number;
  relation:number;
  occupants:readonly NativeRangeOccupant[];
  occupancy?:ArrayLike<number>;
  width:number;
  height:number;
  directionTarget?:{x:number;y:number};
}

/** DAT_0048DF68: eight native ordered (dx,dy) dwords. */
const NATIVE_MODE_OFFSETS=[[0,-1],[1,0],[0,1],[-1,0],
  [1,-1],[1,1],[-1,1],[-1,-1]] as const;

/** Original 0x435D06 mode-selected range-to-slot list with faction filtering. */
export const nativeRangeTargetSlots=defineNativeFunction(
  {
    address:'0x00435D06',
    name:'FUN_00435d06',
    evidence:'docs/native-main/pseudocode/00435d06.c'
  },
  (input:NativeModeRangeTargetInput):number[]=>{
    const result:number[]=[];
    const actorAffiliationByte04=input.occupants.find(
      row=>row.slot===(input.actorSlot&255)
    )?.affiliationByte04;
    const append=(x:number,y:number):void=>{
      if(x<0||y<0||x>=input.width||y>=input.height)return;
      const occupancySlot=input.occupancy?nativeMapOccupancyAt(
        x,y,input.width,input.height,input.occupancy
      ):undefined;
      const occupant=occupancySlot===undefined
        ?input.occupants.find(row=>
          row.x===x&&row.y===y&&row.hp>0&&!row.nativeHidden
        )
        :occupancySlot===0xff?undefined:input.occupants.find(row=>
          row.slot===occupancySlot&&row.hp>0&&!row.nativeHidden
        );
      if(!occupant||!nativeTargetRelation(
        input.actorSlot,occupant.slot,input.relation&255,
        actorAffiliationByte04,occupant.affiliationByte04
      ))return;
      result.push(occupant.slot);
    };
    const mode=input.mode&255;
    if(mode===0)return result;
    if(mode===1||mode===2||mode===3){
      const count=mode===1?4:8;
      for(let index=0;index<count;index++){
        const [dx,dy]=NATIVE_MODE_OFFSETS[index]!;
        append(input.origin.x+dx,input.origin.y+dy);
      }
      if(mode===3){
        append(input.origin.x+2,input.origin.y);
        append(input.origin.x-2,input.origin.y);
        append(input.origin.x,input.origin.y+2);
        append(input.origin.x,input.origin.y-2);
      }
      return result;
    }
    if(mode===4||mode===5){
      const source=input.occupants.find(row=>row.slot===(input.actorSlot&255));
      const target=input.directionTarget??{x:source?.x??0xff,y:source?.y??0xff};
      const dx=target.x===input.origin.x?0:target.x<input.origin.x?1:-1;
      const dy=target.y===input.origin.y?0:target.y<input.origin.y?1:-1;
      if(mode===4){
        append(input.origin.x+dx,input.origin.y+dy);
      }else{
        let x=input.origin.x,y=input.origin.y;
        for(let step=0;step<5;step++){
          x+=dx;y+=dy;
          append(x,y);
        }
      }
      return result;
    }
    if(mode===6){
      for(const [dx,dy] of NATIVE_MODE_OFFSETS)append(
        input.origin.x+dx,input.origin.y+dy
      );
      for(let offset=0;offset<3;offset++){
        append(input.origin.x-1+offset,input.origin.y-2);
        append(input.origin.x-1+offset,input.origin.y+2);
      }
      for(let offset=0;offset<3;offset++){
        append(input.origin.x-2,input.origin.y-1+offset);
        append(input.origin.x+2,input.origin.y-1+offset);
      }
      append(input.origin.x+3,input.origin.y);
      append(input.origin.x-3,input.origin.y);
      append(input.origin.x,input.origin.y+3);
      append(input.origin.x,input.origin.y-3);
    }
    return result;
  }
);

export interface NativeAiActionCounterState {
  bytes:Uint8Array;
}

export interface NativeAiActionCounterHost {
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x43C975 action-animation counters. Six byte counters at
 * +0x18..+0x1D alternate between 0/1 and 4/5 through the native thresholds;
 * values 2 and 4 trigger action 3, while value 3 remains unchanged.
 */
export const nativeUpdateAiActionCounters43c975=defineNativeFunction(
  {
    address:'0x0043C975',name:'FUN_0043c975',
    evidence:'docs/native-main/pseudocode/0043c975.c'
  },
  (
    state:NativeAiActionCounterState,
    host:NativeAiActionCounterHost
  ):void=>{
    if(state.bytes.length<0x1e){
      throw new RangeError('Native AI action-counter state is truncated');
    }
    if(host.call('418c90',state)!==2)return;
    const thresholds=[
      host.call('43c738',state,0)&0xff,
      host.call('43c738',state,1)&0xff
    ];
    const unitId=new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    ).getUint32(0,true);
    const offsets=[0x18,0x19,0x1a,0x1b,0x1c,0x1d];
    for(let slot=0;slot<offsets.length;slot++){
      const offset=offsets[slot]!;
      const value=state.bytes[offset]!&0xff;
      if(value<5){
        if(value<2){
          state.bytes[offset]=value+1;
        }else if(
          value===4&&host.call('47fb32',thresholds[0]!)!==0
        ){
          host.call('45aa5c',unitId,slot,3,1);
        }else if(
          value===2&&host.call('47fb32',thresholds[1]!)!==0
        ){
          host.call('45aa5c',unitId,slot,3,1);
        }
      }else{
        state.bytes[offset]=value-1;
      }
    }
  }
);

