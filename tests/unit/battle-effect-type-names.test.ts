import {describe,expect,it} from 'vitest';
import {
  nativeBattleEffectTypeName,nativeBattleWeatherTypeName
} from '../../src/native/functions/battleEffectTypeNames';

const gbk=(bytes:Uint8Array)=>new TextDecoder('gbk').decode(bytes);

describe('native battle effect and weather type names',()=>{
  it('matches the 24 entries at PTR_DAT_0048BD40',()=>{
    expect(gbk(nativeBattleEffectTypeName(0))).toBe('攻击(火)');
    expect(gbk(nativeBattleEffectTypeName(4))).toBe('攻击');
    expect(gbk(nativeBattleEffectTypeName(15))).toBe('混乱');
    expect(gbk(nativeBattleEffectTypeName(21))).toBe('恢复状态');
    expect(gbk(nativeBattleEffectTypeName(23))).toBe('气候变化');
  });

  it('matches the 0x3F..0x4C entries at 0x0048BC00',()=>{
    expect(gbk(nativeBattleWeatherTypeName(0x3f))).toBe('恢复HP');
    expect(gbk(nativeBattleWeatherTypeName(0x41))).toBe('治疗混乱');
    expect(gbk(nativeBattleWeatherTypeName(0x4b))).toBe('等级上升');
    expect(gbk(nativeBattleWeatherTypeName(0x4c))).toBe('兵种上升');
  });

  it('rejects uncaptured type indexes instead of printing numbers',()=>{
    expect(()=>nativeBattleEffectTypeName(24)).toThrow('is missing');
    expect(()=>nativeBattleWeatherTypeName(0x4d)).toThrow('is missing');
  });
});
