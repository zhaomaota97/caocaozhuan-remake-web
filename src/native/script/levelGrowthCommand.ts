import classGrowthCsv from '../../../data/mappings/class-growth.csv?raw';
import {defineNativeFunction} from '../registry';

const classGrowth=new Map<number,number[]>();
for(const line of classGrowthCsv.split(/\r?\n/).slice(1)){
  if(!line)continue;
  const columns=line.split(',');
  classGrowth.set(Number(columns[0]),columns.slice(1,8).map(Number));
}

export function nativeClassGrowth(classId:number):number[]{
  const row=classGrowth.get(classId&255);
  if(!row)throw new Error(`Missing native class growth ${classId}`);
  return row;
}

export interface NativeLevelGrowthTarget {
  status:1|5;
  unitId?:number;
  levels?:number;
}

/**
 * Original 0x414B62 opcode 57 target normalization.
 *
 * Character growth and actor refresh remain in the native state adapter; this
 * function preserves parameter reads, sentinel target substitution, and the
 * low-byte level amount passed to 0x4073B8.
 */
export const nativeEexLevelGrowthTarget=defineNativeFunction(
  {
    address:'0x00414B62',
    name:'FUN_00414b62',
    evidence:
      'docs/native-main/pseudocode/00414b62.c; application state adapter ' +
      'executes the registered 0x4073B8 growth before HP/MP refresh'
  },
  (unitValue:number,amountValue:number,predicate:boolean,currentUnitId:number):
    NativeLevelGrowthTarget=>{
    if((unitValue&0xffff)===0x8000||(amountValue>>>0)===0x80000000)return {status:5};
    let unitId=unitValue&0xffff;
    if(predicate&&unitId>0x3ff&&unitId<0x403)unitId=currentUnitId&0xffff;
    return {status:1,unitId,levels:amountValue&255};
  }
);
