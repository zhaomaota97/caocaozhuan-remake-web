import {describe,expect,it} from 'vitest';
import {
  NATIVE_STRATEGY_COLUMN_LABELS,
  nativeEffectDefinition,nativeEffectRecord,nativeLearnedEffects,
  nativeLearnedStrategies,nativeStrategyColumnWidth,
  nativeStrategyEffectLabel,nativeStrategyEffectType
} from '../../src/native/functions/effectTable';

describe('native effect table',()=>{
  it('uses the native strategy-list columns and effect labels',()=>{
    expect(NATIVE_STRATEGY_COLUMN_LABELS)
      .toEqual(['策略名','效果','MP']);
    const strategy=nativeLearnedStrategies(0,1)[0]!;
    const effectType=nativeStrategyEffectType(strategy.definition);
    expect(effectType).toBe(3);
    expect(nativeStrategyEffectLabel(effectType)).toBe('攻击(风)');
  });

  it('preserves 0x465453 strategy column requested widths',()=>{
    const measured:string[]=[];
    const host={measureText:(text:string)=>{
      measured.push(text);
      return text==='策略名'?48:text==='能力上升'?64:16;
    }};
    expect([0,1,2,3].map(type=>nativeStrategyColumnWidth(type,host)))
      .toEqual([70,76,28,0]);
    expect(measured).toEqual(['策略名','能力上升','99']);
  });

  it('retains every runtime effect geometry, relation and cost field',()=>{
    expect(nativeEffectRecord(0)).toMatchObject({
      effectId:0,relation:0,targetShape:13,effectShape:0,cost:6
    });
    expect(nativeEffectRecord(39)).toMatchObject({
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

  it('restores every captured 70-byte native effect definition',()=>{
    for(let effectId=0;effectId<73;effectId++){
      expect(nativeEffectDefinition(effectId)?.bytes).toHaveLength(70);
    }
    expect(nativeEffectDefinition(10)?.bytes.slice(0x0b,0x0f)).toEqual(
      Uint8Array.from([0,13,0,6])
    );
    expect(nativeEffectDefinition(73)).toBeUndefined();
  });

  it('resolves the first class strategy with its complete native definition',()=>{
    const strategies=nativeLearnedStrategies(0,1);
    expect(strategies.map(row=>[row.effectId,row.name])).toEqual([[10,'旋风']]);
    expect(strategies[0].definition.bytes).toHaveLength(70);
    expect(strategies[0].definition.bytes.slice(0x0b,0x0f))
      .toEqual(Uint8Array.from([0,13,0,6]));
    expect(nativeLearnedStrategies(40,99)).toEqual([]);
  });
});
