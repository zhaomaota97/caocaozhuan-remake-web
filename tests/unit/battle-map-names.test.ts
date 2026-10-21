import {describe,expect,it} from 'vitest';
import battleMapNames from '../../data/rules/battle-map-names.json';
import battleTurnLimits from '../../data/rules/battle-turn-limits.json';

describe('native battle map names',()=>{
  it('retains every IMSG battle-name entry in scenario order',()=>{
    expect(battleMapNames).toHaveLength(58);
    expect(battleMapNames[0]).toBe('颍川之战');
    expect(battleMapNames[1]).toBe('汜水关之战');
    expect(battleMapNames[57]).toBe('五丈原之战  贰');
    expect(battleTurnLimits).toHaveLength(58);
    expect(battleTurnLimits[0]).toBe(20);
    expect(battleTurnLimits[45]).toBe(40);
  });
});
