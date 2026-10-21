import {describe,expect,it} from 'vitest';
import {NativeGameRng} from '../../src/native/functions/rng';
import {
  NATIVE_WEATHER_CONFIG_BASE,nativeApplyWeatherSelection,
  nativeWeatherDisplayIndex,nativeWeatherSelectorIndex
} from '../../src/native/functions/weather';

describe('native weather state',()=>{
  function record(season=0,current=0){
    const bytes=new Uint8Array(0x20);
    bytes[0x11]=season;
    bytes[4]=current;
    return {bytes};
  }

  it('preserves the 0x44A1F9 seasonal selector lookup',()=>{
    const weather=record();
    expect(nativeWeatherSelectorIndex(weather,0)).toBe(0);
    expect(nativeWeatherSelectorIndex(weather,1)).toBe(3);
    expect(nativeWeatherSelectorIndex(weather,2)).toBe(4);
    expect(nativeWeatherSelectorIndex(record(2),1)).toBe(1);
    expect(nativeWeatherSelectorIndex(record(2),2)).toBe(4);
  });

  it('updates 0x449F91 selection state and presentation leaves',()=>{
    const weather=record();
    const calls:string[]=[];
    nativeApplyWeatherSelection(weather,4,new NativeGameRng(1),{
      stopTimer:()=>calls.push('stop'),
      presentTransition:(entry)=>calls.push(`transition:${entry}`),
      loadWeather:(index)=>calls.push(`weather:${index}`),
      startTimer:(delay)=>calls.push(`timer:${delay}`)
    });
    expect(weather.bytes[4]).toBe(4);
    expect(nativeWeatherDisplayIndex(weather)).toBe(2);
    expect(calls).toEqual(['stop','transition:54','weather:2','timer:500']);

    calls.length=0;
    nativeApplyWeatherSelection(weather,4,new NativeGameRng(1),{
      stopTimer:()=>calls.push('stop'),
      presentTransition:(entry)=>calls.push(`transition:${entry}`),
      loadWeather:(index)=>calls.push(`weather:${index}`),
      startTimer:(delay)=>calls.push(`timer:${delay}`)
    });
    expect(calls).toEqual([]);
  });

  it('exports the native config address used by the weather controller',()=>{
    expect(NATIVE_WEATHER_CONFIG_BASE).toBe(0x004b3d08);
  });
});
