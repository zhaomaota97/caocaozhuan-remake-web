import {describe,expect,it} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {NativeGameRng} from '../../src/native/functions/rng';
import {
  NATIVE_WEATHER_CONFIG_BASE,nativeApplyWeatherSelection,
  nativeDrawWeatherFrame44a2fc,nativeLoadWeatherResource449ef0,
  nativeWeatherDisplayIndex,
  nativeWeatherSelectorIndex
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
    let localState:unknown;
    nativeApplyWeatherSelection(weather,4,new NativeGameRng(1),{
      call:(address,...args)=>{
        if(address==='4032b0')localState=args[0];
        calls.push(address==='4032b0'?'begin':'end');
        return 0;
      },
      stopTimer:()=>calls.push('stop'),
      presentTransition:(entry)=>calls.push(`transition:${entry}`),
      loadWeather:(index)=>calls.push(`weather:${index}`),
      startTimer:(delay)=>calls.push(`timer:${delay}`)
    });
    expect(weather.bytes[4]).toBe(4);
    expect(nativeWeatherDisplayIndex(weather)).toBe(2);
    expect(calls).toEqual([
      'begin','stop','transition:54','weather:2','timer:500','end'
    ]);
    expect(localState).toBeDefined();

    calls.length=0;
    nativeApplyWeatherSelection(weather,4,new NativeGameRng(1),{
      call:(address,...args)=>{
        calls.push(address==='4032b0'?'begin':'end');
        if(address==='4032b0')expect(args[0]).toBeDefined();
        return 0;
      },
      stopTimer:()=>calls.push('stop'),
      presentTransition:(entry)=>calls.push(`transition:${entry}`),
      loadWeather:(index)=>calls.push(`weather:${index}`),
      startTimer:(delay)=>calls.push(`timer:${delay}`)
    });
    expect(calls).toEqual(['begin','end']);
  });

  it('advances the fixed-seed slot-1 weather with one bounded draw',()=>{
    const weather=record(0,1);
    const rng=new NativeGameRng(3720083770);
    const calls:string[]=[];
    nativeApplyWeatherSelection(weather,0xff,rng,{
      call:(address)=>calls.push(address),
      stopTimer:()=>calls.push('stop'),
      presentTransition:(entry)=>calls.push(`transition:${entry}`),
      loadWeather:(index)=>calls.push(`weather:${index}`),
      startTimer:(delay)=>calls.push(`timer:${delay}`)
    });
    expect(weather.bytes[4]).toBe(2);
    expect(rng.state).toBe(735377899);
    expect(nativeWeatherDisplayIndex(weather)).toBe(0);
    expect(calls).toEqual(['4032b0','4032d0']);
  });

  it('pins all four native 216x50 frames in every Weather.e5 group',()=>{
    const expected=[
      '028bedf5286b33cb504441fab2a276acb6e7c0f567929a73e51589259c734b7b f1195aee25bb0348a7c21a0eec549a3aa45850a91e29b5dece2db33ba82e47a9 2087c2e12177c9b620c119c43f62d74855e59da1442213a27422e9bbf17a2401 393d28988f1b82f91526909e1277794652fe27326f529e04ac1f03136445757a',
      '2660919c1e99a7660707a7c1df918b6e8d45e2798290e7d19c4f7ee6205b53d9 1ad9ef0b70387782f23be7a2ca630bcbe275737130298b48dd6a990acf343814 140834846cb6473d54a560d886affd8e7d2635ee6c736c5834ff50380e0c11e0 e2cc60be4baf27e30289335c9981bc6c5945b5ff5dd3bcff00598bd63bdbe3fa',
      '2df9f7b7333749d775cd7fccb5840f8f467f115270bd5eccdee20333a1db49de 0ab7ed0d2b7b8f59d300b908a106ed9e51dbba94bb08d183c04ad7814a4de848 aa52079bf33616458793339c5d524ce2a240285843ac5953ef18f1d5877196cf fb8ddf904addfbb16b0a122351563fea27619c8e7d44e84989c2d80baa471480',
      'e0ddf0cce5fea3b26d0fc2ac94ecd26f3da062a97d778e0bdb962eee79bcc250 b5c624ec66ae3f03c3844bf5c51179c04318e308b6113203755e53135287ab53 f076d550d394b034608b55769e1cd7ca38eff2669d0265a8d6c97cf53a2975c2 7e1b6834e862194206a1256a7bb03d14e82a9efb7bcf03ec577767af8808ec34',
      '7512708b7d1e175a14182a3f4190828c080952414bfb57c47a70640ec42b3138 97253967f8707c5722e195f99d3603ae11861fa8115418cb61b013277cde6b88 81182bbb50d37907730d1fadc0238bc13877721bafd524a4833e5919ab8e4c9e 7724d10c9b8ebcbf9e08dab094be0a1866045bc6cfe5818ce7f6ad8c9834e9c4'
    ];
    for(let resource=0;resource<5;resource++){
      const bytes=readFileSync(
        `public/assets/native-extracted/Weather/resource_${String(resource).padStart(4,'0')}.bin`
      );
      expect(bytes.length).toBe(4*216*50);
      const hashes=Array.from({length:4},(_,frame)=>createHash('sha256')
        .update(bytes.subarray(frame*216*50,(frame+1)*216*50)).digest('hex'));
      expect(hashes.join(' ')).toBe(expected[resource]);
    }
  });

  it('exports the native config address used by the weather controller',()=>{
    expect(NATIVE_WEATHER_CONFIG_BASE).toBe(0x004b3d08);
  });

  it('loads WEATHER.E5 through the 0x449EF0 resource sequence',()=>{
    const calls:unknown[][]=[];
    const archiveRecord={bytes:new Uint8Array(0x10)};
    nativeLoadWeatherResource449ef0(
      record(0,4),{archiveRecord},{
        call:(address:string,...args:unknown[])=>{
          calls.push([address,...args]);
          return address==='47fa40'?0x3000:0;
        }
      }
    );
    expect(calls).toEqual([
      ['4032b0',archiveRecord],
      ['41fb35',archiveRecord,0x0048bc00],
      ['47fa40',0x004aeb50,0x1c7e0,0,4],
      ['41fc89',archiveRecord,2,0x3000],
      ['4192c5',archiveRecord],
      ['4032d0',archiveRecord]
    ]);
  });

  it('draws and wraps the four 0x44A2FC weather frames',()=>{
    const calls:unknown[][]=[];
    let localState:unknown;
    const state={active:1,frame:3};
    nativeDrawWeatherFrame44a2fc(state,{
      frameWidth:()=>640,
      frameHeight:()=>400,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='4032b0')localState=args[0];
        return address==='47fa40'?0x5000:0;
      }
    });
    expect(state.frame).toBe(0);
    expect(calls).toEqual([
      ['4032b0',localState],['47eac4'],['47cae3',4],['47d1ca',7],
      ['47d1f1',0,0x1f,0],
      ['47fa40',0x004aeb50,0x1c7e0+3*0x2a30,0,4],
      ['47e09b',0,0,640,400,0x5000],
      ['47cae3',0],['4032d0',localState]
    ]);
    calls.length=0;
    state.active=0;
    nativeDrawWeatherFrame44a2fc(state,{
      frameWidth:()=>1,frameHeight:()=>1,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='4032b0')localState=args[0];
        return 0;
      }
    });
    expect(calls).toEqual([
      ['4032b0',localState],['4032d0',localState]
    ]);
  });
});
