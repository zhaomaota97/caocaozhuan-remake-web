import {describe,expect,it} from 'vitest';
import {
  nativeBeginBattleAction44e0d9,
  nativeInitializeBattleAlternate44d092,
  nativeInitializeBattlePrimary44d427
} from '../../src/native/functions/battleInitialization';

function fixture(){
  const actors=Array.from(
    {length:0x73},(_,index)=>{
      const bytes=new Uint8Array(0x24);
      bytes[0]=index;
      return {bytes};
    }
  );
  actors[40]!.bytes[0x0c]=2;
  actors[40]!.bytes[6]=5;
  actors[40]!.bytes[7]=7;
  const state={
    bytes:new Uint8Array(0x524),
    actors,
    view:'view'
  };
  state.bytes[0]=3;
  const calls:unknown[][]=[];
  let aSaveMode=-1;
  const host={
    mainWindow:'main',
    isWindowVisible:()=>false,
    clientRect:()=>({left:0,top:0,right:640,bottom:440}),
    updateWindow:(window:unknown)=>calls.push(['update',window]),
    setActiveWindow:(window:unknown)=>calls.push(['active',window]),
    setGlobalFlags:(value:number)=>calls.push(['flags',value]),
    buffer:(_address:string,_offset:number,size:number)=>
      new Uint8Array(size),
    setGlobalPair:(value:number)=>calls.push(['pair',value]),
    commonWord:()=>0,
    currentScene:()=>3,
    globalByte11:()=>9,
    globalByte04:()=>4,
    runASaveStateMachine:(
      _state:unknown,mode:number
    )=>{
      aSaveMode=mode;
      return mode;
    },
    beginResource:()=>calls.push(['4032b0']),
    openResource:(name:string)=>calls.push(['41fb35',name]),
    readResource:(index:number,output:unknown)=>calls.push(
      ['41fc89',index,output]
    ),
    closeResource:()=>calls.push(['4192c5']),
    endResource:()=>calls.push(['4032d0']),
    call:(address:string,...args:unknown[]):number=>{
      calls.push([address,...args]);
      if(address==='418c90')return 1;
      if(address==='41c2b0')return 8;
      if(address==='41c3c0')return 1;
      return 0;
    }
  };
  return{state,actors,host,calls,get aSaveMode(){return aSaveMode;}};
}

describe('native battle initialization',()=>{
  it('preserves the 0x44D092 alternate initialization sequence',()=>{
    const test=fixture();
    expect(nativeInitializeBattleAlternate44d092(
      test.state,test.host
    )).toBe(0);
    expect(test.state.bytes[1]).toBe(0);
    expect(test.calls[0]).toEqual(['4032b0']);
    expect(test.calls).toContainEqual(['449de6',0]);
    expect(test.calls).toContainEqual(['44c188',test.state]);
    expect(test.calls).toContainEqual([
      '451ab5','view',0,0x38,0x270,0x180
    ]);
    expect(test.calls).toContainEqual(['4745fe',0x004b69b8,8]);
    expect(test.calls.slice(-4).map(([address])=>address)).toEqual([
      '42b81b','active','update','4032d0'
    ]);
  });

  it('preserves the 0x44D427 primary map and actor reset loops',()=>{
    const test=fixture();
    nativeInitializeBattlePrimary44d427(test.state,test.host);
    expect(test.state.bytes[0x11]).toBe(9);
    expect(test.state.bytes[4]).toBe(4);
    expect(test.state.bytes[3]).toBe(0);
    expect(test.state.bytes[5]).toBe(0);
    expect(test.state.bytes[0x19]).toBe(0xff);
    expect(test.state.bytes[0x19+0xfa*5-1]).toBe(0xff);
    expect(test.calls.filter(([address])=>address==='442613'))
      .toHaveLength(0x73);
    expect(test.calls).toContainEqual(['44cc85']);
    expect(test.calls).toContainEqual([
      '455ea3','view',0
    ]);
  });

  it('routes 0x44E0D9 through the external AutoDLL ASave bridge',()=>{
    const test=fixture();
    nativeBeginBattleAction44e0d9(test.state,test.host);
    expect(test.state.bytes[5]).toBe(0);
    expect(test.aSaveMode).toBe(1);
    expect(test.calls).toContainEqual(['45503f','view',5,7]);
    expect(test.calls).toContainEqual(['4759bc',1]);
    test.state.bytes[1]=2;
    test.calls.length=0;
    nativeBeginBattleAction44e0d9(test.state,test.host);
    expect(test.calls).toEqual([]);

    test.state.bytes[1]=0;
    test.host.call=(address:string)=>{
      if(address==='425ad0')return 7;
      if(address==='418c90')return 2;
      return 0;
    };
    nativeBeginBattleAction44e0d9(test.state,test.host);
    expect(test.aSaveMode).toBe(0);
  });
});
