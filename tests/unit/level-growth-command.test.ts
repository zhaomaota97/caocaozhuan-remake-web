import {describe,expect,it} from 'vitest';
import {
  nativeClassGrowth,nativeEexLevelGrowthTarget
} from '../../src/native/script/levelGrowthCommand';

describe('native opcode 57 level growth target',()=>{
  it('preserves direct, current-actor and failed-read branches',()=>{
    expect(nativeEexLevelGrowthTarget(17,3,true,0)).toEqual({
      status:1,unitId:17,levels:3
    });
    expect(nativeEexLevelGrowthTarget(0x400,0x1ff,true,42)).toEqual({
      status:1,unitId:42,levels:0xff
    });
    expect(nativeEexLevelGrowthTarget(0x400,3,false,42)).toEqual({
      status:1,unitId:0x400,levels:3
    });
    expect(nativeEexLevelGrowthTarget(0x8000,3,true,42)).toEqual({status:5});
    expect(nativeEexLevelGrowthTarget(17,0x80000000,true,42)).toEqual({status:5});
  });

  it('loads the native seven-byte class growth rows',()=>{
    expect(nativeClassGrowth(0)).toEqual([3,3,3,3,3,5,1]);
    expect(nativeClassGrowth(52)).toHaveLength(7);
  });
});
