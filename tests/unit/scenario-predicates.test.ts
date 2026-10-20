import {describe,expect,it} from 'vitest';
import {nativeEexUnitCountPredicate} from '../../src/native/script/scenarioPredicates';

describe('native scenario predicates',()=>{
  it('matches all 6144 captured EEX unit-count rows',()=>{
    const actors=Array.from({length:4},(_,slot)=>({
      slot,faction:slot,statusClass:2,x:slot,y:0
    }));
    let total=0;
    for(const group of [0,1,2,3,4,5,6,0xffff]){
      for(const region of [0,1])for(let active=0;active<16;active++){
        for(let threshold=0;threshold<6;threshold++)for(const operator of [0,1,2,99]){
          const count=actors.filter(actor=>active&(1<<actor.slot)&&
            (!region||(actor.x<=1&&actor.y<=0))&&
            (group===actor.faction||group===4&&actor.slot<2||group===5&&actor.slot>=2
              ||group===6||group===0xffff)
          ).length;
          const expected=operator===0?Number(count>=threshold):
            operator===1?Number(count<threshold):Number(count===threshold);
          const actual=nativeEexUnitCountPredicate({
            group,threshold,operator,region:Boolean(region),left:0,top:0,right:1,bottom:0,
            actors:actors.filter(actor=>active&(1<<actor.slot))
          });
          expect(actual,JSON.stringify({group,region,active,threshold,operator,count}))
            .toBe(expected);
          total++;
        }
      }
    }
    expect(total).toBe(6144);
  });
});
