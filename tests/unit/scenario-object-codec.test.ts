import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {NATIVE_E_PARTITION_SIZE} from '../../src/native/save/battleSave';
import {
  nativeReadScenarioAux,nativeReadScenarioObject,nativeWriteScenarioAux,
  nativeWriteScenarioObject
} from '../../src/native/save/scenarioObject';

describe('native scenario-object E-partition codec',()=>{
  it('round-trips every captured E partition byte-for-byte',()=>{
    for(let slot=0;slot<10;slot++){
      const source=readFileSync(
        `public/assets/native-extracted/runtime-game/Sv${String(slot).padStart(2,'0')}e.e5s`
      );
      expect(source).toHaveLength(NATIVE_E_PARTITION_SIZE);
      const object={bytes:new Uint8Array(0x3e91)};
      expect(nativeReadScenarioObject(object,source)).toBe(10);
      const output=new Uint8Array(NATIVE_E_PARTITION_SIZE);
      expect(nativeWriteScenarioObject(object,output)).toBe(NATIVE_E_PARTITION_SIZE);
      expect(Buffer.from(output)).toEqual(source);
    }
  });

  it('preserves signed auxiliary sign-extension and low-word writeback',()=>{
    const object={bytes:new Uint8Array(0x40)};
    const aux=Uint8Array.from([0xff,0xff,0x00,0x80,0x34,0x12,0xff,0x7f,0x00,0xff]);
    expect(nativeReadScenarioAux(object,aux)).toBe(10);
    expect(new DataView(object.bytes.buffer).getInt32(4,true)).toBe(-1);
    expect(new DataView(object.bytes.buffer).getInt32(8,true)).toBe(-0x8000);
    expect(new DataView(object.bytes.buffer).getUint16(0x10,true)).toBe(0x1234);
    expect(new DataView(object.bytes.buffer).getInt32(0x14,true)).toBe(0x7fff);
    expect(new DataView(object.bytes.buffer).getInt32(0x24,true)).toBe(-256);
    const output=new Uint8Array(10);
    expect(nativeWriteScenarioAux(object,output)).toBe(10);
    expect([...output]).toEqual([0xff,0xff,0x00,0x80,0x34,0x12,0xff,0x7f,0x00,0xff]);
  });
});
