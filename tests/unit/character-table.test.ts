import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  NATIVE_CHARACTER_SAVE_COUNT,NATIVE_CHARACTER_SAVE_OFFSET,
  NATIVE_CHARACTER_SAVE_SIZE,nativeReadCharacterRecord
} from '../../src/native/save/characterTable';

describe('native character save record',()=>{
  it('loads the serialized availability byte for slot-6 runtime records',()=>{
    const save=new Uint8Array(readFileSync(
      'public/assets/native-extracted/runtime-game/Sv06d.e5s'
    ));
    expect(save.length).toBe(
      NATIVE_CHARACTER_SAVE_OFFSET+NATIVE_CHARACTER_SAVE_COUNT*NATIVE_CHARACTER_SAVE_SIZE
    );
    for(const index of [0,1,5,6,10,11,12]){
      const source=save.subarray(
        NATIVE_CHARACTER_SAVE_OFFSET+index*NATIVE_CHARACTER_SAVE_SIZE,
        NATIVE_CHARACTER_SAVE_OFFSET+(index+1)*NATIVE_CHARACTER_SAVE_SIZE
      );
      const record={bytes:new Uint8Array(0x48).fill(0xff)};
      nativeReadCharacterRecord(record,source);
      expect(record.bytes[0x2a],`record ${index}`).toBe(source[3]);
    }
  });
});
