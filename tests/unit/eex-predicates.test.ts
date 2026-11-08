import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  nativeEexTurnPredicate,nativeEexUnitValuePredicate
} from '../../src/native/script/predicates';
import {
  nativeEexConfigModePredicateHandler
} from '../../src/native/script/eexAdvancedHandlers';

describe('native EEX numeric predicates',()=>{
  it('matches all 360 captured unit and turn comparison rows',()=>{
    const rows=JSON.parse(readFileSync(
      'docs/reverse-engineering/native-eex-numeric-predicates-validation.json','utf8'
    ));
    const values=[37,41,53,67,79,0x12345678,91];
    for(const row of rows){
      const actual=row.opcode===54
        ?nativeEexUnitValuePredicate(values[row.channel],row.threshold,row.operator)
        :nativeEexTurnPredicate(row.turn,row.threshold,row.operator);
      expect(actual,JSON.stringify(row)).toBe(row.expected);
    }
  });

  it('preserves opcode 45 flag, row and sentinel semantics',()=>{
    expect(nativeEexConfigModePredicateHandler(20,false,0x12340014)).toBe(0);
    expect(nativeEexConfigModePredicateHandler(20,true,0x12340014)).toBe(1);
    expect(nativeEexConfigModePredicateHandler(20,true,19)).toBe(0);
    expect(nativeEexConfigModePredicateHandler(1,true,0xabcd0001)).toBe(1);
    expect(nativeEexConfigModePredicateHandler(23,true,0xffff0017)).toBe(1);
    expect(nativeEexConfigModePredicateHandler(0x8000,true,0)).toBe(5);
  });
});
