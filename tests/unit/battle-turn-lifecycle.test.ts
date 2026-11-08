import {describe,expect,it} from 'vitest';
import {
  nativeAdvanceBattleSide44eec5,
  nativeActivateBattleSide44ed93,
  nativePrepareBattleTeardown44ebfd,
  nativeRefreshBattlePhaseScreen44ed5b,
  nativeRotateAvailableUnit44e706,
  nativeRunBattleSession44f053
} from '../../src/native/functions/battleTurnLifecycle';
import {
  NATIVE_BATTLE_TIMEOUT_RETREAT_FORMAT,NATIVE_NO_ACTIONABLE_UNIT_FORMAT
} from '../../src/native/functions/nativeMessages';

function fixture(){
  const actors=Array.from(
    {length:0x23},(_,index)=>({bytes:Uint8Array.of(index)})
  );
  const state={
    bytes:new Uint8Array(0x524),
    actors,
    view:'view',
    rotation:0
  };
  const calls:unknown[][]=[];
  const host={
    unitId:(actor:{bytes:Uint8Array})=>actor.bytes[0]!,
    actorClass:()=>2,
    actorMode:()=>7,
    hasFlag:(_actor:{bytes:Uint8Array},_mask:number)=>false,
    updateWindow:(window:unknown)=>calls.push(['update',window]),
    showWindow:(window:unknown,command:number)=>{
      calls.push(['show',window,command]);
    },
    commonWord:()=>0,
    previousBattleSession:()=>false,
    clearPreviousBattleSession:()=>calls.push(['clear-previous']),
    characterRecord:(unit:number)=>({bytes:Uint8Array.of(unit)}),
    setGlobalFlags:(value:number)=>calls.push(['flags',value]),
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      if(address==='43ff54')return 1;
      if(address==='453e32')return 0x1234;
      if(address==='42f699')return 0;
      return 0;
    }
  };
  return{state,actors,host,calls};
}

describe('native battle turn lifecycle',()=>{
  it('selects the next actionable unit with the native rotation',()=>{
    const test=fixture();
    test.state.rotation=1;
    expect(nativeRotateAvailableUnit44e706(
      test.state,test.host
    )).toBe(0);
    expect(test.calls).toContainEqual([
      '455298','view',0x1202
    ]);
    expect(test.calls.filter(([address])=>address==='43ff54'))
      .toHaveLength(35);
  });

  it('returns one when no actionable unit remains',()=>{
    const test=fixture();
    test.host.hasFlag=(
      _actor:{bytes:Uint8Array},mask:number
    )=>mask===8;
    expect(nativeRotateAvailableUnit44e706(
      test.state,test.host
    )).toBe(1);
    expect(test.calls.at(-1)).toEqual([
      '42f699',{format:NATIVE_NO_ACTIONABLE_UNIT_FORMAT,args:[]},0
    ]);
  });

  it('preserves phase-screen and side activation order',()=>{
    const test=fixture();
    nativeRefreshBattlePhaseScreen44ed5b(test.host);
    expect(test.calls.map(([address])=>address)).toEqual([
      '41e68f','41e1e9','40be00','42f699','41e222'
    ]);

    test.calls.length=0;
    test.state.bytes[1]=0;
    test.state.bytes[2]=2;
    nativeActivateBattleSide44ed93(
      test.state,0,test.host
    );
    expect(test.calls[0]).toEqual(['449eca',test.state]);
    expect(test.calls).toContainEqual([
      '44ac28',test.state,3,0,0
    ]);
    expect(test.state.bytes[0x10]).toBe(0);
    expect(test.calls).toContainEqual(['44e0d9',test.state]);
  });

  it('runs the complete zero-reset friendly prelude in native order',()=>{
    const test=fixture();
    test.state.bytes[1]=0;
    test.state.bytes[2]=2;
    test.state.bytes[0x10]=0x7f;
    const prelude:string[]=[];
    test.host.call=(address:string,...args:unknown[])=>{
      test.calls.push([address,...args]);
      if(address==='44c601'){
        prelude.push(`c601:${test.state.bytes[0x10]}`);
      }
      if(address==='43c7d6')prelude.push('c7d6');
      if(address==='43c975')prelude.push('c975');
      if(address==='44df61')prelude.push(`damage:${String(args[0])}`);
      if(address==='43cddd')prelude.push('cddd');
      return 0;
    };
    nativeActivateBattleSide44ed93(test.state,0,test.host);
    expect(prelude[0]).toBe('c601:0');
    const messageStart=prelude.indexOf('c7d6');
    const counterStart=prelude.indexOf('c975');
    const damage=prelude.indexOf('damage:0');
    const settlement=prelude.indexOf('cddd');
    expect(messageStart).toBeGreaterThan(0);
    expect(counterStart).toBeGreaterThan(messageStart);
    expect(damage).toBeGreaterThan(counterStart);
    expect(settlement).toBeGreaterThan(damage);
    expect(prelude.filter(value=>value==='damage:0')).toHaveLength(1);
  });

  it('handles exhausted battle sides and runs the 0x44F053 entry',()=>{
    const test=fixture();
    test.state.bytes[1]=0;
    test.state.bytes[2]=1;
    test.state.bytes[3]=1;
    expect(nativeAdvanceBattleSide44eec5(
      test.state,0,test.host
    )).toBe(3);
    expect(test.calls).toContainEqual([
      '42f699',{format:NATIVE_BATTLE_TIMEOUT_RETREAT_FORMAT,args:[]},2
    ]);
    expect(test.calls.at(-1)).toEqual(['44ebfd',test.state]);

    test.calls.length=0;
    expect(nativeRunBattleSession44f053(
      test.state,test.host
    )).toBe(3);
    expect(test.calls[0]).toEqual(['44d427',test.state]);
    expect(test.calls).toContainEqual(['flags',0]);
    expect(test.calls).toContainEqual(['clear-previous']);
    expect(test.calls).toContainEqual(['44eec5',test.state,0]);
  });

  it('runs the weather selector before the next non-initial side',()=>{
    const test=fixture();
    test.state.bytes[1]=0;
    test.state.bytes[2]=1;
    test.state.bytes[3]=2;
    expect(nativeAdvanceBattleSide44eec5(
      test.state,0,test.host
    )).toBe(3);
    const addresses=test.calls.map(([address])=>address);
    expect(addresses.indexOf('449f91')).toBeGreaterThanOrEqual(0);
    expect(addresses.indexOf('449f91')).toBeLessThan(
      addresses.indexOf('44ed93')
    );
    expect(test.calls).toContainEqual(['449f91',test.state,0xff]);
  });

  it('uses the 0x44D092 resume path for an existing battle session',()=>{
    const test=fixture();
    test.state.bytes[1]=0;
    test.state.bytes[2]=1;
    test.state.bytes[3]=1;
    test.host.previousBattleSession=()=>true;
    expect(nativeRunBattleSession44f053(
      test.state,test.host
    )).toBe(0);
    expect(test.calls[0]).toEqual(['44d092',test.state]);
    expect(test.calls).not.toContainEqual(['44d427',test.state]);
    expect(test.calls).toContainEqual(['clear-previous']);
    expect(test.calls).toContainEqual(['44eec5',test.state,1]);
  });

  it('retires unit-id-zero actors before the exhausted-session teardown',()=>{
    const test=fixture();
    test.actors[12]!.bytes[0]=0;
    test.state.bytes[1]=0;
    test.state.bytes[2]=1;
    test.state.bytes[3]=1;
    expect(nativeAdvanceBattleSide44eec5(
      test.state,0,test.host
    )).toBe(3);
    const addresses=test.calls.map(([address])=>address);
    expect(test.calls).toContainEqual(['441744',test.actors[12],0,0]);
    expect(addresses.lastIndexOf('441744')).toBeLessThan(
      addresses.lastIndexOf('44ebfd')
    );
  });

  it('does not enter the teardown actor scan outside phase two',()=>{
    const test=fixture();
    test.state.bytes[1]=1;
    nativePrepareBattleTeardown44ebfd(
      test.state,test.host
    );
    expect(test.calls.map(([address])=>address)).toEqual([
      '476176','4759bc','44a421','479bf1','update'
    ]);
  });

});
