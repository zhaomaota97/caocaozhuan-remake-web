import {describe,expect,it} from 'vitest';
import {
  nativeGenerateEffectMapObjects42739b
} from '../../src/native/functions/effectObjectMap';
import {NativeGameRng} from '../../src/native/functions/rng';

function record(size:number){
  return {bytes:new Uint8Array(size)};
}

describe('native effect map object generation',()=>{
  it('validates the exact 0x42739B random and projection branch',()=>{
    const samples=[1,1,1,0,0,0];
    const events:string[]=[];
    const mapObjects=Array.from({length:8},()=>record(0xe));
    const state={
      mapObjects,
      spawn:{
        effectTable:[record(0x40)],
        objectSlots:[],
        cacheTypes:new Uint8Array(0xf),
        cacheTimers:new Uint8Array(0xf),
        currentRosterIndex:0,
        rosterIndex:{value:0},
        rng:new NativeGameRng(1),
        effectSelection:{effectIndex:0}
      },
      selection:{effectIndex:0},
      projection:{originX:10,originY:10},
      mapView:{limit:0x100000,basePointer:0x1000,mode:4}
    };
    const host={
      randomRange:(limit:number)=>{
        events.push(`random:${limit}`);
        return samples.shift()??0;
      },
      dimension:(kind:number)=>kind===8?0x30:100,
      mapWord:()=>0xf200,
      memoryAt:()=>new Uint8Array(1),
      recordAddress:()=>0,
      terrainTable:new Uint8Array()
    } as never;
    nativeGenerateEffectMapObjects42739b(0,state,host);
    expect(events).toEqual([
      'random:6','random:4','random:2','random:2','random:4','random:6'
    ]);
    const object=mapObjects[1]!;
    const view=new DataView(object.bytes.buffer);
    expect(view.getUint16(0,true)).toBe(0x8000);
    expect(view.getUint16(2,true)).toBe(0);
    expect(view.getUint16(4,true)).toBe(0);
    expect(view.getUint16(0x0a,true)).toBe(0x50);
    expect(view.getUint16(0x0c,true)).toBe(0x48);
    expect(mapObjects[0]!.bytes.every(value=>value===0)).toBe(true);
  });

  it('leaves 0xF9xx cells without a map record',()=>{
    const samples=[1,1,1,0,0,0];
    const mapObjects=Array.from({length:8},()=>record(0xe));
    const state={
      mapObjects,
      spawn:{
        effectTable:[record(0x40)],objectSlots:[],
        cacheTypes:new Uint8Array(0xf),cacheTimers:new Uint8Array(0xf),
        currentRosterIndex:0,rosterIndex:{value:0},
        rng:new NativeGameRng(1),
        effectSelection:{effectIndex:0}
      },
      selection:{effectIndex:0},
      projection:{originX:0,originY:0},
      mapView:{limit:0x100000,basePointer:0x1000,mode:4}
    };
    nativeGenerateEffectMapObjects42739b(0,state,{
      randomRange:()=>samples.shift()??0,
      dimension:()=>100,
      mapWord:()=>0xf900,
      memoryAt:()=>new Uint8Array(1),
      recordAddress:()=>0,
      terrainTable:new Uint8Array()
    } as never);
    expect(mapObjects.every(object=>
      object.bytes.every(value=>value===0)
    )).toBe(true);
  });

  it('writes the native eighth F8 terrain record',()=>{
    const samples=[1,1,1,0,0,0];
    const mapObjects=Array.from({length:8},()=>record(0xe));
    const state={
      mapObjects,
      spawn:{
        effectTable:[record(0x40)],objectSlots:[],
        cacheTypes:new Uint8Array(0xf),cacheTimers:new Uint8Array(0xf),
        currentRosterIndex:0,rosterIndex:{value:0},
        rng:new NativeGameRng(1),
        effectSelection:{effectIndex:0}
      },
      selection:{effectIndex:0},
      projection:{originX:0,originY:0},
      mapView:{limit:0x100000,basePointer:0x1000,mode:4}
    };
    nativeGenerateEffectMapObjects42739b(0,state,{
      randomRange:()=>samples.shift()??0,
      dimension:()=>100,
      mapWord:()=>0xf800,
      memoryAt:()=>new Uint8Array(1),
      recordAddress:()=>0,
      terrainTable:new Uint8Array()
    } as never);
    expect(new DataView(mapObjects[7]!.bytes.buffer)
      .getUint16(0,true)).toBe(0x8000);
    expect(mapObjects.slice(0,7).every(object=>
      object.bytes.every(value=>value===0)
    )).toBe(true);
  });
});
