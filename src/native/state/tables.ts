import itemsCsv from '../../../data/mappings/items.csv?raw';
import classGrowthCsv from '../../../data/mappings/class-growth.csv?raw';
import weatherTable from '../../../data/rules/native-weather-table.json';
import terrainMovement from '../../../data/rules/terrain-movement.json';
import type {NativeMemory} from '../memory';

export const NATIVE_ITEM_TABLE_BASE=0x004a1140;
export const NATIVE_ITEM_RECORD_SIZE=0x19;
export const NATIVE_ITEM_RECORD_COUNT=0x68;
export const NATIVE_CLASS_GROWTH_BASE=0x004abfa0;
export const NATIVE_CLASS_GROWTH_RECORD_SIZE=0x1b;
export const NATIVE_CLASS_GROWTH_RECORD_COUNT=0x35;
export const NATIVE_TERRAIN_MOVEMENT_BASE=0x004ae4e0;
export const NATIVE_TERRAIN_MOVEMENT_RECORD_SIZE=0x3c;
export const NATIVE_TERRAIN_MOVEMENT_RECORD_COUNT=0x1b;
export const NATIVE_RUNTIME_MODE_BASE=0x004ac63c;
export const NATIVE_WEATHER_TABLE_BASE=0x0048e100;
export const NATIVE_WEATHER_TABLE_ROW_SIZE=6;

function hexBytes(hex:string):Uint8Array{
  const clean=hex.trim().replaceAll(' ','');
  if(clean.length%2!==0||!/^[0-9a-f]*$/i.test(clean)){
    throw new Error(`Invalid native table fixture: ${hex}`);
  }
  return Uint8Array.from(clean.match(/../g)??[],value=>Number.parseInt(value,16));
}

function lastColumnHex(csv:string):string[]{
  return csv.replace(/^\uFEFF/,'').split(/\r?\n/).slice(1).filter(Boolean).map(line=>{
    const columns=line.split(',');
    return columns[columns.length-1];
  });
}

function concatenate(records:Uint8Array[]):Uint8Array{
  const output=new Uint8Array(records.reduce((size,record)=>size+record.length,0));
  let cursor=0;
  for(const record of records){
    output.set(record,cursor);
    cursor+=record.length;
  }
  return output;
}

export const NATIVE_ITEM_TABLE=concatenate(lastColumnHex(itemsCsv).map(hexBytes));
export const NATIVE_CLASS_GROWTH_TABLE=concatenate(
  lastColumnHex(classGrowthCsv).map(hexBytes)
);
export const NATIVE_WEATHER_TABLE=hexBytes(weatherTable.hex);
export const NATIVE_TERRAIN_MOVEMENT=(()=>{
  const output=new Uint8Array(
    NATIVE_TERRAIN_MOVEMENT_RECORD_COUNT*NATIVE_TERRAIN_MOVEMENT_RECORD_SIZE
  ).fill(0xff);
  for(const row of terrainMovement as Array<{
    movementType:number;adaptation:number[];costs:number[];
  }>){
    if(row.movementType<0||row.movementType>=NATIVE_TERRAIN_MOVEMENT_RECORD_COUNT){
      continue;
    }
    row.adaptation.forEach((value,terrain)=>{
      output[row.movementType*NATIVE_TERRAIN_MOVEMENT_RECORD_SIZE+terrain]=value&0xff;
    });
    row.costs.forEach((cost,terrain)=>{
      output[row.movementType*NATIVE_TERRAIN_MOVEMENT_RECORD_SIZE+0x1e+terrain]=cost&0xff;
    });
  }
  return output;
})();

if(NATIVE_ITEM_TABLE.length!==NATIVE_ITEM_RECORD_COUNT*NATIVE_ITEM_RECORD_SIZE){
  throw new Error('Captured native item table has an unexpected size');
}
if(NATIVE_CLASS_GROWTH_TABLE.length
  !==NATIVE_CLASS_GROWTH_RECORD_COUNT*NATIVE_CLASS_GROWTH_RECORD_SIZE){
  throw new Error('Captured native class-growth table has an unexpected size');
}
if(NATIVE_WEATHER_TABLE.length!==32){
  throw new Error('Captured native weather table has an unexpected size');
}

/** Writes the captured DATA.E5 item and class-growth records into native RAM. */
export function loadNativeRuleTables(memory:NativeMemory):void{
  memory.writeBytes(NATIVE_ITEM_TABLE_BASE,NATIVE_ITEM_TABLE);
  memory.writeBytes(NATIVE_CLASS_GROWTH_BASE,NATIVE_CLASS_GROWTH_TABLE);
  memory.writeBytes(NATIVE_TERRAIN_MOVEMENT_BASE,NATIVE_TERRAIN_MOVEMENT);
  memory.writeBytes(NATIVE_WEATHER_TABLE_BASE,NATIVE_WEATHER_TABLE);
}
