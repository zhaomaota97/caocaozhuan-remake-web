import s00Units from '../../../data/scenarios/S_00-units-native.json';
import s00NativeUnits from '../../../data/scenarios/native-units/S_00.json';
import s00Prefix from '../../../data/scenarios/native-prefixes/S_00.json';
import terrainData from '../../../data/scenarios/S_00-terrain.json';
import scenarioCombat from '../../../data/mappings/scenario-combat-runtime.json';
import {NativeMemory} from '../memory';
import type {CostActor} from '../functions/costs';
import type {NativeEffectStatusBytes} from '../functions/effects';
import {
  NATIVE_COMMON_RECORD_BASE,nativeInitializeCommonRecord
} from '../functions/items';
import {SCENARIO_PRESENTATION_MODE} from '../functions/battleSetup';
import {
  nativeClearActorFlag0d,nativeResetActorRecord
} from '../functions/recordFields';
import {nativeInitializeRosterElement} from '../functions/recordLeaves';
import {nativeSetBoundedEffectState} from '../functions/miscNativeFunctions';
import {nativePartyAvailable} from '../script/partySelectionCommand';
import {loadNativeRuleTables} from './tables';
import {initializeNativeStoryActorTable} from '../script/storyPresentation';
import {
  nativeReadBattleState,NATIVE_BATTLE_SAVE_STATE_SIZE
} from '../save/battleSave';

/** 0x4B2C50 is the first actor record used by 0x43E515. */
export const S00_ACTOR_BASE=0x004b2c50;
export const NATIVE_ACTOR_SIZE=0x24;
export const NATIVE_CHARACTER_BASE=0x004a1b68;
export const NATIVE_CHARACTER_SIZE=0x48;
export const NATIVE_DEFAULT_IDENTITY_RECORD_BASE=0x004a1100;
export const S00_BATTLE_STATE_BASE=0x004b3d08;
export const NATIVE_BATTLE_STATE_SIZE=1266;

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

const NATIVE_ACTOR_HEX_BY_SLOT=new Map<number,string>(
  s00NativeUnits.units.map(unit=>[unit.slot,unit.actorHex])
);
/** Player-controlled principals staged by S00 branch 1/1 and slot 0. */
const S00_PLAYER_UNIT_IDS=new Set([0,3,32,33]);

export function nativeS00PrincipalUnit(unitId:number):boolean{
  return S00_PLAYER_UNIT_IDS.has(unitId&0xfff);
}

export interface S00State {
  mapId:number;
  memory:NativeMemory;
  width:number;
  height:number;
  terrain:number[];
  occupancy:number[];
  terrainOverlay:Map<number,{
    original:number;replacement:number;token?:number;appearance?:number
  }>;
  markers:Array<{x:number;y:number;kind:number}>;
  units:S00UnitView[];
  nativeScenarioRecords?:Array<{bytes:Uint8Array}>;
  nativeScenarioConfigRecords?:Array<{bytes:Uint8Array}>;
}

export function initializeNativeCommonState(memory:NativeMemory):void{
  const offset=NATIVE_COMMON_RECORD_BASE-memory.base;
  nativeInitializeCommonRecord({
    bytes:memory.bytes.subarray(offset,offset+0x2a8)
  });
}

/**
 * 0x4267D6 -> 0x4267E5 -> 0x42AA80 initializes the fixed default identity
 * object at 0x4A1100. 0x4268CC and 0x426923 read this live memory when no
 * character/object identity applies.
 */
export function initializeNativeDefaultIdentityRecord(
  memory:NativeMemory
):void{
  const offset=NATIVE_DEFAULT_IDENTITY_RECORD_BASE-memory.base;
  nativeInitializeRosterElement({
    bytes:memory.bytes.subarray(offset,offset+5)
  });
}

export function loadS00State():S00State{
  const memory=new NativeMemory();
  loadNativeRuleTables(memory);
  initializeNativeDefaultIdentityRecord(memory);
  initializeNativeStoryActorTable(memory);
  initializeNativeCommonState(memory);
  for(let slot=0;slot<0x73;slot++){
    const address=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
    nativeResetActorRecord({
      bytes:memory.bytes.subarray(
        address-memory.base,address+NATIVE_ACTOR_SIZE-memory.base
      )
    },slot);
    // 0x442613 leaves +0x0B untouched. Native new-game snapshots initialize
    // every unused actor order byte to 0xFF; deployed allied and enemy rows
    // overwrite it with their side-local order index below.
    if(memory.readU16(address)===0xffff)memory.writeU8(address+0x0b,0xff);
  }
  for(const unit of s00Units.units){
    const address=S00_ACTOR_BASE+unit.nativeBattleSlot*NATIVE_ACTOR_SIZE;
    const actorHex=NATIVE_ACTOR_HEX_BY_SLOT.get(unit.nativeBattleSlot);
    if(actorHex===undefined)throw new RangeError(
      `S00 native actor record ${unit.nativeBattleSlot} is missing`
    );
    memory.writeHex(address,actorHex);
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
      movementTier:memory.readU8(address+0x1d),
      actorFlags:memory.readU8(address+13),
      statusFlags:0,
      nativeModifiers:Array.from({length:6},()=>0),
      acted:false,
      side:unit.nativeSlotGroup==='enemy-slot-group'
        ?'enemy':nativeS00PrincipalUnit(unit.unitId16)?'player':'ally',
      hidden:memory.readU8(address+0x0c)!==2
    };
  });
  // The implicit default-party identity 0 is committed after the scenario
  // records. 0x44CC85/0x44D427 therefore gives Cao Cao the native character
  // maxima at +0x1C/+0x20; the extracted scenario expansion still carries the
  // older 102/30 save-derived pair.
  const implicitCao=units.find(unit=>unit.slot===0&&unit.unitId===0);
  if(implicitCao){
    const actorAddress=S00_ACTOR_BASE;
    const characterAddress=NATIVE_CHARACTER_BASE;
    implicitCao.maxHp=memory.readU32(characterAddress+0x1c);
    implicitCao.maxMp=memory.readU8(characterAddress+0x20);
    implicitCao.hp=implicitCao.maxHp;
    implicitCao.mp=implicitCao.maxMp;
    memory.writeU32(actorAddress+0x10,implicitCao.hp);
    memory.writeU32(actorAddress+0x14,implicitCao.mp);
  }
  const unitsBySlot=new Map(units.map(unit=>[unit.slot,unit]));
  for(const row of s00Prefix.records){
    const slot=row.battleSlot;
    if(slot==null||(row.flags&3)===0)continue;
    const mode=Number.parseInt(row.recordHex.slice(0x0c*2,0x0c*2+2),16);
    const effectState=SCENARIO_PRESENTATION_MODE[mode];
    const unit=unitsBySlot.get(slot);
    if(effectState===undefined||!unit)continue;
    const actorAddress=S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE;
    const actor={bytes:memory.bytes.subarray(
      actorAddress-memory.base,actorAddress-memory.base+NATIVE_ACTOR_SIZE
    )};
    const characterAddress=NATIVE_CHARACTER_BASE+unit.unitId*NATIVE_CHARACTER_SIZE;
    if(nativePartyAvailable({
      byte2a:memory.readU8(characterAddress+0x2a)
    }))continue;
    nativeClearActorFlag0d(actor,0x80);
    nativeSetBoundedEffectState(actor,effectState);
    unit.attackMode=memory.readU8(actorAddress+0x0e);
  }
  // 0x44D427 leaves status-one scenario rows outside the battlefield, writes
  // their coordinate pair to 0xFF/0xFF, and gives class byte +5 == 0 a
  // bounded effect state of 7. Status-three retired rows retain their last
  // visible coordinates.
  for(const unit of units){
    const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
    if(memory.readU8(address+0x0c)===1){
      memory.writeU8(address+6,0xff);
      memory.writeU8(address+7,0xff);
      unit.x=0xff;unit.y=0xff;
    }
    if(unit.slot<0x23&&memory.readU8(address+0x0c)!==0
      &&memory.readU8(address+5)===0){
      nativeSetBoundedEffectState({
        bytes:memory.bytes.subarray(
          address-memory.base,address-memory.base+NATIVE_ACTOR_SIZE
        )
      },7);
      unit.attackMode=memory.readU8(address+0x0e);
    }
  }
  const width=terrainData.width,height=terrainData.height;
  // The capture is the serialized 0x44F153 page, not the runtime struct. Decode
  // it through 0x44F384 so serialized +9/+10 populate season +0x11 and weather
  // +4 instead of being written verbatim.
  const battleStateOffset=S00_BATTLE_STATE_BASE-memory.base;
  const serializedState=new Uint8Array(NATIVE_BATTLE_SAVE_STATE_SIZE);
  serializedState.fill(0xff);
  serializedState.fill(0,0,16);
  serializedState[3]=width&0xff;
  serializedState[9]=1;
  serializedState[10]=1;
  memory.bytes.fill(
    0,battleStateOffset,battleStateOffset+0x508
  );
  nativeReadBattleState(
    {bytes:memory.bytes.subarray(
      battleStateOffset,battleStateOffset+0x508
    )},
    serializedState
  );
  const occupancy=Array.from({length:width*height},(_,index)=>{
    const unit=units.find(candidate=>!candidate.hidden&&candidate.hp>0
      &&candidate.x===index%width&&candidate.y===Math.floor(index/width));
    return unit?.slot??255;
  });
  const sourceRecords=Array.from({length:0x73},()=>new Uint8Array(0x40));
  for(const record of sourceRecords){
    new DataView(record.buffer).setUint32(0,0xffff,true);
  }
  for(const row of s00Prefix.records){
    if(row.sourceSlot<0||row.sourceSlot>=sourceRecords.length)continue;
    const clean=row.recordHex.trim().replaceAll(' ','');
    const bytes=Uint8Array.from(
      clean.match(/../g)??[],value=>Number.parseInt(value,16)
    );
    sourceRecords[row.sourceSlot]!.set(bytes);
  }
  return {
    mapId:0,memory,width,height,terrain:terrainData.terrain.slice(),
    occupancy,terrainOverlay:new Map(),markers:[],units,
    nativeScenarioRecords:sourceRecords.map(bytes=>({bytes})),
    nativeScenarioConfigRecords:sourceRecords.map(bytes=>({bytes:bytes.slice()}))
  };
}

export function s00CostActors(state:S00State):CostActor[]{
  return state.units.flatMap(unit=>{
    const actor=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
    if(
      state.memory.readU32(actor+0x10)===0
      ||state.memory.readU8(actor+0x0c)!==2
    )return [];
    const character=NATIVE_CHARACTER_BASE
      +state.memory.readU16(actor)*NATIVE_CHARACTER_SIZE;
    return [{
      slot:unit.slot,
      x:state.memory.readU8(actor+0x06),
      y:state.memory.readU8(actor+0x07),
      affiliationByte04:state.memory.readU8(actor+0x04),
      classId:state.memory.readU8(character+0x2b),
      statusFlags:state.memory.readU8(actor+0x1e),
      movementTier:state.memory.readU8(actor+0x1d),
      equipmentSlots:Array.from({length:3},(_,slot)=>({
        slot,
        itemId:state.memory.readU8(character+0x2e+slot*3),
        byte1:state.memory.readU8(character+0x2f+slot*3),
        byte2:state.memory.readU8(character+0x30+slot*3)
      }))
    }];
  });
}

