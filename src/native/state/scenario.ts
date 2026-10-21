/// <reference types="vite/client" />
import terrainIndex from '../../../data/scenarios/native-terrain-index.json';
import {NativeMemory} from '../memory';
import {
  NATIVE_ACTOR_SIZE,NATIVE_CHARACTER_BASE,NATIVE_CHARACTER_SIZE,
  S00_ACTOR_BASE,initializeNativeCommonState,type S00State,type S00UnitView
} from './s00';
import {loadNativeRuleTables} from './tables';
import {initializeNativeStoryActorTable} from '../script/storyPresentation';

interface NativeScenarioUnit {
  slot:number;
  unitId:number;
  position:[number,number];
  actorFlags:number;
  facing:number;
  classId:number;
  level:number;
  hp:number;
  mp:number;
  maxHp:number;
  maxMp:number;
  art:number;
  combat:{attack:number;defense:number;agility:number;luck:number;spirit:number};
  nativeMove:number;
  equipment:number[][];
  actorHex:string;
  unitHex:string;
}

interface NativeScenarioDocument {
  units:NativeScenarioUnit[];
  occupancy?:number[];
  mapId:number;
  width:number;
  height:number;
  script:string;
}

const scenarioFiles=import.meta.glob<NativeScenarioDocument>(
  '../../../data/scenarios/native-units/S_*.json'
);

function byteHex(hex:string,offset:number):number{
  return Number.parseInt(hex.slice(offset*2,offset*2+2),16);
}

/**
 * Loads a captured native scenario setup without scene-level substitutions.
 * S_01-S_57 use the common native-units snapshot layout; S_00 retains its
 * separately verified post-placement fixture in loadS00State().
 */
export async function loadNativeScenarioState(scenario:number):Promise<S00State>{
  if(!Number.isInteger(scenario)||scenario<1||scenario>57){
    throw new RangeError(`Native scenario ${scenario} is outside S_01-S_57`);
  }
  const suffix=String(scenario).padStart(2,'0');
  const path=`../../../data/scenarios/native-units/S_${suffix}.json`;
  const loader=scenarioFiles[path];
  if(!loader)throw new RangeError(`Missing native scenario snapshot ${suffix}`);
  const document=await loader();
  const map=(terrainIndex as Record<string,{width:number;height:number;
    terrain:{value:number[]}}>)[String(document.mapId)];
  if(!map)throw new RangeError(`Missing native terrain map ${document.mapId}`);
  const memory=new NativeMemory();
  loadNativeRuleTables(memory);
  initializeNativeStoryActorTable(memory);
  initializeNativeCommonState(memory);
  const units:S00UnitView[]=document.units.map(unit=>{
    const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
    memory.writeHex(address,unit.actorHex);
    memory.writeHex(NATIVE_CHARACTER_BASE+unit.unitId*NATIVE_CHARACTER_SIZE,unit.unitHex);
    memory.writeU8(address+6,unit.position[0]);
    memory.writeU8(address+7,unit.position[1]);
    memory.writeU8(address+15,unit.facing);
    const hidden=(unit.actorFlags&4)!==0||unit.position[0]===255||unit.position[1]===255;
    return {
      slot:unit.slot,unitId:unit.unitId,name:`unit-${unit.unitId}`,
      x:unit.position[0],y:unit.position[1],classId:unit.classId,
      hp:unit.hp,maxHp:unit.maxHp,mp:unit.mp,maxMp:unit.maxMp,
      attack:unit.combat.attack,defense:unit.combat.defense,agility:unit.combat.agility,
      luck:unit.combat.luck,spirit:unit.combat.spirit,nativeLevel:unit.level,
      attackMode:unit.actorHex?byteHex(unit.actorHex,0x0e):0,
      nativeUnitByte2b:byteHex(unit.unitHex,0x2b),
      classByte5:byteHex(unit.unitHex,0x05),
      nativeStateByte1e:byteHex(unit.unitHex,0x1e),
      nativeStateBytes:{
        byte18:byteHex(unit.unitHex,0x18),byte19:byteHex(unit.unitHex,0x19),
        byte1a:byteHex(unit.unitHex,0x1a),byte1b:byteHex(unit.unitHex,0x1b),
        byte1c:byteHex(unit.unitHex,0x1c),byte1d:byteHex(unit.unitHex,0x1d)
      },
      art:unit.art,direction:unit.facing,
      equipmentSlots:unit.equipment.map((row,slot)=>({
        slot,itemId:row[0],byte1:row[1],byte2:row[2]
      })),
      movementTier:unit.nativeMove,actorFlags:unit.actorFlags,
      statusFlags:0,nativeModifiers:Array.from({length:6},()=>0),
      acted:false,side:unit.slot>=35?'enemy':unit.unitId===0?'player':'ally',hidden
    };
  });
  const occupancy=document.occupancy
    ?Uint8Array.from(document.occupancy)
    :Uint8Array.from({length:document.width*document.height},()=>255);
  return {
    mapId:document.mapId,memory,width:document.width,height:document.height,
    terrain:map.terrain.value.slice(),
    occupancy:Array.from(occupancy),terrainOverlay:new Map(),markers:[],units
  };
}
