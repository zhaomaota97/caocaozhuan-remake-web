import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {readNativeScenarioConfig} from '../../src/native/script/scenarioConfig';

const load=(scenario:number)=>readNativeScenarioConfig(readFileSync(
  `public/assets/native-extracted/runtime-game/S_${String(scenario).padStart(2,'0')}.eex`
));

describe('native scenario EEX configuration',()=>{
  it('recovers S00 opening, victory, defeat and death branches from EEX',()=>{
    const config=load(0);
    expect(config.openingBranch).toBe(0);
    expect(config.victorySignalBranches).toEqual([16]);
    expect(config.defeatSignalBranches).toEqual([17]);
    expect(config.deathBranches).toEqual([
      {unitId:3,branch:13},{unitId:32,branch:12},{unitId:33,branch:14},
      {unitId:146,branch:10},{unitId:147,branch:11},{unitId:234,branch:15}
    ]);
  });

  it('recovers S01 and S57 control branches without a scene substitute',()=>{
    const first=load(1);
    expect(first.victorySignalBranches).toEqual([18]);
    expect(first.defeatSignalBranches).toEqual([19]);
    expect(first.deathBranches).toContainEqual({unitId:134,branch:10});
    expect(first.deathBranches).toContainEqual({unitId:135,branch:9});
    const last=load(57);
    expect(last.victorySignalBranches.length).toBeGreaterThan(0);
    expect(last.defeatSignalBranches.length).toBeGreaterThan(0);
  });

  it('extracts opening, victory and defeat predicates for every scenario',()=>{
    for(let scenario=0;scenario<=57;scenario++){
      const config=load(scenario);
      expect(config.openingBranch,`S_${String(scenario).padStart(2,'0')}`).toBe(0);
      expect(config.victorySignalBranches.length,`S_${String(scenario).padStart(2,'0')}`)
        .toBeGreaterThan(0);
      expect(config.defeatSignalBranches.length,`S_${String(scenario).padStart(2,'0')}`)
        .toBeGreaterThan(0);
    }
  });
});
