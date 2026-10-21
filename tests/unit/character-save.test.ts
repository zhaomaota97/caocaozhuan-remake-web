import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  NATIVE_CHARACTER_SAVE_COUNT,NATIVE_CHARACTER_SAVE_OFFSET,
  NATIVE_CHARACTER_SAVE_SIZE,nativeReadCharacterRecord,
  nativeWriteCharacterRecord
} from '../../src/native/save/characterTable';

describe('native character save records',()=>{
  it('round-trips every captured Sv08 character record byte-for-byte',()=>{
    const save=new Uint8Array(readFileSync(
      'public/assets/native-extracted/runtime-game/Sv08d.e5s'
    ));
    for(let index=0;index<NATIVE_CHARACTER_SAVE_COUNT;index++){
      const offset=NATIVE_CHARACTER_SAVE_OFFSET+index*NATIVE_CHARACTER_SAVE_SIZE;
      const source=save.subarray(offset,offset+NATIVE_CHARACTER_SAVE_SIZE);
      const record={bytes:new Uint8Array(0x48)};
      expect(nativeReadCharacterRecord(record,source)).toBe(NATIVE_CHARACTER_SAVE_SIZE);
      const serialized=new Uint8Array(NATIVE_CHARACTER_SAVE_SIZE);
      expect(nativeWriteCharacterRecord(record,serialized)).toBe(NATIVE_CHARACTER_SAVE_SIZE);
      expect(serialized).toEqual(source);
    }
  });

  it('preserves the low word and high fields at their native offsets',()=>{
    const record={bytes:new Uint8Array(0x48)};
    new DataView(record.bytes.buffer).setUint32(4,0x12345678,true);
    record.bytes[2]=0x31;
    record.bytes[0x15]=10;
    record.bytes[0x21]=20;
    new DataView(record.bytes.buffer).setUint32(0x1c,0x12345678,true);
    record.bytes[0x20]=30;
    record.bytes[0x2b]=40;
    record.bytes[0x2c]=49;
    record.bytes[0x2d]=99;
    const output=new Uint8Array(NATIVE_CHARACTER_SAVE_SIZE);
    nativeWriteCharacterRecord(record,output);
    expect([...output.slice(0,0x15)]).toEqual([
      0x78,0x56,0x31,0,10,0,0,0,0,20,0,0,0,0,0x78,0x56,
      30,40,49,99,0
    ]);
  });
});
