import {describe,expect,it} from 'vitest';
import {NATIVE_IMAGE_BASE,NATIVE_IMAGE_SIZE,NativeMemory} from '../../src/native/memory';

describe('native memory',()=>{
  it('reads and writes little-endian native values',()=>{
    const memory=new NativeMemory();
    memory.writeU16(0x004b2c50,0x1234);
    memory.writeU32(0x004b2c52,0x89abcdef);
    expect(memory.readU16(0x004b2c50)).toBe(0x1234);
    expect(memory.readU32(0x004b2c52)).toBe(0x89abcdef);
    expect(memory.readI32(0x004b2c52)).toBe(0x89abcdef|0);
    expect([...memory.readBytes(0x004b2c50,2)]).toEqual([0x34,0x12]);
  });

  it('rejects access outside the mapped native image',()=>{
    const memory=new NativeMemory();
    expect(()=>memory.readU8(NATIVE_IMAGE_BASE-1)).toThrow(RangeError);
    expect(()=>memory.readU32(NATIVE_IMAGE_BASE+NATIVE_IMAGE_SIZE-2)).toThrow(RangeError);
  });
});

