import {defineNativeFunction} from '../registry';
import {
  nativeAttackRange,type RangeActor,type RangeClass
} from '../functions/attackRange';
import type {ItemCategory} from '../functions/equipment';
import {
  nativeAdvanceMapPosition,nativeMapOccupancyAt
} from '../functions/movement';
import {
  nativeActionModeAvailable,nativeBattleCellMatchesActor
} from '../functions/battleActorUtility';
import {nativeActorSlotForUnit} from './additionalHandlers';
import {nativeRecordByte0c} from '../functions/accessors';
import {
  nativeReadFirstDwordActor,nativeTripleByte2e,nativePointerWord00
} from '../functions/miscNativeFunctions';
import {nativeWindowDword10,type NativeRecord} from '../functions/recordFields';
import {
  nativeCheckAllyDefeat,nativeCheckEnemyVictory,
  type NativeBattleTerminationActor,type NativeBattleTerminationHost
} from '../functions/battleTurn';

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

export interface NativeScenarioSignalHost {
  /** 0x44F840/0x44F880 copy dword one into interpreter row 5/6. */
  writeRegister(row:5|6,value:1):void;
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
    actors:readonly NativeScenarioRectangleActor[],
    runtimeModeIsThree=true):boolean=>{
    const value=selector&0xffff;
    if(!runtimeModeIsThree||value===0xffff)return false;
    for(const actor of actors){
      if(actor.statusClass!==2||actor.hp<=0)continue;
      if(actor.x<left||actor.x>right||actor.y<top||actor.y>bottom)continue;
      if(value===0x400||value===0x401&&actor.friendly
        ||value===0x402&&!actor.friendly||value===actor.unitId)return true;
    }
    return false;
  }
);

export interface NativeScenarioRelationHost {
  runtimeModeIsThree:boolean;
  width:number;
  height:number;
  characterRecords:readonly NativeRecord[];
  battleRecords:readonly {bytes:Uint8Array}[];
  occupancy:ArrayLike<number>;
  items:ItemCategory[];
  classes:RangeClass[];
  actionTable:readonly number[];
  applyRangeCells(
    actorSlot:number,origin:{x:number;y:number},
    shape:number,cells:readonly number[]
  ):void;
}

function relationActorRecord(
  slot:number,host:NativeScenarioRelationHost
):{bytes:Uint8Array}|undefined{
  return host.battleRecords[slot];
}

function relationRangeActor(
  slot:number,host:NativeScenarioRelationHost
):RangeActor{
  const actor=relationActorRecord(slot,host);
  if(!actor)throw new RangeError(`Native relation actor ${slot} is missing`);
  const character=host.characterRecords[nativeReadFirstDwordActor(actor)];
  if(!character)throw new RangeError('Native relation character record is missing');
  return{
    classId:character.bytes[0x2b]??0,
    equipmentSlots:[0,1,2].map(index=>({
      slot:index,itemId:nativeTripleByte2e(character,index)
    })),
    x:actor.bytes[6]??0xff,y:actor.bytes[7]??0xff
  };
}

function actorAtCell(
  x:number,y:number,host:NativeScenarioRelationHost
):{bytes:Uint8Array}|undefined{
  if(x<0||y<0||x>=host.width||y>=host.height)return undefined;
  const slot=nativeMapOccupancyAt(x,y,host.width,host.height,host.occupancy);
  return slot===0xff?undefined:host.battleRecords[slot];
}

/** Original 0x45AFCA unit relation predicate. */
export const nativeEexUnitRelation=defineNativeFunction(
  {
    address:'0x0045AFCA',
    name:'FUN_0045afca',
    evidence:'docs/native-main/pseudocode/0045afca.c'
  },
  (
    firstIdentity:number,secondValue:number,mode:number,
    host:NativeScenarioRelationHost
  ):boolean=>{
    if(!host.runtimeModeIsThree)return false;
    const firstCharacter=host.characterRecords[firstIdentity&0xffff];
    if(!firstCharacter)return false;
    const identities=host.battleRecords.map((actor,slot)=>({
      slot,unitId:nativeReadFirstDwordActor(actor),
      statusClass:nativeRecordByte0c(actor)
    }));
    const firstSlot=nativeActorSlotForUnit(
      nativePointerWord00(firstCharacter),identities,true
    );
    const first=relationActorRecord(firstSlot,host);
    if(!first||nativeRecordByte0c(first)!==2
      ||nativeWindowDword10(first)===0)return false;
    const firstX=first.bytes[6]??0xff,firstY=first.bytes[7]??0xff;
    if((secondValue>>>0)>=0x200){
      for(let direction=0;direction<8;direction++){
        const position=nativeAdvanceMapPosition(
          {initialized:false,x:0,y:0},{x:firstX,y:firstY},
          direction,host.width,host.height,{initialize:()=>{}}
        );
        if(position.x===0xff)continue;
        if(nativeBattleCellMatchesActor(
          secondValue&0xffff,position.x,position.y,
          {
            runtimeModeThree:()=>host.runtimeModeIsThree,
            battlefieldWidth:()=>host.width,
            battlefieldHeight:()=>host.height,
            nativeActorAt435884:(x,y)=>actorAtCell(x,y,host)
          }
        )!==0)return true;
      }
      return false;
    }
    const secondCharacter=host.characterRecords[secondValue&0xffff];
    if(!secondCharacter)return false;
    const secondSlot=nativeActorSlotForUnit(
      nativePointerWord00(secondCharacter),identities,true
    );
    const second=relationActorRecord(secondSlot,host);
    if(!second||nativeRecordByte0c(second)!==2
      ||nativeWindowDword10(second)===0)return false;
    let adjacent=false;
    for(let direction=0;direction<8;direction++){
      const position=nativeAdvanceMapPosition(
        {initialized:false,x:0,y:0},{x:firstX,y:firstY},
        direction,host.width,host.height,{initialize:()=>{}}
      );
      if(position.x===0xff)continue;
      if(nativeMapOccupancyAt(
        position.x,position.y,host.width,host.height,host.occupancy
      )===secondSlot){
        adjacent=true;
        break;
      }
    }
    if(!adjacent)return false;
    if((mode&255)!==0)return true;
    const shape=(slot:number):number=>nativeAttackRange(
      relationRangeActor(slot,host),host.items,host.classes
    )&255;
    const available=(slot:number,target:number):boolean=>
      nativeActionModeAvailable({
        actorSlot:slot,
        origin:{
          x:relationActorRecord(slot,host)!.bytes[6]!,
          y:relationActorRecord(slot,host)!.bytes[7]!
        },
        attackShape:shape(slot),
        classId:relationRangeActor(slot,host).classId,
        actionMode:target,
        mapWidth:host.width,mapHeight:host.height,
        actionTable:host.actionTable
      },{
        applyRangeCells:(actorSlot,origin,shape,cells)=>
          host.applyRangeCells(actorSlot,origin,shape,cells)
      })!==0;
    return available(firstSlot,secondSlot)
      &&available(secondSlot,firstSlot);
  }
);

function scenarioSignalTable(
  actors:readonly NativeScenarioSignalActor[]
):NativeBattleTerminationActor[]{
  const table=Array.from({length:0x74},()=>({
    statusClass:0,unitId:0xffff
  }));
  for(const actor of actors){
    if(actor.slot<0||actor.slot>=table.length)continue;
    table[actor.slot]={statusClass:actor.statusClass,unitId:actor.unitId};
  }
  return table;
}

function scenarioSignalHost(
  actors:readonly NativeScenarioSignalActor[],
  scenarioMatch:(unitId:number)=>boolean,
  registerRow:5|6,
  registerHost?:NativeScenarioSignalHost
):NativeBattleTerminationHost{
  return {
    lookupVictoryTarget:scenarioMatch,
    lookupDefeatTarget:scenarioMatch,
    remainingFactionCount:group=>nativeScenarioFactionCount({
      factionGroup:group,region:false,left:0,top:0,right:0,bottom:0,actors
    }),
    clearVictoryTarget:()=>registerHost?.writeRegister(registerRow,1),
    clearDefeatTarget:()=>registerHost?.writeRegister(registerRow,1)
  };
}

/**
 * 0x411D63's first stage is the already-registered 0x44C658 port in
 * battleTurn.ts. The scenario adapter builds the native 0x74-entry actor table
 * and maps 0x44F840's state clear to interpreter row 5.
 */
export function nativeEexVictorySignal(
  actors:readonly NativeScenarioSignalActor[],mode=0,
  scenarioMatch:(unitId:number)=>boolean=()=>false,
  host?:NativeScenarioSignalHost
):boolean{
  return nativeCheckEnemyVictory(
    scenarioSignalTable(actors),mode,
    scenarioSignalHost(actors,scenarioMatch,5,host)
  )===1;
}

/**
 * 0x411D8E's first stage delegates to the registered 0x44C74D port. Its
 * clear paths write interpreter row 6 through the same host boundary.
 */
export function nativeEexDefeatSignal(
  actors:readonly NativeScenarioSignalActor[],mode=0,
  scenarioMatch:(unitId:number)=>boolean=()=>false,
  host?:NativeScenarioSignalHost
):boolean{
  return nativeCheckAllyDefeat(
    scenarioSignalTable(actors),mode,
    scenarioSignalHost(actors,scenarioMatch,6,host)
  )===1;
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
