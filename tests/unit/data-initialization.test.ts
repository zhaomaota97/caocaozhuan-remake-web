import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {describe,expect,it,vi} from 'vitest';
import {
  nativeLoadCharacterTable,nativeLoadClassGrowthTable,
  nativeLoadEquipmentTable,nativeLoadItemDescriptorTable,nativeLoadItemTable,
  nativeLoadDataResource,nativeInitializeDataTables,
  nativeParseCharacterRecord,nativePatchDataLogoMode,nativeSetLogoMode,
  type NativeDataInitializationHost
} from '../../src/native/functions/dataInitialization';
import {
  NATIVE_CLASS_GROWTH_BASE,NATIVE_CLASS_GROWTH_RECORD_SIZE,
  NATIVE_CLASS_GROWTH_TABLE,NATIVE_ITEM_RECORD_SIZE,NATIVE_ITEM_TABLE,
  NATIVE_ITEM_TABLE_BASE,NATIVE_TERRAIN_MOVEMENT,
  NATIVE_TERRAIN_MOVEMENT_BASE,loadNativeRuleTables
} from '../../src/native/state/tables';
import {NativeMemory} from '../../src/native/memory';

const root=resolve('.');
const dataPath=resolve('../sanguozhi/Data.e5');
const dataPresent=existsSync(dataPath);

const EQUIPMENT_BASE=0x004ae4e0;
const DESCRIPTOR_BASE=0x004aeb68;
const EFFECT_BASE=0x004af4c0;
const CHARACTER_BASE=0x004a1b68;

function memoryRecord(memory:NativeMemory,address:number,size:number){
  const offset=address-memory.base;
  return{bytes:memory.bytes.subarray(offset,offset+size)};
}

function fixtureHost(memory:NativeMemory,data:Uint8Array):NativeDataInitializationHost{
  const loading=[] as string[];
  const svcmn=readFileSync(
    'public/assets/native-extracted/runtime-game/Svcmn.e5s'
  );
  return{
    scratchBuffer:new Uint8Array(0x4000),
    logoMode:{value:0},
    logoBuffer:{bytes:new Uint8Array(0x4000)},
    load(name){
      loading.push(name);
      return name==='DATA.E5'?data:undefined;
    },
    closeHandle:()=>true,
    characterRecord:index=>memoryRecord(memory,CHARACTER_BASE+index*0x48,0x48),
    itemRecord:index=>memoryRecord(
      memory,NATIVE_ITEM_TABLE_BASE+index*NATIVE_ITEM_RECORD_SIZE,0x19
    ),
    classGrowthRecord:index=>memoryRecord(
      memory,NATIVE_CLASS_GROWTH_BASE+index*NATIVE_CLASS_GROWTH_RECORD_SIZE,0x1b
    ),
    equipmentRecord:index=>memoryRecord(
      memory,EQUIPMENT_BASE+index*0x3c,0x3c
    ),
    itemDescriptorRecord:index=>memoryRecord(
      memory,DESCRIPTOR_BASE+index*0x28,0x28
    ),
    effectRecord:index=>memoryRecord(
      memory,EFFECT_BASE+index*0x46,0x46
    ),
    loadDataEntry:entry=>readFileSync(
      `public/assets/native-extracted/Data/resource_${String(entry).padStart(4,'0')}.bin`
    ),
    loadSvcmn:()=>svcmn,
    writeSvcmn:()=>undefined
  };
}

describe('native DATA.E5 initialization',()=>{
  it('loads adaptation and movement bytes into the 0x4AE4E0 table',()=>{
    const memory=new NativeMemory();
    loadNativeRuleTables(memory);
    expect(memory.readBytes(
      NATIVE_TERRAIN_MOVEMENT_BASE,NATIVE_TERRAIN_MOVEMENT.length
    )).toEqual(NATIVE_TERRAIN_MOVEMENT);
  });

  it('parses 0x408BE3 identity, stat, equipment and cap writes',()=>{
    const input=new Uint8Array(0x20);
    input.fill(0xff);
    input.set([1,2,3,4,5,6,7,8,9,10,11,12],0);
    input.set([0x34,0x12,0x56],0x0d);
    input.set([0x78,9,10,11,12,13,0xfe,0x02,0x00,9,8,7,6,5,4,3],0x10);
    input.set([9,8,7,6,5,4,3],0x12);
    input.set([0xf4,0x01,0xfa,0x34,0x00,3],0x17);
    input[0x1d]=0xff;input[0x1e]=4;input[0x1f]=0x2a;
    const output={bytes:new Uint8Array(0x48)};
    expect(nativeParseCharacterRecord(output,7,input)).toBe(0x20);
    expect(new DataView(output.bytes.buffer).getUint16(0,true)).toBe(0x1007);
    expect([...output.bytes.slice(8,0x14)]).toEqual(
      [1,2,3,4,5,6,7,8,9,10,11,12]
    );
    expect(new DataView(output.bytes.buffer).getUint32(4,true)).toBe(0x1234);
    expect([...output.bytes.slice(6,8)]).toEqual([0,0]);
    expect(output.bytes[2]).toBe(0x56);
    expect(output.bytes[0x26]).toBe(0x78);
    expect([...output.bytes.slice(0x15,0x1a)]).toEqual([9,8,7,6,5]);
    expect([...output.bytes.slice(0x21,0x26)]).toEqual([9,8,7,6,5]);
    expect(new DataView(output.bytes.buffer).getUint16(0x1c,true)).toBe(0x1f4);
    expect([...output.bytes.slice(0x1e,0x20)]).toEqual([0,0]);
    expect(output.bytes[0x20]).toBe(0xfa);
    expect(output.bytes[0x2c]).toBe(1);
    expect([...output.bytes.slice(0x2e,0x34)]).toEqual(
      [0xff,0xff,0xff,4,1,0]
    );
    expect(output.bytes[0x34]).toBe(0x2a);
  });

  it.skipIf(!dataPresent)(
    'loads DATA.E5 resources 0, 1, 3, 4 and 2 through native parsers',
    ()=>{
      const data=readFileSync(dataPath);
      const memory=new NativeMemory();
      const host=fixtureHost(memory,data);
      nativeLoadCharacterTable(host);
      nativeLoadItemTable(host);
      nativeLoadClassGrowthTable(host);
      nativeLoadEquipmentTable(host);
      nativeLoadItemDescriptorTable(host);
      expect(memory.readBytes(NATIVE_ITEM_TABLE_BASE,NATIVE_ITEM_TABLE.length))
        .toEqual(NATIVE_ITEM_TABLE);
      expect(memory.readBytes(
        NATIVE_CLASS_GROWTH_BASE,NATIVE_CLASS_GROWTH_TABLE.length
      )).toEqual(NATIVE_CLASS_GROWTH_TABLE);

      const units=JSON.parse(readFileSync(
        'data/scenarios/S_00-units-native.json','utf8'
      )) as{units:Array<{unitId16:number;controlledNativeExpansion:{unitHex:string}}>};
      const cao=units.units.find(unit=>unit.unitId16===0)!;
      const expected=Uint8Array.from(
        cao.controlledNativeExpansion.unitHex.match(/../g)!,
        value=>Number.parseInt(value,16)
      );
      expect(memory.readBytes(CHARACTER_BASE,expected.length)).toEqual(expected);

      const second=memory.readBytes(CHARACTER_BASE+32*0x48,0x48);
      const characterSource=readFileSync(
        'public/assets/native-extracted/Data/resource_0000.bin'
      );
      expect(new DataView(second.buffer,second.byteOffset).getUint16(0,true))
        .toBe(0x1020);
      expect(second.slice(8,0x14)).toEqual(
        Uint8Array.from(characterSource.subarray(32*0x20,32*0x20+12))
      );
    }
  );

  it.skipIf(!dataPresent)(
    'preserves the 0x41B639 call order through the effect-learning tail',
    ()=>{
      const data=readFileSync(dataPath);
      const memory=new NativeMemory();
      const host=fixtureHost(memory,data);
      const load=vi.spyOn(host,'load');
      const write=vi.spyOn(host,'writeSvcmn');
      nativeInitializeDataTables(host);
      expect(load.mock.calls.map(call=>call[0])).toEqual([
        'DATA.E5','DATA.E5','DATA.E5','DATA.E5','DATA.E5'
      ]);
      expect(host.effectRecord(0).bytes.slice(0,10))
        .not.toEqual(new Uint8Array(10));
      expect(write).not.toHaveBeenCalled();
    }
  );

  it('preserves open failure and logo-mode persistence branches',()=>{
    const closeHandle=vi.fn(()=>true);
    const load=vi.fn(()=>undefined);
    expect(nativeLoadDataResource(
      {load,closeHandle},'DATA.E5',0,new Uint8Array(1)
    )).toBe(0);
    expect(closeHandle).not.toHaveBeenCalled();

    const state={value:2};
    const writes:Array<[number,Uint8Array]>=[];
    const host={
      logoMode:state,logoBuffer:{bytes:new Uint8Array(16)},
      load:()=>undefined,closeHandle:()=>true,
      loadSvcmn:()=>Uint8Array.of(...Array.from({length:0x6c},()=>0)),
      writeSvcmn:(offset:number,bytes:Uint8Array)=>writes.push([offset,bytes])
    } as unknown as NativeDataInitializationHost;
    expect(nativeSetLogoMode(state,3,1,host)).toBe(2);
    expect(state.value).toBe(3);
    expect(writes).toEqual([[0x6b,Uint8Array.of(3)]]);
    state.value=5;
    nativePatchDataLogoMode(state,host);
    expect(state.value).toBe(5);
  });
});
