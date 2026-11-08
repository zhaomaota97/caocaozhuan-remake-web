/// <reference types="vite/client" />
import characterCsv from '../../../data/mappings/characters.csv?raw';
import terrainMovement from '../../../data/rules/terrain-movement.json';
import equipmentAttributes from '../../../data/rules/native-equipment-attributes.json';
import terrainIndex from '../../../data/scenarios/native-terrain-index.json';
import {NativeMemory} from '../memory';
import {nativeParseCharacterRecord} from '../functions/dataInitialization';
import {nativeFormatUnitName} from '../functions/recordLeaves';
import type {NativeItemAttribute} from '../functions/attributes';
import type {NativeEquipmentTables} from '../functions/equipment';
import {
  nativeExpandScenarioBattleUnits,
  nativeRestoreBattleActorPresentation,
  type NativeBattleExpansionHost,
  type NativeScenarioUnitRecord
} from '../functions/battleSetup';
import {
  nativeClearActorFlag0d,nativeClearStatusMask1e,nativeResetActorRecord
} from '../functions/recordFields';
import {
  NATIVE_ACTOR_SIZE,NATIVE_CHARACTER_BASE,NATIVE_CHARACTER_SIZE,
  S00_ACTOR_BASE,initializeNativeCommonState,
  initializeNativeDefaultIdentityRecord
} from './s00';
import {
  NATIVE_CLASS_GROWTH_BASE,NATIVE_CLASS_GROWTH_RECORD_SIZE,
  NATIVE_ITEM_RECORD_SIZE,NATIVE_ITEM_TABLE_BASE,loadNativeRuleTables
} from './tables';
import {initializeNativeStoryActorTable} from '../script/storyPresentation';

interface NativeScenarioPrefixRecord {
  sourceSlot:number;
  unitId:number;
  flags:number;
  coordinates:[number,number];
  recordHex:string;
}

export interface NativeScenarioPrefixDocument {
  mapId:number;
  mode:number;
  records:NativeScenarioPrefixRecord[];
}

export interface NativeExpandedScenarioState {
  mapId:number;
  memory:NativeMemory;
  width:number;
  height:number;
  terrain:number[];
  occupancy:number[];
  battleRecords:Array<{bytes:Uint8Array}>;
  nativeScenarioRecords:Array<{bytes:Uint8Array}>;
}

const prefixFiles=import.meta.glob<NativeScenarioPrefixDocument>(
  '../../../data/scenarios/native-prefixes/S_*.json'
);

function hexBytes(hex:string):Uint8Array{
  const clean=hex.trim().replaceAll(' ','');
  if(clean.length%2!==0||!/^[0-9a-f]*$/i.test(clean)){
    throw new Error('Invalid native character bytes');
  }
  return Uint8Array.from(clean.match(/../g)??[],value=>Number.parseInt(value,16));
}

const characterSources=characterCsv.replace(/^\uFEFF/,'').trim()
  .split(/\r?\n/).slice(1).filter(Boolean).map(line=>{
    const columns=line.split(',');
    return {record:hexBytes(columns.at(-1)!)};
  });

if(characterSources.length!==0x200){
  throw new Error('Captured native character table must contain 512 records');
}

function memoryRecord(address:number,length:number,memory:NativeMemory){
  if(address<memory.base||address+length>memory.base+memory.size){
    throw new RangeError('Native record address is outside memory');
  }
  const offset=address-memory.base;
  return {bytes:memory.bytes.subarray(offset,offset+length)};
}

function resetCharacter(index:number,memory:NativeMemory):void{
  const nativeIndex=index&0x1ff;
  const source=characterSources[nativeIndex];
  if(!source)throw new RangeError(`Missing native character source ${nativeIndex}`);
  const output=memoryRecord(
    NATIVE_CHARACTER_BASE+nativeIndex*NATIVE_CHARACTER_SIZE,
    NATIVE_CHARACTER_SIZE,memory
  );
  nativeParseCharacterRecord(
    output,nativeIndex,source.record,0,true
  );
  // 0x408BE3 initializes the parsed fields; the DATA loader's raw GBK name is
  // cached in the trailing 20 bytes for the leader only. Other records retain
  // zeroed cache storage, matching the live new-game character table.
  output.bytes.fill(0,0x37,NATIVE_CHARACTER_SIZE);
  if(nativeIndex===0){
    nativeFormatUnitName(output);
  }
}

/** Install the captured clean character table used by a new game before S00. */
export function resetNativeCharacterTable(memory:NativeMemory):void{
  for(let index=0;index<0x200;index++)resetCharacter(index,memory);
}

/** Original 0x41B606 source reload for one character record. */
export function loadNativeCharacterRecordSource(
  index:number,memory:NativeMemory
):void{
  resetCharacter(index,memory);
}

/** Preserve DATA source names while scenario setup updates runtime fields. */
export function restoreNativeCharacterSourceNames(memory:NativeMemory):void{
  for(let index=0;index<0x200;index++){
    const source=characterSources[index];
    if(!source)throw new RangeError(`Missing native character source ${index}`);
    const offset=NATIVE_CHARACTER_BASE+index*NATIVE_CHARACTER_SIZE
      -memory.base;
    const record=source.record;
    memory.bytes.set(record.subarray(0,0x0c),offset+8);
    memory.writeU8(NATIVE_CHARACTER_BASE+index*NATIVE_CHARACTER_SIZE+0x26,
      record[0x10]!);
  }
}

/** Exact 0x407757 output for the immutable captured DATA name. */
export function nativeCapturedSourceNameCache(index:number):Uint8Array{
  const source=characterSources[index&0x1ff];
  if(!source)throw new RangeError(`Missing native character source ${index}`);
  const record={bytes:new Uint8Array(NATIVE_CHARACTER_SIZE)};
  record.bytes.set(source.record.subarray(0,0x0c),8);
  record.bytes[0x26]=source.record[0x10]!;
  nativeFormatUnitName(record);
  return record.bytes.slice(0x37,0x48);
}

function movementTable():Uint8Array{
  const rows=terrainMovement as Array<{
    movementType:number;
    costs:number[];
  }>;
  const output=new Uint8Array(0x40*0x3c).fill(0xff);
  for(const row of rows){
    const movementType=row.movementType;
    row.costs.forEach((cost,terrain)=>{
      output[movementType*0x3c+0x1e+terrain]=cost&0xff;
    });
  }
  return output;
}

function occupancyBuffer(size:number):Uint8Array{
  return new Uint8Array(size).fill(0xff);
}

/**
 * Executes original 0x44CC85 against captured pre-expansion scenario records.
 * Character sources, item/class tables and movement costs are migrated native
 * data; rendering and view refresh callbacks are inert browser adapters.
 */
export async function expandNativeScenarioPrefix(
  scenario:number
):Promise<NativeExpandedScenarioState>{
  if(!Number.isInteger(scenario)||scenario<0||scenario>57){
    throw new RangeError(`Native scenario ${scenario} is outside S_00-S_57`);
  }
  const suffix=String(scenario).padStart(2,'0');
  const loader=prefixFiles[`../../../data/scenarios/native-prefixes/S_${suffix}.json`];
  if(!loader)throw new RangeError(`Missing native prefix ${suffix}`);
  const prefix=await loader();
  const map=(terrainIndex as Record<string,{width:number;height:number;
    terrain:{value:number[]}}>)[String(prefix.mapId)];
  if(!map)throw new RangeError(`Missing native terrain map ${prefix.mapId}`);

  const memory=new NativeMemory();
  loadNativeRuleTables(memory);
  initializeNativeDefaultIdentityRecord(memory);
  initializeNativeStoryActorTable(memory);
  initializeNativeCommonState(memory);
  for(let index=0;index<0x200;index++)resetCharacter(index,memory);
  memory.writeU8(0x004ac63c,prefix.mode);
  // 0x44D427 clears all 250 five-byte battle-object records before the
  // post-map EEX body runs. The captured S_01-S_57 entry checkpoint is taken
  // after this prefix, so leaving the range zero-initialized makes 0x456140
  // fail to find an inactive slot and silently drops terrain commands.
  memory.bytes.fill(
    0xff,0x004b3d21-memory.base,
    0x004b3d21-memory.base+0xfa*5
  );

  const records=Array.from({length:0x73},()=>({
    bytes:new Uint8Array(0x40)
  })) as NativeScenarioUnitRecord[];
  for(const record of records){
    new DataView(record.bytes.buffer).setUint32(0,0xffff,true);
  }
  for(const row of prefix.records){
    if(row.sourceSlot<0||row.sourceSlot>=records.length){
      throw new RangeError(`Native prefix slot ${row.sourceSlot} is outside 0x73`);
    }
    records[row.sourceSlot]!.bytes.set(hexBytes(row.recordHex),0);
  }
  const nativeScenarioRecords=records.map(record=>({
    bytes:record.bytes.slice()
  }));

  const occupancy=occupancyBuffer(map.width*map.height);
  const battleRecords=Array.from({length:0x73},(_,slot)=>
    memoryRecord(S00_ACTOR_BASE+slot*NATIVE_ACTOR_SIZE,NATIVE_ACTOR_SIZE,memory)
  );
  for(let slot=0;slot<battleRecords.length;slot++){
    nativeResetActorRecord(battleRecords[slot]!,slot);
  }
  const equipmentItems=equipmentAttributes as NativeItemAttribute[];
  const classGrowthTable=memoryRecord(
    NATIVE_CLASS_GROWTH_BASE,0x35*NATIVE_CLASS_GROWTH_RECORD_SIZE,memory
  ).bytes;
  const equipmentTables:NativeEquipmentTables={
    itemRecord:index=>memoryRecord(
      NATIVE_ITEM_TABLE_BASE+(index&0xff)*NATIVE_ITEM_RECORD_SIZE,
      NATIVE_ITEM_RECORD_SIZE,memory
    ),
    characterRecord:index=>memoryRecord(
      NATIVE_CHARACTER_BASE+(index&0x1ff)*NATIVE_CHARACTER_SIZE,
      NATIVE_CHARACTER_SIZE,memory
    ),
    classGrowth:(classId,category)=>{
      const index=(classId&0xff)*NATIVE_CLASS_GROWTH_RECORD_SIZE+9+(category&0xff);
      return classGrowthTable[index]??0;
    }
  };
  const view={bytes:new Uint8Array(0x60),x:0,y:0,
    width:map.width,height:map.height,
    cellWidth:map.width*0x30,cellHeight:map.height*0x30};
  const host:NativeBattleExpansionHost={
    width:map.width,
    height:map.height,
    occupancy,
    terrain:Uint8Array.from(map.terrain.value),
    movementTable:movementTable(),
    battleRecords,
    characterRecord:index=>memoryRecord(
      NATIVE_CHARACTER_BASE+(index&0x1ff)*NATIVE_CHARACTER_SIZE,
      NATIVE_CHARACTER_SIZE,memory
    ),
    runtimeConfig:()=>memoryRecord(0x004ac63c,16,memory),
    classGrowthTable:()=>classGrowthTable,
    equipmentItems:()=>equipmentItems,
    nativeLoadDataResource41b51e:()=>{
      if(characterSources.length!==0x200){
        throw new RangeError('Native DATA.E5 character source cache is incomplete');
      }
    },
    nativeLoadCharacterSlot41b606:index=>resetCharacter(index,memory),
    battleActorRecord:slot=>battleRecords[slot]!,
    equipmentTables:()=>equipmentTables,
    markEquipmentDiscovered:()=>{},
    refreshUnit:()=>{},
    battleView:()=>view,
    renderClassLayer:()=>{},
    drawCells:()=>{},
    showInvalidActorClass:()=>{},
    validateMove:()=>true,
    battlefieldWidth:()=>map.width,
    battlefieldHeight:()=>map.height
  };
  nativeExpandScenarioBattleUnits(records,host);
  for(let slot=0;slot<battleRecords.length;slot++){
    const actor=battleRecords[slot]!;
    nativeClearActorFlag0d(actor,0x80);
    nativeClearStatusMask1e(actor,0x1e);
    if(actor.bytes[0x0c]!==0){
      nativeRestoreBattleActorPresentation(actor,{
        characterRecord:index=>memoryRecord(
          NATIVE_CHARACTER_BASE+(index&0x1ff)*NATIVE_CHARACTER_SIZE,
          NATIVE_CHARACTER_SIZE,memory
        ),
        loadUnitMovementResource:()=>{},
        copyUnitMovementBank:()=>{},
        renderClassLayer:()=>{}
      });
    }
  }
  return {
    mapId:prefix.mapId,memory,width:map.width,height:map.height,
    terrain:map.terrain.value.slice(),
    occupancy:Array.from(occupancy),
    battleRecords,nativeScenarioRecords
  };
}
