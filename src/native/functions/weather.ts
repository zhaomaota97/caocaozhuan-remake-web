import {defineNativeFunction} from '../registry';
import {nativeItemGridAttribute} from './miscNativeFunctions';
import {NativeGameRng,nativeRandomBounded} from './rng';
import {
  NATIVE_WEATHER_TABLE,NATIVE_WEATHER_TABLE_ROW_SIZE
} from '../state/tables';

export const NATIVE_WEATHER_CONFIG_BASE=0x004b3d08;

export interface NativeWeatherRecord {
  bytes:Uint8Array;
}

function readByte(record:NativeWeatherRecord,offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined)throw new RangeError(`Native weather byte +0x${offset.toString(16)} is missing`);
  return value;
}

function writeByte(record:NativeWeatherRecord,offset:number,value:number):void{
  if(offset>=record.bytes.length)throw new RangeError(`Native weather byte +0x${offset.toString(16)} is missing`);
  record.bytes[offset]=value&255;
}

/** Original 0x44A1F9 weather-group selector lookup. */
export const nativeWeatherSelectorIndex=defineNativeFunction(
  {
    address:'0x0044A1F9',
    name:'FUN_0044a1f9',
    evidence:'docs/native-main/pseudocode/0044a1f9.c; data/rules/native-weather-table.json'
  },
  (
    record:NativeWeatherRecord,
    selector:number,
    table:Uint8Array=NATIVE_WEATHER_TABLE
  ):number=>{
    const season=readByte(record,0x11)&255;
    const base=season*NATIVE_WEATHER_TABLE_ROW_SIZE;
    const value=selector&255;
    if(value<2){
      let index=0;
      while(index<6&&table[base+index]!==value)index++;
      return index;
    }
    let index=6;
    while(index!==0){
      const candidate=table[base+index];
      index=(index-1)&255;
      if(candidate===2||candidate===3||candidate===4)break;
    }
    return index;
  }
);

export interface NativeWeatherSelectionDependencies {
  stopTimer():void;
  presentTransition(entry:number):void;
  loadWeather(index:number):void;
  startTimer(milliseconds:number):void;
}

/**
 * Original 0x449F91 weather selection update. The timer, MEFF transition and
 * WEATHER.E5 loading leaves are host sinks; state selection and random branch
 * arithmetic remain native.
 */
export const nativeApplyWeatherSelection=defineNativeFunction(
  {
    address:'0x00449F91',
    name:'FUN_00449f91',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00449f91.c'
  },
  (
    record:NativeWeatherRecord,
    requested:number,
    rng:NativeGameRng,
    dependencies:NativeWeatherSelectionDependencies,
    table:Uint8Array=NATIVE_WEATHER_TABLE
  ):void=>{
    const roll=nativeRandomBounded(rng,8);
    let next=(readByte(record,4)+1)&255;
    const previousDisplay=nativeItemGridAttribute(record,table);
    const value=requested&255;
    if(value<6){
      writeByte(record,4,value);
    }else{
      if(roll<next)next=(next-1)&255;
      else if(next<roll)next=(next+1)&255;
      if(next===0)writeByte(record,4,5);
      else if(next===7)writeByte(record,4,0);
      else writeByte(record,4,(next-1)&255);
    }
    const display=nativeItemGridAttribute(record,table);
    if(display===previousDisplay)return;
    dependencies.stopTimer();
    dependencies.presentTransition(display+0x34);
    dependencies.loadWeather(display);
    dependencies.startTimer(500);
  }
);

/** Original 0x44A1D4 display-index lookup through the shared weather record. */
export function nativeWeatherDisplayIndex(
  record:NativeWeatherRecord,table:Uint8Array=NATIVE_WEATHER_TABLE
):number{
  return nativeItemGridAttribute(record,table);
}
