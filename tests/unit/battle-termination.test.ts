import {describe,expect,it} from 'vitest';
import {
  nativeCheckAllyDefeat,nativeCheckEnemyVictory,
  type NativeBattleTerminationActor
} from '../../src/native/functions/battleTurn';

function actors():NativeBattleTerminationActor[]{
  return Array.from({length:0x74},(_,slot)=>({
    statusClass:slot===0?2:1,
    unitId:slot===0?0:slot&0xffff
  }));
}

function host(overrides:Partial<{
  victory:number;defeat:number;remaining5:number;remaining0:number;
}>={}){
  const cleared:string[]=[];
  return {
    cleared,
    host:{
      lookupVictoryTarget:(unitId:number)=>unitId===overrides.victory,
      lookupDefeatTarget:(unitId:number)=>unitId===overrides.defeat,
      remainingFactionCount:(group:number)=>group===5?overrides.remaining5??1:overrides.remaining0??1,
      clearVictoryTarget:()=>cleared.push('victory'),
      clearDefeatTarget:()=>cleared.push('defeat')
    }
  };
}

describe('native battle termination predicates',()=>{
  it('checks enemy victory targets and faction 5 residue',()=>{
    const rows=actors();
    rows[35].statusClass=3;rows[35].unitId=77;
    const target=host({victory:77});
    expect(nativeCheckEnemyVictory(rows,0,target.host)).toBe(1);
    expect(target.cleared).toEqual(['victory']);

    const empty=host({remaining5:0});
    expect(nativeCheckEnemyVictory(rows,0,empty.host)).toBe(1);
    expect(empty.cleared).toEqual(['victory']);
    const active=host({remaining5:1});
    expect(nativeCheckEnemyVictory(rows,0,active.host)).toBe(0);
    expect(nativeCheckEnemyVictory(rows,1,active.host)).toBe(1);
  });

  it('checks allied defeat targets and leader-visible allies',()=>{
    const rows=actors();
    rows[3].statusClass=4;rows[3].unitId=88;
    const target=host({defeat:88});
    expect(nativeCheckAllyDefeat(rows,0,target.host)).toBe(1);
    expect(target.cleared).toEqual(['defeat']);

    rows[3].statusClass=1;
    for(let slot=0;slot<0x10;slot++)rows[slot].statusClass=3;
    rows[0].statusClass=3;
    rows[0].unitId=0;
    const noLeader=host();
    expect(nativeCheckAllyDefeat(rows,0,noLeader.host)).toBe(1);
    expect(noLeader.cleared).toEqual(['defeat']);

    rows[0].unitId=99;
    const noFaction=host({remaining0:0});
    expect(nativeCheckAllyDefeat(rows,0,noFaction.host)).toBe(1);
    expect(noFaction.cleared).toEqual(['defeat']);
    const faction=host({remaining0:1});
    expect(nativeCheckAllyDefeat(rows,0,faction.host)).toBe(0);
  });
});
