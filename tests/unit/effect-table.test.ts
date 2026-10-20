import {describe,expect,it} from 'vitest';
import {
  nativeEffectRecord,nativeLearnedEffects
} from '../../src/native/functions/effectTable';

describe('native effect table',()=>{
  it('retains every runtime effect geometry, relation and cost field',()=>{
    expect(nativeEffectRecord(0)).toEqual({
      effectId:0,relation:0,targetShape:13,effectShape:0,cost:6
    });
    expect(nativeEffectRecord(39)).toEqual({
      effectId:39,relation:1,targetShape:13,effectShape:0,cost:6
    });
    expect(nativeEffectRecord(255)).toBeUndefined();
  });

  it('resolves class learning by native effect id and level threshold',()=>{
    expect(nativeLearnedEffects(24,1).map(row=>row.effectId)).toEqual([0]);
    expect(nativeLearnedEffects(24,5).map(row=>row.effectId)).toEqual([0,15,61]);
    expect(nativeLearnedEffects(30,5).map(row=>row.effectId)).toEqual([23,25,33]);
    expect(nativeLearnedEffects(40,99)).toEqual([]);
  });
});
