import {defineNativeFunction} from '../registry';

export type NativeEexPredicateResult=0|1|5;

function compare(value:number,threshold:number,operator:number):NativeEexPredicateResult{
  if(operator===0)return value>=threshold?1:0;
  if(operator===1)return value<threshold?1:0;
  return value===threshold?1:0;
}

/** Original 0x4112E9 unit-value comparison for a resolved native value. */
export const nativeEexUnitValuePredicate=defineNativeFunction(
  {
    address:'0x004112E9',
    name:'FUN_004112e9',
    evidence:'docs/reverse-engineering/native-eex-numeric-predicates-validation.json'
  },
  (value:number,threshold:number,operator:number):NativeEexPredicateResult=>{
    if((threshold>>>0)===0x80000000)return 5;
    return compare(value>>>0,threshold>>>0,operator&255);
  }
);

/** Original 0x411652 turn comparison. Native turn values are displayed 1-based. */
export const nativeEexTurnPredicate=defineNativeFunction(
  {
    address:'0x00411652',
    name:'FUN_00411652',
    evidence:'docs/reverse-engineering/native-eex-numeric-predicates-validation.json'
  },
  (currentTurn:number,threshold:number,operator:number):NativeEexPredicateResult=>{
    if((threshold>>>0)===0x80000000)return 5;
    const current=(currentTurn&255)+1;
    if((operator&255)===0)return current>=(threshold|0)?1:0;
    if((operator&255)===1)return current<(threshold|0)?1:0;
    return current===(threshold|0)?1:0;
  }
);
