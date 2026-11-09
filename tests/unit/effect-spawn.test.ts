import {describe,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {
  nativeAssignEffectCacheType426ff1,
  nativeEexSpawnEffect42909d,
  nativeFindEffectCacheType426efe,
  nativeFindEffectCoordinates429017,
  nativeFindRandomEffectPosition428dab,
  nativeLoadPmapObject426c6a,
  nativeResolveEffectObject426db2,
  nativeSpawnEffect428eb0,
  nativeTestEffectFootprint4271c7,
  nativeValidateEffectPosition42830a,
  type NativeEffectSpawnHost,
  type NativeEffectSpawnState
} from '../../src/native/functions/effectSpawn';
import {
  nativeExecuteEffectTarget429159,
  nativeFindEffectPath429266,
  nativeSelectEffectDirection42836e,
  nativeWriteEffectPath42869c,
  type NativeEffectTargetHost,
  type NativeEffectTargetState
} from '../../src/native/functions/effectTargeting';
import {NativeGameRng} from '../../src/native/functions/rng';
import {NativeMemory} from '../../src/native/memory';
import {nativeEffectFallbackRecords}
  from '../../src/host/nativeEffectFallbackObjects';

function state():NativeEffectTargetState{
  return{
    fallbackObjects:Array.from({length:4},()=>({
      bytes:new Uint8Array(0x0e)
    })),
    effectTable:Array.from({length:0x80},()=>(
      {bytes:new Uint8Array(0x40)}
    )),
    objectSlots:Array.from({length:0x81},()=>({
      bytes:new Uint8Array(0x40)
    })),
    cacheTypes:Uint8Array.from({length:0xf},()=>0xff),
    cacheTimers:Uint8Array.from({length:0xf},()=>0xff),
    currentRosterIndex:0,
    rosterIndex:{value:0xffff},
    rng:new NativeGameRng(1),
    effectSelection:{effectIndex:0}
    ,directionFlags:{value:0}
    ,globalHeading:0
    ,reservedPathIndex:0xffff
    ,mapWidth:100
    ,targetX:0
    ,targetY:0
  };
}

function pmapObjectContainer():Uint8Array{
  const resourceSize=0x1e000;
  const dataOffset=0x200;
  const count=8;
  const bytes=new Uint8Array(dataOffset+count*resourceSize);
  const view=new DataView(bytes.buffer);
  for(let index=0;index<count;index++){
    const offset=dataOffset+index*resourceSize;
    const header=0x110+index*0x0c;
    view.setUint32(header,resourceSize);
    view.setUint32(header+4,resourceSize);
    view.setUint32(header+8,offset);
    bytes.fill(index&1?0x22:0x11,offset,offset+resourceSize);
  }
  return bytes;
}

describe('0x429017 fallback table wiring',()=>{
  it('reads four 14-byte rows from DAT_0049CF30, not the effect-object table',()=>{
    const memory=new NativeMemory(0x00400000,0x00100000);
    const start=0x0049cf30-memory.base;
    for(let index=0;index<4;index++){
      memory.bytes.set([
        index,index===2?0x80:0,0x10+index,0,0x20+index,0,0,0,0,0,0,0,0,0
      ],start+index*0x0e);
    }
    memory.bytes[start+4*0x0e]=0xff;
    const records=nativeEffectFallbackRecords(memory);
    expect(records).toHaveLength(4);
    expect(records.map(record=>record.bytes.length)).toEqual([14,14,14,14]);
    expect([...records[2]!.bytes.slice(0,6)]).toEqual([2,0x80,0x12,0,0x22,0]);
    expect(records.some(record=>record.bytes[0]===0xff)).toBe(false);
  });
});

function host(occupied=false):NativeEffectSpawnHost{
  const workspace=new Uint8Array(0x3c000);
  return{
    recordAddress:record=>0x400000+
      (record.bytes.byteOffset&0xffff),
    terrainTable:new Uint8Array(256),
    dimension:kind=>kind===2||kind===4||kind===6?100:0,
    identityObject:()=>undefined,
    defaultObject:()=>({bytes:new Uint8Array(0x40)}),
    effectWorkspace:()=>workspace,
    attachEffectResource:()=>{},
    loadPmapObjectContainer:()=>pmapObjectContainer(),
    closeHandle:()=>true,
    setEffectMarker:()=>{},
    occupancyWord:()=>occupied?0xf000:0,
    showMessage:()=>{},
    presentPaletteFade41e405:async()=>{}
  };
}

function targetHost(occupied=false):NativeEffectTargetHost{
  return{
    ...host(occupied),
    mapCost:(x,y)=>100-y*10-x,
    allocatePath:()=>new Uint8Array(0x400)
  };
}

describe('native effect spawn helpers',()=>{
  it('finds and assigns effect cache types',()=>{
    const effects=state();
    expect(nativeFindEffectCacheType426efe(effects,7)).toBe(0xf);
    expect(nativeAssignEffectCacheType426ff1(
      effects,7,host()
    )).toBe(0);
    expect(effects.cacheTypes[0]).toBe(7);
    expect(nativeFindEffectCacheType426efe(effects,7)).toBe(0);
    expect(nativeFindEffectCacheType426efe(effects,0x0107)).toBe(0xf);
  });

  it('evicts the oldest native effect cache class instead of throwing',()=>{
    const effects=state();
    effects.cacheTypes.fill(1);
    effects.cacheTimers.fill(0);
    effects.cacheTimers[2]=9;
    effects.cacheTimers[9]=9;
    expect(nativeAssignEffectCacheType426ff1(effects,0x22,{
      ...host(),
    })).toBe(2);
    expect(effects.cacheTypes[2]).toBe(0x22);
  });

  it('expands both PMAPOBJ resources and mirrors them into the workspace',()=>{
    const spawnHost=host();
    nativeLoadPmapObject426c6a(0,0,spawnHost);
    const workspace=spawnHost.effectWorkspace(0);
    expect(workspace[0]).toBe(0x22);
    expect(workspace[0x1e000]).toBe(0x11);
    expect(workspace[0x2d000]).toBe(0x22);
    expect(workspace[0xf000]).toBe(0x11);
  });

  it('owns 0x426DB2 slot flags and identity writes natively',()=>{
    const effects=state();
    effects.objectSlots[0]!.bytes[0x28]=0;
    effects.objectSlots[0]!.bytes[0x29]=0x80;
    effects.cacheTypes[0]=3;
    const object=nativeResolveEffectObject426db2(
      0x1234,3,effects,host()
    );
    expect(object).toBe(effects.objectSlots[1]);
    expect(object.bytes[0x3a]|(object.bytes[0x3b]<<8)).toBe(0x1234);
    expect(object.bytes[0x28]|(object.bytes[0x29]<<8)).toBe(0x8000);
  });

  it('returns 0x426DB2 default objects in both native overflow branches',()=>{
    const effects=state();
    const defaultObject=effects.objectSlots[0x80]!;
    const before=[...defaultObject.bytes];
    expect(nativeResolveEffectObject426db2(
      0x1234,0xce,effects,host()
    )).toBe(defaultObject);
    expect([...defaultObject.bytes]).toEqual(before);

    for(let index=0;index<0x80;index++){
      effects.objectSlots[index]!.bytes[0x28]=0;
      effects.objectSlots[index]!.bytes[0x29]=0x80;
    }
    expect(nativeResolveEffectObject426db2(
      0x1234,3,effects,host()
    )).toBe(defaultObject);
    expect([...defaultObject.bytes]).toEqual(before);
  });

  it('reuses an existing 0x426DB2 cache without reloading PMAPOBJ',()=>{
    const effects=state();
    effects.cacheTypes[4]=3;
    let loaded=false;
    let attached:Uint8Array|undefined;
    const object=nativeResolveEffectObject426db2(
      0x1234,3,effects,{
        ...host(),
        loadPmapObjectContainer:()=>{loaded=true;return new Uint8Array();},
        attachEffectResource:(_object,resource)=>{attached=resource as Uint8Array;}
      }
    );
    expect(loaded).toBe(false);
    expect(object).toBe(effects.objectSlots[0]);
    expect(attached?.length).toBe(0x3c000);
    expect(new DataView(
      object.bytes.buffer,object.bytes.byteOffset,object.bytes.byteLength
    ).getUint32(0x10,true)).toBe(4*0x3c000);
  });

  it('presents the native fade before scanning 0x49CF30 records',async()=>{
    const effects=state();
    effects.fallbackObjects![0]!.bytes.set([0,0,7,0,9,0],0);
    const position={x:0,y:0};
    const events:string[]=[];
    let releaseFade=()=>{};
    const pending=nativeFindEffectCoordinates429017(position,effects,{
      ...host(),
      presentPaletteFade41e405:()=>new Promise<void>(resolve=>{
        releaseFade=()=>{
          events.push('fade');
          effects.fallbackObjects![1]!.bytes.set([0,0x80,12,0,34,0],0);
          events.push('scan-ready');
          resolve();
        };
      })
    });
    await Promise.resolve();
    expect(events).toEqual([]);
    expect(position).toEqual({x:0,y:0});
    releaseFade();
    expect(await pending).toBe(1);
    expect(events).toEqual(['fade','scan-ready']);
    expect(position).toEqual({x:12,y:34});
  });

  it('checks the full footprint and terminates after span layers',()=>{
    expect(nativeTestEffectFootprint4271c7(
      2,2,0,3,3,1,host(false)
    )).toBe(0);
    expect(nativeTestEffectFootprint4271c7(
      2,2,0,3,3,1,host(true)
    )).toBe(0xffff);
    expect(nativeTestEffectFootprint4271c7(
      2,2,0,3,3,1,{...host(false),occupancyWord:()=>0xffff}
    )).toBe(0);
  });

  it('validates native bounds and occupancy in order',()=>{
    const position={x:10,y:10};
    expect(nativeValidateEffectPosition42830a(
      position,3,3,4,host(false)
    )).toBe(0);
    expect(position).toEqual({x:10,y:10});
  });

  it('normalizes the subtype and returns 0xffff from opcode 48 target',async()=>{
    const effects=state();
    effects.effectTable[0]!.bytes[0x28]=0;
    effects.effectTable[0]!.bytes[0x29]=0x80;
    effects.effectTable[0]!.bytes[0x3a]=0x05;
    effects.effectTable[0]!.bytes[0x3b]=0x10;
    expect(await nativeEexSpawnEffect42909d(
      5,10,20,0,2,0x13,effects,host()
    )).toBe(0xffff);
  });

  it('places a valid 0x428EB0 effect object through native record state',async()=>{
    const effects=state();
    const source={bytes:Uint8Array.of(0x00,0x10,0x03,0)};
    const result=await nativeSpawnEffect428eb0(
      0x1234,5,5,0x55,3,3,1,0,0,effects,{
        ...host(),
        identityObject:()=>source,
        recordAddress:()=>0x0049cf68
      }
    );
    expect(result).toBe(0);
    const object=effects.objectSlots[0]!;
    expect(object.bytes[0x28]|(object.bytes[0x29]<<8)).toBe(0xc001);
    expect(object.bytes[4]|(object.bytes[5]<<8)).toBe(5);
    expect(object.bytes[6]|(object.bytes[7]<<8)).toBe(5);
    expect(object.bytes[8]|(object.bytes[9]<<8)).toBe(0);
    expect(object.bytes[0x0a]|(object.bytes[0x0b]<<8)).toBe(3);
  });

  it('rejects non-0x1000 0x428EB0 identities after the table lookup',async()=>{
    const effects=state();
    let objectLookups=0;
    const spawnHost={
      ...host(),
      identityObject:()=>{
        objectLookups++;
        return {bytes:Uint8Array.of(0x00,0x10,0x03,0)};
      }
    };
    expect(await nativeSpawnEffect428eb0(
      0x2123,5,5,0,3,3,1,0,0,effects,spawnHost
    )).toBe(0xffffffff);
    expect(objectLookups).toBe(0);

    effects.effectTable[0]!.bytes[0x28]=0;
    effects.effectTable[0]!.bytes[0x29]=0x80;
    effects.effectTable[0]!.bytes[0x3a]=0x23;
    effects.effectTable[0]!.bytes[0x3b]=0x21;
    expect(await nativeSpawnEffect428eb0(
      0x2123,5,5,0,3,3,1,0,0,effects,spawnHost
    )).toBe(0x80);
  });

  it('routes a nonzero 0x428EB0 identity mask through random placement',async()=>{
    const effects=state();
    const bounded=vi.spyOn(effects.rng,'bounded').mockReturnValue(10);
    const source={bytes:Uint8Array.of(0x00,0x10,0x03,0)};
    expect(await nativeSpawnEffect428eb0(
      0x1234,100,100,0,3,3,1,0,0,effects,{
        ...host(),
        identityObject:()=>source,
        recordAddress:()=>0x0049cf68
      }
    )).toBe(0);
    const object=effects.objectSlots[0]!;
    expect(object.bytes[4]|(object.bytes[5]<<8)).toBe(10);
    expect(object.bytes[6]|(object.bytes[7]<<8)).toBe(10);
    expect(bounded.mock.calls).toEqual([[100],[100]]);
  });

  it('uses 0x429017 coordinates for a zero 0x428EB0 identity mask',async()=>{
    const effects=state();
    effects.fallbackObjects![1]!.bytes.set([0,0x80,12,0,34,0],0);
    const source={bytes:Uint8Array.of(0x00,0x10,0x03,0)};
    expect(await nativeSpawnEffect428eb0(
      0x1000,100,100,0,3,3,1,0,0,effects,{
        ...host(),
        identityObject:()=>source,
        recordAddress:()=>0x0049cf68
      }
    )).toBe(0);
    const object=effects.objectSlots[0]!;
    expect(object.bytes[4]|(object.bytes[5]<<8)).toBe(12);
    expect(object.bytes[6]|(object.bytes[7]<<8)).toBe(34);
  });
});

describe('native opcode-50 effect target',()=>{
  it('selects the lowest-cost valid neighbouring direction',()=>{
    const effects=state();
    expect(nativeSelectEffectDirection42836e(
      10,10,3,3,effects,targetHost(false)
    )).toBe(0);
  });

  it('returns success when the path search starts on its target',()=>{
    const effects=state();
    expect(nativeFindEffectPath429266(
      10,20,3,3,10,20,1,0,effects,targetHost(false)
    )).toBe(1);
  });

  it('draws 0x428DAB fallback coordinates from the native RNG',()=>{
    const effects=state();
    const bounded=vi.spyOn(effects.rng,'bounded')
      .mockReturnValueOnce(20).mockReturnValueOnce(30);
    const position={x:0,y:0};
    nativeFindRandomEffectPosition428dab(
      position,0,effects,targetHost(false)
    );
    expect(position).toEqual({x:20,y:30});
    expect(bounded.mock.calls).toEqual([[100],[100]]);
  });

  it('skips active effect records through the native +0x28 word',()=>{
    const effects=state();
    const occupied=effects.objectSlots[0]!;
    occupied.bytes[0]=0xff;
    occupied.bytes[0x28]=0;
    occupied.bytes[0x29]=0x80;
    occupied.bytes[4]=20;
    occupied.bytes[6]=30;
    const bounded=vi.spyOn(effects.rng,'bounded')
      .mockReturnValueOnce(20).mockReturnValueOnce(30)
      .mockReturnValueOnce(40).mockReturnValueOnce(50);
    const position={x:0,y:0};
    nativeFindRandomEffectPosition428dab(
      position,1,effects,targetHost(false)
    );
    expect(position).toEqual({x:40,y:50});
    expect(bounded.mock.calls).toEqual([[100],[100],[100],[100]]);
  });

  it('runs the 0x429266 native ring queue across an open field',()=>{
    const effects=state();
    expect(nativeFindEffectPath429266(
      13,13,3,3,10,10,1,0,effects,targetHost(false)
    )).toBe(1);
    expect(effects.distances?.[10*100+10]).toBe(0);
    expect(effects.distances?.filter(value=>value!==0xfefe).length)
      .toBeGreaterThan(1);
    expect(nativeFindEffectPath429266(
      99,99,3,3,10,10,1,0,effects,targetHost(true)
    )).toBe(0);
  });

  it('marks blocked 0x429266 neighbours as 0xFEFF after bounds-only adjustment',()=>{
    const effects=state();
    expect(nativeFindEffectPath429266(
      99,99,3,3,10,10,1,0,effects,targetHost(true)
    )).toBe(0);
    expect(effects.distances?.[10*100+10]).toBe(0);
    expect(effects.distances?.[9*100+10]).toBe(0xfeff);
  });

  it('matches the native 20x20 distance workspace byte for byte',()=>{
    const native=JSON.parse(readFileSync(
      'analysis/native-effect-target-path-validation.json','utf8'
    ));
    const effects=state();
    effects.mapWidth=20;
    const result=nativeFindEffectPath429266(
      5,5,3,3,8,8,1,0,effects,{
        ...targetHost(false),
        dimension:kind=>kind===2||kind===4||kind===6?20:0
      }
    );
    expect(result).toBe(1);
    const cells:number[][]=[];
    for(let y=0;y<20;y++)for(let x=0;x<20;x++){
      const value=effects.distances?.[y*20+x]??0xfefe;
      if(value!==0xfefe&&value!==0xfeff)cells.push([x,y,value]);
    }
    expect(cells).toEqual(native.result.cells);
  });

  it('rejects a missing effect key and a non-type-four target',()=>{
    const effects=state();
    expect(nativeExecuteEffectTarget429159(
      0x1001,10,20,0,effects,targetHost(false)
    )).toBe(0xffff);
    effects.effectTable[0]!.bytes[0x28]=0;
    effects.effectTable[0]!.bytes[0x29]=0x80;
    effects.effectTable[0]!.bytes[0x3a]=1;
    effects.effectTable[0]!.bytes[0x3b]=0x10;
    effects.effectTable[0]!.bytes[0x30]=3;
    expect(nativeExecuteEffectTarget429159(
      0x1001,10,20,0,effects,targetHost(false)
    )).toBe(0xffff);
  });

  it('writes the path bit and arena offset to native +0x3C/+0x3E',()=>{
    const effects=state();
    const record=effects.effectTable[0]!;
    const view=new DataView(
      record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
    );
    view.setUint16(4,5,true);
    view.setUint16(6,5,true);
    view.setUint16(0x0a,3,true);
    view.setUint16(0x0c,3,true);
    effects.directionFlags.value=1;
    effects.targetX=5;
    effects.targetY=5;
    expect(nativeWriteEffectPath42869c(
      record,2,0,effects,targetHost(false)
    )).toBe(0);
    expect(view.getUint16(0x3c,true)).toBe(1);
    expect(view.getUint16(0x3e,true)).toBe(0x400);
    expect(view.getUint16(0x2c,true)).toBe(0);
    expect(view.getUint16(0x2e,true)).toBe(0);
  });

  it('returns the native low-word failure when all path bits are allocated',()=>{
    const effects=state();
    effects.directionFlags.value=0xffffffff;
    const record={bytes:new Uint8Array(0x40)};
    expect(nativeWriteEffectPath42869c(
      record,0,0,effects,{
        ...targetHost(false),
        allocatePath:()=>{throw new Error('path allocation must not run');}
      }
    )).toBe(0xffff);
  });
});
