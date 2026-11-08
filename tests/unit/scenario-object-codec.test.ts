import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {NATIVE_E_PARTITION_SIZE} from '../../src/native/save/battleSave';
import {
  NATIVE_SCENARIO_SCRIPT_FLAG_COUNT,
  nativeReadScenarioAux,nativeReadScenarioObject,nativeWriteScenarioAux,
  nativeWriteScenarioObject,readScenarioObjectChoiceResult,
  readScenarioObjectRuntimeOption,readScenarioObjectScriptByteOffset,
  readScenarioObjectScriptEntryIndex,readScenarioObjectScriptFlags,
  writeScenarioObjectChoiceResult,writeScenarioObjectRuntimeOption,
  writeScenarioObjectScriptFlags,writeScenarioObjectScriptPosition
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

  it('projects the native script-flag table through +0x38 on load and save',()=>{
    const source=readFileSync(
      'public/assets/native-extracted/runtime-game/Sv08e.e5s'
    );
    const object={bytes:new Uint8Array(0x3e91)};
    nativeReadScenarioObject(object,source);
    const flags=readScenarioObjectScriptFlags(object);
    expect(flags).toHaveLength(NATIVE_SCENARIO_SCRIPT_FLAG_COUNT);
    expect(flags[500]).toBe(1);
    flags[600]=7;
    writeScenarioObjectScriptFlags(object,flags);
    const output=new Uint8Array(NATIVE_E_PARTITION_SIZE);
    nativeWriteScenarioObject(object,output);
    expect(new DataView(output.buffer).getUint32(2120+600*4,true)).toBe(7);
    const reparsed={bytes:new Uint8Array(0x3e91)};
    nativeReadScenarioObject(reparsed,output);
    expect(readScenarioObjectScriptFlags(reparsed)[600]).toBe(7);
    writeScenarioObjectChoiceResult(object,3);
    expect(readScenarioObjectChoiceResult(object)).toBe(3);
    nativeWriteScenarioObject(object,output);
    expect(new DataView(output.buffer).getUint32(2120+0x800*4,true)).toBe(3);
    writeScenarioObjectRuntimeOption(object,9);
    expect(readScenarioObjectRuntimeOption(object)).toBe(9);
    writeScenarioObjectScriptPosition(object,1,819);
    expect(readScenarioObjectScriptEntryIndex(object)).toBe(1);
    expect(readScenarioObjectScriptByteOffset(object)).toBe(819);
    nativeWriteScenarioObject(object,output);
    expect(new DataView(output.buffer).getUint32(2120+0x800*4+4,true)).toBe(9);
  });
});
