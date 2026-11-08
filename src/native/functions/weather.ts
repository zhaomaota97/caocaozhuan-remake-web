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
  call(address:string,...args:unknown[]):number;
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
    evidence:
      'docs/native-main/pseudocode/00449f91.c; local lifecycle, selection ' +
      'arithmetic and transition/timer branch order'
  },
  (
    record:NativeWeatherRecord,
    requested:number,
    rng:NativeGameRng,
    dependencies:NativeWeatherSelectionDependencies,
    table:Uint8Array=NATIVE_WEATHER_TABLE
  ):void=>{
    const localState={};
    dependencies.call('4032b0',localState);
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
    if(display===previousDisplay){
      dependencies.call('4032d0',localState);
      return;
    }
    dependencies.stopTimer();
    dependencies.presentTransition(display+0x34);
    dependencies.loadWeather(display);
    dependencies.startTimer(500);
    dependencies.call('4032d0',localState);
  }
);

/** Convenience alias around the registered 0x44A1D4 implementation. */
export function nativeWeatherDisplayIndex(
  record:NativeWeatherRecord,table:Uint8Array=NATIVE_WEATHER_TABLE
):number{
  return nativeItemGridAttribute(record,table);
}

export interface NativeWeatherResourceState {
  archiveRecord:unknown;
}

export interface NativeWeatherResourceHost {
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x449EF0 WEATHER.E5 resource load. The container record is
 * constructed, opened, indexed by the native display value, committed and
 * destroyed in that exact order.
 */
export const nativeLoadWeatherResource449ef0=defineNativeFunction(
  {
    address:'0x00449EF0',name:'FUN_00449ef0',
    evidence:'docs/native-main/pseudocode/00449ef0.c'
  },
  (
    record:NativeWeatherRecord,state:NativeWeatherResourceState,
    host:NativeWeatherResourceHost,table:Uint8Array=NATIVE_WEATHER_TABLE
  ):void=>{
    host.call('4032b0',state.archiveRecord);
    host.call('41fb35',state.archiveRecord,0x0048bc00);
    const destination=host.call('47fa40',0x004aeb50,0x1c7e0,0,4);
    host.call(
      '41fc89',state.archiveRecord,
        nativeItemGridAttribute(record,table),destination
    );
    host.call('4192c5',state.archiveRecord);
    host.call('4032d0',state.archiveRecord);
  }
);

export interface NativeWeatherFrameState {
  active:number;
  frame:number;
}

export interface NativeWeatherFrameHost {
  frameWidth():number;
  frameHeight():number;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x44A2FC weather animation frame. The active flag gates one
 * surface-4 draw from WEATHER.E5, then the four-frame index advances modulo
 * four after restoring surface zero.
 */
export const nativeDrawWeatherFrame44a2fc=defineNativeFunction(
  {
    address:'0x0044A2FC',name:'FUN_0044a2fc',
    evidence:
      'docs/native-main/pseudocode/0044a2fc.c; local lifecycle, surface 4, ' +
      'frame offset and modulo-four wrap order'
  },
  (
    state:NativeWeatherFrameState,host:NativeWeatherFrameHost
  ):void=>{
    const localState={};
    host.call('4032b0',localState);
    if(state.active!==0){
      host.call('47eac4');
      host.call('47cae3',4);
      host.call('47d1ca',7);
      host.call('47d1f1',0,0x1f,0);
      const image=host.call(
        '47fa40',0x004aeb50,
        ((state.frame&0xff)*0x2a30+0x1c7e0)>>>0,0,4
      );
      host.call(
        '47e09b',0,0,host.frameWidth(),host.frameHeight(),image
      );
      host.call('47cae3',0);
      state.frame=((state.frame&0xff)+1)&3;
    }
    host.call('4032d0',localState);
  }
);
