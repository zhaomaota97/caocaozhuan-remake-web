/// <reference types="vite/client" />
import terrainIndex from '../../../data/scenarios/native-terrain-index.json';
import classMovement from '../../../data/rules/class-movement.json';
import equipmentItems from '../../../data/rules/native-equipment-attributes.json';
import {
  NATIVE_ACTOR_SIZE,NATIVE_CHARACTER_BASE,NATIVE_CHARACTER_SIZE,
  S00_ACTOR_BASE,type S00State,type S00UnitView
} from './s00';
import {expandNativeScenarioPrefix} from './scenarioExpansion';
import {
  nativeBattleAttributes,type NativeItemAttribute
} from '../functions/attributes';
import {
  nativeUnitMovementArt,nativeUnitSpecialIndex
} from '../functions/animation';
import {nativeActorFriendlyByte04} from '../functions/miscNativeFunctions';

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
  const expanded=await expandNativeScenarioPrefix(scenario);
  const memory=expanded.memory;
  const scenarioRecordBase=0x00492f90+0x2044-memory.base;
  const scenarioRecordEnd=scenarioRecordBase
    +expanded.nativeScenarioRecords.length*0x40;
  if(scenarioRecordBase<0||scenarioRecordEnd>memory.bytes.length){
    throw new RangeError('Native scenario actor records are outside memory');
  }
  for(let slot=0;slot<expanded.nativeScenarioRecords.length;slot++){
    memory.bytes.set(
      expanded.nativeScenarioRecords[slot]!.bytes,
      scenarioRecordBase+slot*0x40
    );
  }
  const nativeScenarioRecords=Array.from(
    {length:expanded.nativeScenarioRecords.length},(_,slot)=>({
      bytes:memory.bytes.subarray(
        scenarioRecordBase+slot*0x40,
        scenarioRecordBase+(slot+1)*0x40
      )
    })
  );
  const units:S00UnitView[]=document.units.map(unit=>{
    const address=S00_ACTOR_BASE+unit.slot*NATIVE_ACTOR_SIZE;
    const characterAddress=NATIVE_CHARACTER_BASE+unit.unitId*NATIVE_CHARACTER_SIZE;
    const x=memory.readU8(address+6);
    const y=memory.readU8(address+7);
    const actorFlags=memory.readU8(address+13);
    const facing=memory.readU8(address+15);
    const hidden=(actorFlags&4)!==0||x===255||y===255;
    const classId=memory.readU8(characterAddress+0x2b);
    const equipmentSlots=Array.from({length:3},(_,slot)=>({
      slot,
      itemId:memory.readU8(characterAddress+0x2e+slot*3),
      byte1:memory.readU8(characterAddress+0x2f+slot*3),
      byte2:memory.readU8(characterAddress+0x30+slot*3)
    }));
    const combat=nativeBattleAttributes(
      Array.from({length:5},(_,index)=>memory.readU8(characterAddress+0x15+index)),
      Array.from({length:5},(_,index)=>memory.readU8(address+0x18+index)),
      equipmentSlots,
      equipmentItems as NativeItemAttribute[]
    );
    const art=nativeUnitSpecialIndex(
      nativeUnitMovementArt({bytes:memory.readBytes(characterAddress,0x48)}),
      memory.readU8(address+5)
    );
    const friendly=nativeActorFriendlyByte04({
      bytes:memory.bytes.subarray(
        address-memory.base,address-memory.base+5
      )
    });
    return {
      slot:unit.slot,unitId:unit.unitId,name:`unit-${unit.unitId}`,
      x,y,
      classId,
      hp:memory.readU32(address+0x10),
      maxHp:memory.readU32(characterAddress+0x1c),
      mp:memory.readU32(address+0x14),
      maxMp:memory.readU8(characterAddress+0x20),
      attack:combat.attack,defense:combat.defense,agility:combat.agility,
      luck:combat.luck,spirit:combat.spirit,
      nativeLevel:memory.readU8(characterAddress+0x2c),
      attackMode:memory.readU8(address+0x0e),
      nativeUnitByte2b:memory.readU8(characterAddress+0x2b),
      classByte5:memory.readU8(characterAddress+0x05),
      nativeStateByte1e:memory.readU8(characterAddress+0x1e),
      nativeStateBytes:{
        byte18:memory.readU8(characterAddress+0x18),
        byte19:memory.readU8(characterAddress+0x19),
        byte1a:memory.readU8(characterAddress+0x1a),
        byte1b:memory.readU8(characterAddress+0x1b),
        byte1c:memory.readU8(characterAddress+0x1c),
        byte1d:memory.readU8(characterAddress+0x1d)
      },
      art,direction:facing,
      equipmentSlots,
      movementTier:memory.readU8(address+0x1d),actorFlags,
      statusFlags:0,nativeModifiers:Array.from({length:6},()=>0),
      acted:false,
      side:friendly?unit.unitId===0?'player':'ally':'enemy',hidden
    };
  });
  return {
    mapId:document.mapId,memory,width:expanded.width,height:expanded.height,
    terrain:map.terrain.value.slice(),
    occupancy:expanded.occupancy,terrainOverlay:new Map(),markers:[],units,
    nativeScenarioRecords,
    nativeScenarioConfigRecords:nativeScenarioRecords
  };
}
