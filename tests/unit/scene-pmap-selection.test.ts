import {describe,expect,it} from 'vitest';
import table from
  '../../data/mappings/native-scene-pmap-selectors.json';
import {
  nativeScenePmapArchiveIndex48b8d0,
  nativeScenePmapSelector48b8d0
} from '../../src/native/functions/scenePmapSelection';

describe('native 0x48B8D0 scene PMAP selection',()=>{
  it('pins the executable table and hash',()=>{
    expect(table.executableSha256).toBe(
      '199B1B67CF966EAD46C49B430B9AAB84BDC7D4F0E8DFA8E0EBEEC5DA280B01E0'
    );
    expect(table.length).toBe(0x4a);
    expect(table.selectors).toEqual(
      Array.from({length:0x4a},(_,index)=>0x28+index)
    );
  });

  it('maps scene bytes to selectors and zero-based archive entries',()=>{
    expect(nativeScenePmapSelector48b8d0(0)).toBe(0x28);
    expect(nativeScenePmapArchiveIndex48b8d0(0)).toBe(0);
    expect(nativeScenePmapSelector48b8d0(53)).toBe(0x5d);
    expect(nativeScenePmapArchiveIndex48b8d0(53)).toBe(53);
    expect(nativeScenePmapSelector48b8d0(0x49)).toBe(0x71);
    expect(nativeScenePmapArchiveIndex48b8d0(0x49)).toBe(0x49);
  });

  it('uses the native 0x28 selector when the scene byte is out of range',()=>{
    expect(nativeScenePmapSelector48b8d0(0x4a)).toBe(0xff);
    expect(nativeScenePmapArchiveIndex48b8d0(0x4a)).toBe(0);
    expect(nativeScenePmapSelector48b8d0(0xff)).toBe(0xff);
    expect(nativeScenePmapArchiveIndex48b8d0(0xff)).toBe(0);
  });
});
