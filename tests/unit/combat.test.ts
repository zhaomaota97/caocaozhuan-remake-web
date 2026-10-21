import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {NativeGameRng} from '../../src/native/functions/rng';
import {nativeAttackRange,nativeInAttackRange} from '../../src/native/functions/attackRange';
import {nativeOrdinaryDamage,nativeOrdinaryAccuracy,nativeOrdinaryStrike,nativeCriticalChance,nativeDoubleAttackChance,nativeAttackFollowupChance,nativeAttackRepeatChance,nativeAttackTargetShape,nativeOrdinaryResult,nativeRepeatsAttack,nativeOrdinaryWriteback,nativeOrdinaryExchange,nativeOrdinaryAttackController} from '../../src/native/functions/combat';
import itemCategories from '../../data/rules/item-categories.json';
import classRanges from '../../data/rules/class-attack-ranges.json';
import targetShapes from '../../data/rules/target-shapes.json';

const damageFixture=JSON.parse(readFileSync('tests/fixtures/native-ordinary-damage.json','utf8'));

describe('native random generator',()=>{
  it('matches all 56 native batches',()=>{
    const rows=JSON.parse(readFileSync('tests/fixtures/native-rng.json','utf8'));
    for(const row of rows){
      const rng=new NativeGameRng(row.seed);
      const values=row.values.map(()=>row.kind==='sequence'?rng.draw():row.kind==='bounded'?rng.bounded(row.bound):rng.chance(row.percent));
      expect(values,`${row.kind} seed=${row.seed}`).toEqual(row.kind==='chance'?row.values.map(Boolean):row.values);
      expect(rng.state).toBe(row.state);
    }
  });
});

describe('native ordinary combat',()=>{
  it('preserves the native follow-up probability boundaries',()=>{
    expect(nativeAttackFollowupChance(9,10,false)).toBe(1);
    expect(nativeAttackFollowupChance(10,10,false)).toBe(2);
    expect(nativeAttackFollowupChance(15,10,false)).toBe(11);
    expect(nativeAttackFollowupChance(20,10,false)).toBe(20);
    expect(nativeAttackFollowupChance(25,10,false)).toBe(60);
    expect(nativeAttackFollowupChance(29,10,false)).toBe(92);
    expect(nativeAttackFollowupChance(30,10,false)).toBe(100);
    expect(nativeAttackFollowupChance(1,999,true)).toBe(100);
    expect(nativeAttackRepeatChance(9,10)).toBe(1);
    expect(nativeAttackRepeatChance(15,10)).toBe(11);
    expect(nativeAttackRepeatChance(25,10)).toBe(60);
    expect(nativeAttackRepeatChance(30,10)).toBe(100);
    expect([0x0f,0x10,0x11,0x12,0x2b].map(value=>
      nativeAttackTargetShape(value,false,7)
    )).toEqual([0,1,1,0,4]);
    expect(nativeAttackTargetShape(3,true,7)).toBe(7);
  });

  it('preserves the two-pass attack controller and break order',()=>{
    const events:string[]=[];
    let calls=0;
    const host={
      iteration:0,
      initialize:(attacker:number,defender:number)=>
        events.push(`initialize:${attacker}:${defender}`),
      applyResult:()=>events.push('result'),
      applyGrowth:()=>events.push('growth'),
      writeback:()=>events.push('writeback'),
      continueExchange:()=>{
        calls++;
        events.push(`continue:${calls}`);
        return calls===1;
      },
      present:()=>events.push('present'),
      finish:()=>events.push('finish')
    };
    nativeOrdinaryAttackController(3,7,host);
    expect(host.iteration).toBe(1);
    expect(events).toEqual([
      'initialize:3:7','result','growth','writeback','continue:1',
      'result','growth','writeback','continue:2','present','finish'
    ]);

    events.length=0;calls=0;
    host.continueExchange=()=>{calls++;return true;};
    nativeOrdinaryAttackController(3,7,host);
    expect(host.iteration).toBe(2);
    expect(calls).toBe(2);
    expect(events.slice(-2)).toEqual(['present','finish']);
  });

  it('matches all 1984 saved-unit damage and random cases',()=>{
    const actor=(slot:number)=>damageFixture.actors.find((row:{slot:number})=>row.slot===slot);
    for(const row of damageFixture.rows){
      const attacker=actor(row.attacker),defender=actor(row.defender);
      expect(nativeOrdinaryDamage(attacker,defender,itemCategories,Boolean(row.counter)),JSON.stringify(row)).toBe(row.native);
      expect(nativeOrdinaryAccuracy(attacker,defender,itemCategories),JSON.stringify(row)).toBe(row.nativeAccuracy);
      expect(nativeCriticalChance(attacker,defender,itemCategories)).toBe(row.nativeCritical);
      expect(nativeDoubleAttackChance(attacker,defender)).toBe(row.nativeDouble);
      for(const live of row.live){
        const rng=new NativeGameRng(live.seed);
        expect(nativeOrdinaryStrike(attacker,defender,itemCategories,rng,Boolean(row.counter))).toBe(live.native);
        expect(rng.state).toBe(live.state);
      }
    }
  });

  it('matches all 15872 primary results and writebacks',()=>{
    const actors=new Map<number,any>(damageFixture.actors.map((actor:any)=>[actor.slot,actor]));
    const actual:any[]=[],expected:any[]=[];
    for(const row of damageFixture.rows)for(const live of row.live)for(const result of live.results){
      const rng=new NativeGameRng(live.seed);
      const strike=nativeOrdinaryResult(actors.get(row.attacker),actors.get(row.defender),itemCategories,rng,Boolean(row.counter),result.round);
      const state=rng.state;
      const writeback=nativeOrdinaryWriteback(actors.get(row.attacker),actors.get(row.defender),strike,itemCategories,rng);
      actual.push({...strike,state,writeback:{hp:writeback.hp,mp:writeback.mp,status:writeback.statusFlags,flags:writeback.actorFlags,state:rng.state}});
      rng.state=state;
      const repeat=nativeRepeatsAttack(actors.get(row.attacker),actors.get(row.defender),rng,row.counter,result.round);
      actual.at(-1)!.repeat=repeat;actual.at(-1)!.repeatState=rng.state;
      expected.push({hpDamage:result.hpDamage,mpDamage:result.mpDamage,critical:result.critical,state:result.state,
        repeat:result.repeat,repeatState:result.repeatState,writeback:result.writeback});
    }
    expect(actual).toEqual(expected);
  });
});

describe('native attack range',()=>{
  it('matches all 32 saved actors and 320 shape boundaries',()=>{
    const fixture=JSON.parse(readFileSync('data/mappings/slot08-attack-ranges.json','utf8'));
    for(const row of fixture.rows)expect(nativeAttackRange({...row,x:0,y:0},itemCategories,classRanges)).toBe(row.nativeRange);
    const evidence=JSON.parse(readFileSync('docs/reverse-engineering/native-target-shapes.json','utf8'));
    for(const row of evidence.rows){
      const actor={classId:0,equipmentSlots:[],x:row.origin[0],y:row.origin[1]},actual=[];
      for(let index=0;index<640;index++)if(nativeInAttackRange(actor,{x:index%20,y:Math.floor(index/20)},row.shape|row.high,targetShapes.shapes,row.flags))actual.push(index);
      expect(actual,JSON.stringify(row)).toEqual(row.cells);
    }
  });
});

describe('native exchange',()=>{
  it('matches the original primary strike fixture',()=>{
    const a={...damageFixture.actors.find((actor:any)=>actor.slot===0),id:'unit-0',x:10,y:10};
    const d={...damageFixture.actors.find((actor:any)=>actor.slot===41),id:'unit-41',x:10,y:11};
    const row=damageFixture.rows.find((row:any)=>row.attacker===0&&row.defender===41&&row.counter===0);
    for(const live of row.live){
      const expected=live.results.find((result:any)=>result.round===0);
      const exchange=nativeOrdinaryExchange(a,d,new NativeGameRng(live.seed),{items:itemCategories,classes:classRanges,shapes:targetShapes.shapes});
      expect(exchange.supported).toBe(true);
      if(exchange.supported)expect(exchange.strikes[0]).toMatchObject({hpDamage:expected.hpDamage,mpDamage:expected.mpDamage,critical:expected.critical});
    }
  });
});
