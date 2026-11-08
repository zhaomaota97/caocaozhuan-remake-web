import {describe,expect,it} from 'vitest';
import {
  nativeRunUnitActionController43dde3,
  nativeRunBattleActionState43d538,
  nativeSelectAdjacentTarget43dada
} from '../../src/native/functions/battleActionState';
import {
  NATIVE_ALLY_UNIT_FORMAT,NATIVE_CONFUSED_FORMAT,
  NATIVE_ALREADY_ACTED_FORMAT,NATIVE_ENEMY_UNIT_FORMAT
} from '../../src/native/functions/nativeMessages';

function fixture(){
  const actor={bytes:new Uint8Array(0x24)};
  actor.bytes[4]=2;
  actor.bytes[6]=3;
  actor.bytes[7]=4;
  actor.bytes[0]=9;
  const calls:unknown[][]=[];
  const host={
    view:'view',
    globalFlags:()=>0,
    selectUnitPair:()=>({x:5,y:6}),
    cellAt:()=>0,
    path:()=>Uint8Array.of(1),
    neighbor:()=>({x:6,y:4}),
    unitId:(record:{bytes:Uint8Array})=>record.bytes[0]!,
    characterRecord:(unit:number)=>({bytes:Uint8Array.of(unit)}),
    actor:(slot:number)=>({bytes:Uint8Array.of(slot)}),
    isWindowVisible:()=>false,
    attackRange:()=>3,
    buffer:(_address:string,_offset:number,size:number)=>
      new Uint8Array(size),
    call:(address:string,...args:unknown[]):number=>{
      calls.push([address,...args]);
      if(address==='406710')return 1;
      if(address==='425af0')return 0;
      if(address==='425ad0')return 7;
      if(address==='4066e0')return 0;
      if(address==='43f74f')return 5;
      if(address==='43ff54')return 1;
      if(address==='435884')return 2;
      if(address==='45533d')return 3;
      if(address==='472c90')return 1;
      return 0;
    }
  };
  return{actor,host,calls};
}

describe('native battle action state',()=>{
  it('selects the matching unit in 0x43D538 and returns success',()=>{
    const test=fixture();
    expect(nativeRunBattleActionState43d538(
      test.actor,test.host
    )).toBe(1);
    expect(test.calls).toContainEqual([
      '438308',test.actor,0x0403,5,0,0xff,0xff,1
    ]);
    expect(test.calls).toContainEqual(['4401a8',test.actor,{x:5,y:6}]);
    expect(test.calls).toContainEqual(['4539dc','view',0x0403,0xff,0]);
    expect(test.calls).toContainEqual(['47467a',0x004b69b0,0,1]);
  });

  it('preserves the PE enemy-unit format on the state-zero error branch',()=>{
    const test=fixture();
    test.host.call=(address:string,...args:unknown[]):number=>{
      test.calls.push([address,...args]);
      if(address==='406710')return 0;
      if(address==='43f74f')return 5;
      if(address==='43ff54')return 1;
      if(address==='425ad0')return 7;
      return 0;
    };
    nativeRunBattleActionState43d538(test.actor,test.host);
    expect(test.calls).toContainEqual([
      '42f699',NATIVE_ENEMY_UNIT_FORMAT,2
    ]);
  });

  it('selects the state-zero/one/five/six PE message branches',()=>{
    const cases=[
      {mask80:0,mode7:false,mask8:0,mask2:0,format:NATIVE_ENEMY_UNIT_FORMAT},
      {mask80:1,mode7:true,mask8:0,mask2:0,format:NATIVE_ALLY_UNIT_FORMAT},
      {mask80:0,mode7:true,mask8:1,mask2:0,format:NATIVE_CONFUSED_FORMAT},
      {mask80:0,mode7:true,mask8:0,mask2:1,format:NATIVE_ALREADY_ACTED_FORMAT}
    ];
    for(const row of cases){
      const test=fixture();
      test.host.call=(address:string,...args:unknown[]):number=>{
        test.calls.push([address,...args]);
        if(address==='406710')return row.format===NATIVE_ENEMY_UNIT_FORMAT?0:1;
        if(address==='425af0'){
          const mask=Number(args[1]??0)&0xff;
          return mask===0x80?row.mask80:mask===2?row.mask2:0;
        }
        if(address==='425ad0')return row.mode7?7:0;
        if(address==='4066e0')return (Number(args[1]??0)&8)===8?row.mask8:0;
        if(address==='43f74f')return 5;
        if(address==='43ff54')return 1;
        return 0;
      };
      nativeRunBattleActionState43d538(test.actor,test.host);
      expect(test.calls).toContainEqual(['42f699',row.format,2]);
    }
  });

  it('re-enters 0x43D538 selection when global flag eight interrupts',()=>{
    const test=fixture();
    test.actor.bytes[4]=0x20;
    let selections=0,slotReads=0;
    test.host.globalFlags=()=>8;
    test.host.selectUnitPair=()=>{
      selections++;
      return {x:5,y:6};
    };
    (test.host as any).call=(address:string,...args:unknown[]):number=>{
      test.calls.push([address,...args]);
      if(address==='43f74f')return 5;
      if(address==='43ff54')return 1;
      if(address==='406710')return 1;
      if(address==='425af0')return 0;
      if(address==='425ad0')return 7;
      if(address==='4066e0')return 0;
      if(address==='435884'){
        slotReads++;
        return slotReads>=4?0xff:2;
      }
      return 0;
    };
    const result=nativeRunBattleActionState43d538(
      test.actor,test.host
    );
    expect(result).toBe(1);
    expect(selections).toBe(2);
    expect(test.calls.filter(([address])=>address==='4350c0'))
      .toHaveLength(1);
  });

  it('preserves the 0x43DADA adjacent target commit',()=>{
    const test=fixture();
    nativeSelectAdjacentTarget43dada(test.actor,test.host);
    expect(test.calls).toEqual([
      ['43f917',test.actor],
      ['45533d','view',2,3,1,0xff],
      ['435829',2,3],
      ['4064f1',0x004927f0,2,3],
      ['472c90',0x004b2c50+3*0x24],
      ['442718',test.actor,6],
      ['453b13','view']
    ]);
  });

  it('passes the adjacent-target equipment class as 0x407A09 param three',()=>{
    const test=fixture();
    test.host.call=(address:string,...args:unknown[]):number=>{
      test.calls.push([address,...args]);
      if(address==='45533d')return 3;
      if(address==='472c90')return 0;
      if(address==='407a09')return 1;
      if(address==='436586')return 0xff;
      return 0;
    };

    nativeSelectAdjacentTarget43dada(test.actor,test.host);

    expect(test.calls).toContainEqual([
      '407a09',{bytes:Uint8Array.of(9)},0,'.'
    ]);
  });

  it('enters and leaves the 0x43DDE3 unit action controller in native order',()=>{
    const test=fixture();
    test.host.call=(address:string,...args:unknown[])=>{
      test.calls.push([address,...args]);
      if(address==='41df70')return 5;
      if(address==='43d538')return 1;
      if(address==='407a09')return 0;
      if(address==='40d9ee')return 0;
      if(address==='425af0')return 1;
      return 0;
    };
    expect(nativeRunUnitActionController43dde3(
      test.actor,test.host
    )).toBe(1);
    expect(test.calls[0]).toEqual(['41df70',test.actor]);
    expect(test.calls).toContainEqual(['43d538',test.actor]);
    expect(test.calls).toContainEqual([
      '45bba0',0x004b5e98,3,4
    ]);
    expect(test.calls).toContainEqual([
      '43e273',test.actor.bytes[4],3,0
    ]);
    expect(test.calls).toContainEqual([
      '407a09',{bytes:Uint8Array.of(9)},0,'3'
    ]);
    expect(test.calls).toContainEqual(['453e32','view']);
    expect(test.calls.at(-1)).toEqual([
      '425af0',test.actor,2
    ]);
  });
});
