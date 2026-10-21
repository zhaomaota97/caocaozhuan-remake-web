import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {nativePromotionNumericalState} from '../../src/native/functions/growth';

describe('native promotion numerical sequence',()=>{
  it('matches all 477 captured helper executions',()=>{
    const evidence=JSON.parse(readFileSync(
      'docs/reverse-engineering/native-promotion-state-sequence.json','utf8'
    )) as {
      total:number;
      classes:Array<{id:number;hpGrowth:number;mpGrowth:number}>;
      rows:Array<{
        classId:number;hp:number;mp:number;finalClass:number;
        finalHp:number;finalMp:number;
      }>;
    };
    expect(evidence.rows).toHaveLength(evidence.total);
    const classes=new Map(evidence.classes.map(row=>[row.id,row]));
    for(const row of evidence.rows){
      const oldClass=classes.get(row.classId);
      if(!oldClass)throw new Error(`Missing native class ${row.classId}`);
      expect(nativePromotionNumericalState(
        {classId:row.classId,maxHpBase:row.hp,maxMpBase:row.mp},
        oldClass
      )).toEqual({
        classId:row.finalClass,maxHpBase:row.finalHp,maxMpBase:row.finalMp
      });
    }
  });
});
