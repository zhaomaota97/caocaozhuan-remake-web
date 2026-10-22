import {expect,it} from 'vitest';
import {nativeUnitTerrainMaskOffset} from '../../src/native/functions/unitTerrain';

it('preserves 0x45137C terrain mask offsets for both draw sizes',()=>{
  expect([9,10,2,1,7].map(terrain=>
    nativeUnitTerrainMaskOffset(terrain,48)
  )).toEqual([0x27c0,0x27c0,0x30c0,0x39c0,0x42c0]);
  expect([9,10,2,1,7].map(terrain=>
    nativeUnitTerrainMaskOffset(terrain,64)
  )).toEqual([0x4bc0,0x4bc0,0x5bc0,0x6bc0,0x7bc0]);
  expect(nativeUnitTerrainMaskOffset(13,48)).toBeUndefined();
  expect(nativeUnitTerrainMaskOffset(9,32)).toBeUndefined();
});
