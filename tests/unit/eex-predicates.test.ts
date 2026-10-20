import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  nativeEexTurnPredicate,nativeEexUnitValuePredicate
} from '../../src/native/script/predicates';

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
});
