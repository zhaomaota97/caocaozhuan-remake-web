import {describe,expect,it} from 'vitest';
import {nativePortraitIndex} from '../../src/native/functions/portraits';

function records(unitId:number,storedIndex:number,flags:number,phase:number){
  const character={bytes:new Uint8Array(0x48)};
  character.bytes[0]=unitId;
  character.bytes[1]=unitId>>>8;
  character.bytes[4]=storedIndex;
  character.bytes[5]=storedIndex>>>8;
  const common={bytes:new Uint8Array(0x2a8)};
  common.bytes[6]=phase;
  common.bytes[0x11]=flags;
  return {character,common};
}

describe('native portrait selector',()=>{
  it('preserves the unit-zero phase and flag table',()=>{
    expect(nativePortraitIndex(
      records(0,7,0,0).character,records(0,7,0,0).common
    )).toBe(0);
    const row=records(0,7,3,2);
    expect(nativePortraitIndex(row.character,row.common)).toBe(7);
  });

  it('preserves special identity overrides and stored fallback',()=>{
    let row=records(1,9,0x04,0);
    expect(nativePortraitIndex(row.character,row.common)).toBe(0xe0);
    row=records(1,9,0,0);
    expect(nativePortraitIndex(row.character,row.common)).toBe(0xdf);
    row=records(1,9,0x80,0);
    expect(nativePortraitIndex(row.character,row.common)).toBe(16);
    row=records(35,11,0x10,0);
    expect(nativePortraitIndex(row.character,row.common)).toBe(0xd6);
    row=records(8,12,0x20,0);
    expect(nativePortraitIndex(row.character,row.common)).toBe(0xe2);
    row=records(4,13,0x40,0);
    expect(nativePortraitIndex(row.character,row.common)).toBe(0xe3);
    row=records(7,14,0,0);
    expect(nativePortraitIndex(row.character,row.common)).toBe(21);
  });
});
