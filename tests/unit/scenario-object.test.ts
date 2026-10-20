import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  nativeScenarioLookupMatches,readNativeScenarioLookup
} from '../../src/native/save/scenarioObject';

describe('native scenario object lookup',()=>{
  it('reads S01 victory and defeat unit records from the E partition',()=>{
    const source=readFileSync(
      'public/assets/native-extracted/runtime-game/Sv01e.e5s'
    );
    expect(readNativeScenarioLookup(source)).toEqual({
      victoryUnitId:67,defeatUnitId:0
    });
    const block=source.subarray(2112,2116);
    expect(nativeScenarioLookupMatches(block,67)).toBe(true);
    expect(nativeScenarioLookupMatches(block,0)).toBe(false);
  });

  it('preserves disabled lookup records',()=>{
    const source=readFileSync(
      'public/assets/native-extracted/runtime-game/Sv02e.e5s'
    );
    expect(readNativeScenarioLookup(source)).toEqual({
      victoryUnitId:undefined,defeatUnitId:undefined
    });
  });
});
