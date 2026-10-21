import s00Units from '../../../data/scenarios/S_00-units-native.json';
import terrainData from '../../../data/scenarios/S_00-terrain.json';
import scenarioCombat from '../../../data/mappings/scenario-combat-runtime.json';
import {NativeMemory} from '../memory';
import type {CostActor} from '../functions/costs';
import type {NativeEffectStatusBytes} from '../functions/effects';
import {
  NATIVE_COMMON_RECORD_BASE,nativeInitializeCommonRecord
} from '../functions/items';
import {loadNativeRuleTables} from './tables';
import {initializeNativeStoryActorTable} from '../script/storyPresentation';

/** 0x4B2C50 is the first actor record used by 0x43E515. */
export const S00_ACTOR_BASE=0x004b2c50;
export const NATIVE_ACTOR_SIZE=0x24;
export const NATIVE_CHARACTER_BASE=0x004a1b68;
export const NATIVE_CHARACTER_SIZE=0x48;

export interface S00UnitView {
  slot:number;
  unitId:number;
  name:string;
  x:number;
  y:number;
  classId:number;
  hp:number;
  maxHp:number;
  mp:number;
  maxMp:number;
  attack:number;
  defense:number;
  agility:number;
  luck:number;
  spirit:number;
  nativeLevel:number;
  attackMode:number;
  nativeUnitByte2b:number;
  classByte5:number;
  nativeStateByte1e:number;
  nativeStateBytes:NativeEffectStatusBytes;
  art:number;
  direction:number;
  equipmentSlots:Array<{slot:number;itemId:number;byte1:number;byte2:number}>;
  movementTier:number;
  actorFlags:number;
  statusFlags:number;
  nativeModifiers:number[];
  nativeSaveStateByte?:number;
  acted:boolean;
  side:'player'|'ally'|'enemy';
  hidden:boolean;
}

const HIDDEN_SLOTS=new Set([0,15,16,17,21,22,25]);

export interface S00State {
  mapId:number;
  memory:NativeMemory;
  width:number;
  height:number;
  terrain:number[];
  occupancy:number[];
  terrainOverlay:Map<number,{original:number;replacement:number;token?:number}>;
  markers:Array<{x:number;y:number;kind:number}>;
  units:S00UnitView[];
}

const S00_NATIVE_MARKERS=[
  [13,5],[6,4],[7,5],[14,4],[14,5],[15,5],[15,6],[15,7],[13,6],
  [14,6],[14,7],[14,8],[12,6],[12,7],[13,7],[13,8],[13,9],
  [6,5],[6,6],[5,6],[5,7],[5,8],[7,6],[7,7],[6,7],[6,8],[6,9]
].map(([x,y])=>({x,y,kind:0}));

export function initializeNativeCommonState(memory:NativeMemory):void{
  const offset=NATIVE_COMMON_RECORD_BASE-memory.base;
  nativeInitializeCommonRecord({
    bytes:memory.bytes.subarray(offset,offset+0x2a8)
  });
}

export function loadS00State():S00State{
  const memory=new NativeMemory();
  loadNativeRuleTables(memory);
  initializeNativeStoryActorTable(memory);
  initializeNativeCommonState(memory);
  for(const unit of s00Units.units){
    const address=S00_ACTOR_BASE+unit.nativeBattleSlot*NATIVE_ACTOR_SIZE;
    memory.writeHex(address,unit.recordHex);
    // 0x442613/0x44D427 write the expanded battle-slot index for 0x406710.
    memory.writeU8(address+4,unit.nativeBattleSlot);
    // The recovered battle-table record stores x/y at +4/+5. Runtime actor
    // accessors 0x43E515/0x44201B consume the same bytes at +6/+7.
    memory.writeU8(address+6,unit.coordinateBytes[0]);
    memory.writeU8(address+7,unit.coordinateBytes[1]);
    memory.writeU32(address+0x10,unit.controlledNativeExpansion.hp);
    memory.writeU32(address+0x14,unit.controlledNativeExpansion.mp);
    memory.writeU8(address+15,unit.controlledNativeExpansion.facing);
    memory.writeHex(
      NATIVE_CHARACTER_BASE+unit.unitId16*NATIVE_CHARACTER_SIZE,
      unit.controlledNativeExpansion.unitHex
    );
  }
  type CombatRow={slot:number;movementTier:number;attackMode:number;level:number;attack:number;defense:number;agility:number;luck:number;spirit:number};
  const combatRows=(scenarioCombat as Record<string,CombatRow[]>)['0']??[];
  const units:S00UnitView[]=s00Units.units.map(unit=>{
    const address=S00_ACTOR_BASE+unit.nativeBattleSlot*NATIVE_ACTOR_SIZE;
    const combat=combatRows.find(row=>row.slot===unit.nativeBattleSlot);
    return {
      slot:unit.nativeBattleSlot,
      unitId:memory.readU16(address),
      name:unit.characterName,
      x:memory.readU8(address+6),
      y:memory.readU8(address+7),
      classId:unit.controlledNativeExpansion.classId,
      hp:unit.controlledNativeExpansion.hp,
      maxHp:unit.controlledNativeExpansion.maxHp,
      mp:unit.controlledNativeExpansion.mp,
      maxMp:unit.controlledNativeExpansion.maxMp,
      attack:combat?.attack??0,
      defense:combat?.defense??0,
      agility:combat?.agility??0,
      luck:combat?.luck??0,
      spirit:combat?.spirit??0,
      nativeLevel:combat?.level??1,
      attackMode:combat?.attackMode??0,
      nativeUnitByte2b:Number.parseInt(
        unit.controlledNativeExpansion.unitHex.slice(0x2b*2,0x2b*2+2),16
      ),
      classByte5:Number.parseInt(
        unit.controlledNativeExpansion.unitHex.slice(0x05*2,0x05*2+2),16
      ),
      nativeStateByte1e:Number.parseInt(
        unit.controlledNativeExpansion.unitHex.slice(0x1e*2,0x1e*2+2),16
      ),
      nativeStateBytes:{
        byte18:Number.parseInt(unit.controlledNativeExpansion.unitHex.slice(0x18*2,0x18*2+2),16),
        byte19:Number.parseInt(unit.controlledNativeExpansion.unitHex.slice(0x19*2,0x19*2+2),16),
        byte1a:Number.parseInt(unit.controlledNativeExpansion.unitHex.slice(0x1a*2,0x1a*2+2),16),
        byte1b:Number.parseInt(unit.controlledNativeExpansion.unitHex.slice(0x1b*2,0x1b*2+2),16),
        byte1c:Number.parseInt(unit.controlledNativeExpansion.unitHex.slice(0x1c*2,0x1c*2+2),16),
        byte1d:Number.parseInt(unit.controlledNativeExpansion.unitHex.slice(0x1d*2,0x1d*2+2),16)
      },
      art:unit.controlledNativeExpansion.art,
      direction:memory.readU8(address+15),
      equipmentSlots:unit.controlledNativeExpansion.equipment.map((row,slot)=>({
        slot,itemId:row[0],byte1:row[1],byte2:row[2]
      })),
      movementTier:combat?.movementTier??1,
      actorFlags:memory.readU8(address+13),
      statusFlags:0,
      nativeModifiers:Array.from({length:6},()=>0),
      acted:false,
      side:unit.nativeSlotGroup==='enemy-slot-group'?'enemy':unit.unitId16===0?'player':'ally',
      hidden:HIDDEN_SLOTS.has(unit.nativeBattleSlot)
    };
  });
  const width=terrainData.width,height=terrainData.height;
  const occupancy=Array.from({length:width*height},(_,index)=>{
    const unit=units.find(candidate=>!candidate.hidden&&candidate.hp>0
      &&candidate.x===index%width&&candidate.y===Math.floor(index/width));
    return unit?.slot??255;
  });
  return {
    mapId:0,memory,width,height,terrain:terrainData.terrain.slice(),
    occupancy,terrainOverlay:new Map(),markers:S00_NATIVE_MARKERS,units
  };
}

export function s00CostActors(state:S00State):CostActor[]{
  return state.units.filter(unit=>!unit.hidden&&unit.hp>0).map(unit=>({
    slot:unit.slot,
    x:unit.x,
    y:unit.y,
    classId:unit.classId,
    statusFlags:unit.statusFlags,
    movementTier:unit.movementTier,
    equipmentSlots:unit.equipmentSlots
  }));
}

