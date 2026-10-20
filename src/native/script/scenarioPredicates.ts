import {defineNativeFunction} from '../registry';
import {
  nativeAttackRange,nativeInAttackRange,type RangeActor,type RangeClass,type TargetShape
} from '../functions/attackRange';
import type {ItemCategory} from '../functions/equipment';

export interface NativeScenarioActorCountRow {
  slot:number;
  faction:number;
  statusClass:number;
  x:number;
  y:number;
}

export interface NativeEexUnitCountInput {
  group:number;
  threshold:number;
  operator:number;
  region:boolean;
  left:number;
  top:number;
  right:number;
  bottom:number;
  actors:readonly NativeScenarioActorCountRow[];
}

function factionMatches(group:number,faction:number):boolean{
  if(group>=0&&group<=3)return faction===group;
  if(group===4)return faction===0||faction===1;
  if(group===5)return faction===2||faction===3;
  return group===6||group===0xffff;
}

export interface NativeScenarioFactionCountInput {
  factionGroup:number;
  region:boolean;
  left:number;
  top:number;
  right:number;
  bottom:number;
  actors:readonly NativeScenarioActorCountRow[];
}

/** Original 0x44C8E6 active status-class-2 faction counter. */
export const nativeScenarioFactionCount=defineNativeFunction(
  {
    address:'0x0044C8E6',
    name:'FUN_0044c8e6',
    evidence:'docs/reverse-engineering/battle-faction-counting.md'
  },
  (input:NativeScenarioFactionCountInput):number=>{
    let count=0;
    for(const actor of input.actors){
      if(actor.statusClass!==2)continue;
      if(input.region&&(actor.x<input.left||actor.x>input.right
        ||actor.y<input.top||actor.y>input.bottom))continue;
      if(factionMatches(input.factionGroup&0xffff,actor.faction&255))count++;
    }
    return count&255;
  }
);

/** Original 0x41149D unit-count predicate through 0x44C8E6. */
export const nativeEexUnitCountPredicate=defineNativeFunction(
  {
    address:'0x0041149D',
    name:'FUN_0041149d',
    evidence:'docs/reverse-engineering/native-eex-unit-count-validation.json'
  },
  (input:NativeEexUnitCountInput):0|1|5=>{
    if((input.threshold>>>0)===0x80000000)return 5;
    const count=nativeScenarioFactionCount({
      factionGroup:input.group,region:input.region,left:input.left,top:input.top,
      right:input.right,bottom:input.bottom,actors:input.actors
    });
    const threshold=input.threshold|0;
    if((input.operator&255)===0)return count>=threshold?1:0;
    if((input.operator&255)===1)return count<threshold?1:0;
    return count===threshold?1:0;
  }
);

export interface NativeScenarioSignalActor extends NativeScenarioActorCountRow {
  unitId:number;
}

export interface NativeScenarioRectangleActor extends NativeScenarioSignalActor {
  hp:number;
  friendly:boolean;
}

/** Original 0x45B4A5 live-unit rectangle selector. */
export const nativeUnitInRectangle=defineNativeFunction(
  {
    address:'0x0045B4A5',
    name:'FUN_0045b4a5',
    evidence:'docs/native-main/pseudocode/0045b4a5.c'
  },
  (selector:number,left:number,top:number,right:number,bottom:number,
    actors:readonly NativeScenarioRectangleActor[]):boolean=>{
    const value=selector&0xffff;
    if(value===0xffff)return false;
    for(const actor of actors){
      if(actor.statusClass!==2||actor.hp<=0)continue;
      if(actor.x<left||actor.x>right||actor.y<top||actor.y>bottom)continue;
      if(value===0x400||value===0x401&&actor.friendly
        ||value===0x402&&!actor.friendly||value===actor.unitId)return true;
    }
    return false;
  }
);

export interface NativeScenarioRelationActor extends RangeActor {
  unitId:number;
  hp:number;
  statusClass:number;
}

/** Original 0x45AFCA unit relation predicate. */
export const nativeEexUnitRelation=defineNativeFunction(
  {
    address:'0x0045AFCA',
    name:'FUN_0045afca',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045afca.c'
  },
  (firstUnitId:number,secondUnitId:number,mode:number,
    actors:readonly NativeScenarioRelationActor[],items:ItemCategory[],
    classes:RangeClass[],shapes:TargetShape[]):boolean=>{
    const first=actors.find(actor=>actor.unitId===(firstUnitId&0xffff));
    const second=actors.find(actor=>actor.unitId===(secondUnitId&0xffff));
    if(!first||!second||first.statusClass!==2||second.statusClass!==2
      ||first.hp<=0||second.hp<=0)return false;
    if((mode&255)!==0){
      return Math.abs(first.x-second.x)<=1&&Math.abs(first.y-second.y)<=1
        &&(first.x!==second.x||first.y!==second.y);
    }
    const firstRange=nativeAttackRange(first,items,classes);
    const secondRange=nativeAttackRange(second,items,classes);
    return nativeInAttackRange(first,second,firstRange,shapes)
      &&nativeInAttackRange(second,first,secondRange,shapes);
  }
);

/**
 * 0x44C658 signal path. Scenario-unit lookup callbacks are supplied by the
 * host; absent matches fall back to the native faction-5 count.
 */
export function nativeEexVictorySignal(
  actors:readonly NativeScenarioSignalActor[],mode=0,
  scenarioMatch:(unitId:number)=>boolean=()=>false
):boolean{
  if(mode!==0)return true;
  for(const actor of actors){
    if(actor.slot<35||(actor.statusClass!==3&&actor.statusClass!==4))continue;
    if(scenarioMatch(actor.unitId))return true;
  }
  return nativeScenarioFactionCount({
    factionGroup:5,region:false,left:0,top:0,right:0,bottom:0,actors
  })===0;
}

/** 0x44C74D signal path with the native first-unit and faction-0 fallbacks. */
export function nativeEexDefeatSignal(
  actors:readonly NativeScenarioSignalActor[],mode=0,
  scenarioMatch:(unitId:number)=>boolean=()=>false
):boolean{
  if(mode!==0)return true;
  for(const actor of actors){
    if(actor.slot>=36||(actor.statusClass!==3&&actor.statusClass!==4))continue;
    if(scenarioMatch(actor.unitId))return true;
  }
  const first=actors.find(actor=>actor.slot===0);
  if((first?.unitId??0xffff)===0){
    return actors.filter(actor=>actor.slot<16&&
      (actor.statusClass===1||actor.statusClass===2)).length===0;
  }
  return nativeScenarioFactionCount({
    factionGroup:0,region:false,left:0,top:0,right:0,bottom:0,actors
  })===0;
}

/** Original 0x411D63 victory-register predicate. */
export const nativeEexVictoryRegisterEquals=defineNativeFunction(
  {address:'0x00411D63',name:'FUN_00411d63',evidence:'docs/reverse-engineering/native-eex-config-predicate-validation.json'},
  (value:number):boolean=>(value>>>0)===1
);

/** Original 0x411D8E defeat-register predicate. */
export const nativeEexDefeatRegisterEquals=defineNativeFunction(
  {address:'0x00411D8E',name:'FUN_00411d8e',evidence:'docs/reverse-engineering/native-eex-config-predicate-validation.json'},
  (value:number):boolean=>(value>>>0)===1
);
