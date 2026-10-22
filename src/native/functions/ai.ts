import {defineNativeFunction} from '../registry';
import {nativeMovementType} from './movement';
import targetShapes from '../../../data/rules/target-shapes.json';
import {
  runBattleSelectionLoop,
  type NativeBattleSelectionLoopHost,
  type NativeBattleSelectionState
} from './battleSelectionLoop';

export interface NativeAiAttackScoreInput {
  currentHp:number;maxHp:number;predictedDamage:number;attackerMode:number;targetFlags:number;
  targetIdentity:number;leaderMatch:boolean;covered:boolean;sameSide:boolean;candidateRisk:boolean;targetSlot?:number;
}

/** Original 0x43FFED -> 0x43B470 -> 0x4077D0 class filtering. */
export function nativeAiClassFiltered(classId:number):boolean{
  return [8,9,10,11,18,19,20].includes(nativeMovementType(classId));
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
    status:'partial',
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
  if(kind!==0&&kind!==1)throw new Error(`Unverified ordered AI shape ${shape}`);
  const offsets=kind===0?[[0,-1],[1,0],[0,1],[-1,0]]:[[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]];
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
export function nativeTargetRelation(actorSlot:number,targetSlot:number,relation:number):boolean{
  const actorFriendly=actorSlot<35,targetFriendly=targetSlot<35;
  if(relation===0)return actorFriendly!==targetFriendly;
  if(relation===1)return actorFriendly===targetFriendly;
  return true;
}

export interface NativeTurnActor {
  slot:number;
  unitId:number;
  hp:number;
  maxHp:number;
  classId:number;
  attackMode:number;
  actorFlags:number;
  nativeHidden:boolean;
  statusClass?:number;
  occupancyMarker?:number;
  nativeUnitByte2b?:number;
  aiOrderByte?:number;
}

function nativeAiClassType(classId:number):number{
  return nativeMovementType(classId);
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
  (classId:number):number=>nativeMovementType(classId)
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
    if((actor.classByte2b&255)===1||(actor.movementType&255)===0x32)return false;
    return actor.hp<=Math.floor(actor.maxHp/5);
  }
);

/** Original 0x43FF54 class-side byte +0x05 predicate. */
export const nativeActorClassByte5Empty=defineNativeFunction(
  {
    address:'0x0043FF54',
    name:'FUN_0043ff54',
    evidence:'docs/native-main/pseudocode/0043ff54.c'
  },
  (classByte5:number):boolean=>(classByte5&255)===0
);

function nativeAiState10Filter(actor:NativeTurnActor):boolean{
  if(actor.hp===0)return false;
  if(actor.unitId<0xae)return actor.hp<=Math.floor(actor.maxHp*2/5);
  if(actor.nativeUnitByte2b===1||nativeAiClassType(actor.classId)===50)return false;
  return actor.hp<=Math.floor(actor.maxHp/5);
}

function nativeAiWeaponGroupFilter(classId:number):boolean{
  const type=nativeAiClassType(classId);
  return type===2||type===3||type===4||type===5;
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
const NATIVE_WEAPON_CLASS_ORDER=Uint8Array.from([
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
    status:'partial',
    evidence:'docs/native-main/pseudocode/0044da7a.c'
  },
  (actors:readonly NativeTurnActor[]):Map<number,number>=>{
    const order=new Map<number,number>();
    let next=0;
    const passes:[((actor:NativeTurnActor)=>boolean),((actor:NativeTurnActor)=>boolean),
      ((actor:NativeTurnActor)=>boolean),((actor:NativeTurnActor)=>boolean),
      ((actor:NativeTurnActor)=>boolean),((actor:NativeTurnActor)=>boolean)]=[
      actor=>(actor.occupancyMarker??0xff)>=18&&(actor.occupancyMarker??0xff)<=22,
      nativeAiState10Filter,
      actor=>nativeAiClassGroupFilter(actor.classId)&&nativeAiClassType(actor.classId)!==9,
      actor=>nativeAiWeaponGroup(actor.classId),
      actor=>nativeAiMovementGroupFilter(actor.classId),
      ()=>true
    ];
    for(const pass of passes){
      for(const actor of actors){
        if(order.has(actor.slot)||actor.hp<=0||actor.nativeHidden
          ||(actor.statusClass??2)!==2)continue;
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
  {address:'0x0044E851',name:'FUN_0044e851',status:'partial',evidence:'docs/native-main/pseudocode/0044e851.c'},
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
  (occupancyMarker:number,adaptation:number):number=>{
    const marker=occupancyMarker&255;
    if(marker>=18&&marker<=22)return 8;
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

/**
 * Original 0x43AD1C result-consumption tail. Leaf presentation, movement, and
 * automatic target reconstruction remain separate explicit boundaries.
 */
export const nativeConsumeAiActionResult=defineNativeFunction(
  {
    address:'0x0043AD1C',
    name:'FUN_0043ad1c',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0043ad1c.c'
  },
  (input:NativeAiResultInput):NativeAiResultConsumption=>{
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
);

/** Original 0x436586 range-cell geometry with native map clipping. */
export const nativeRangeCells=defineNativeFunction(
  {
    address:'0x00436586',
    name:'FUN_00436586',
    status:'partial',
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
}

export function nativeShapeTargetSlots(
  actorSlot:number,origin:{x:number;y:number},shape:number,relation:number,
  includeOrigin:boolean,occupants:readonly NativeRangeOccupant[],width:number,height:number
):number[]{
  const result:number[]=[];
  for(const cell of nativeRangeCells(origin,shape,includeOrigin,width,height)){
    const x=cell%width,y=Math.floor(cell/width);
    const occupant=occupants.find(row=>row.x===x&&row.y===y&&row.hp>0&&!row.nativeHidden);
    if(!occupant||!nativeTargetRelation(actorSlot,occupant.slot,relation&255))continue;
    result.push(occupant.slot);
  }
  return result;
}

export interface NativeModeRangeTargetInput {
  actorSlot:number;
  origin:{x:number;y:number};
  mode:number;
  relation:number;
  occupants:readonly NativeRangeOccupant[];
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
    const append=(x:number,y:number):void=>{
      if(x<0||y<0||x>=input.width||y>=input.height)return;
      const occupant=input.occupants.find(row=>
        row.x===x&&row.y===y&&row.hp>0&&!row.nativeHidden
      );
      if(!occupant||!nativeTargetRelation(
        input.actorSlot,occupant.slot,input.relation&255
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

