import {describe,expect,it} from 'vitest';
import {
  nativeDecideAttackRepeat,nativeInitializeAttackContext,
  nativePresentAttackResults,nativePresentOrdinaryStrike,nativeRunAttackTail
} from '../../src/native/functions/combat';

describe('native ordinary attack stages',()=>{
  it('initializes the native attack context fields and arrays',()=>{
    const context={bytes:new Uint8Array(0x614)};
    const events:string[]=[];
    nativeInitializeAttackContext(context,2,7,{
      unitIdForSlot:slot=>100+slot,
      classByteForUnit:unitId=>unitId&0xff,
      defenderPosition:()=>({x:8,y:9}),
      fillTargetList:(attacker,defender,classByte,output)=>{
        events.push(`targets:${attacker}:${defender}:${classByte}`);
        if(output.length>1)output[1]=11;
      },
      isFriendly:()=>true,
      selectCurrentUnit:unitId=>events.push(`select:${unitId}`)
    });
    expect([...context.bytes.slice(0,2)]).toEqual([2,7]);
    expect(new DataView(context.bytes.buffer).getUint32(4,true)).toBe(102);
    expect(new DataView(context.bytes.buffer).getUint32(8,true)).toBe(0x004a1b68+102*0x48);
    expect([context.bytes[0x424],context.bytes[0x425],context.bytes[0x426]])
      .toEqual([102,8,9]);
    expect(context.bytes[0x10]).toBe(7);
    expect([context.bytes[0x11],context.bytes[0x12]]).toEqual([11,0xff]);
    expect(new DataView(context.bytes.buffer).getUint32(0x600,true)).toBe(1);
    expect(events).toEqual(['targets:2:7:102','select:102']);
  });

  it('presents HP/MP and applies the native repeat gate',()=>{
    const context={bytes:new Uint8Array(0x614)};
    const view=new DataView(context.bytes.buffer);
    context.bytes[0]=2;context.bytes[1]=7;context.bytes[0x10]=7;
    view.setUint32(8,0x004a1b68+3*0x48,true);
    view.setUint32(0x428,12,true);view.setUint32(0x42c,5,true);
    const calls:string[]=[];
    nativePresentAttackResults(context,{
      call:(address,...args)=> {
        calls.push(`${address}:${args.join(',')}`);
        return address==='406650'?4:0;
      }
    });
    const character=String(0x004a1b68+3*0x48);
    expect(calls).toEqual([
      '450984:2,7,0,0,12,5,0,1',
      `406650:${character}`,
      `408950:${character},16,1`,
      `4082d6:${character},0,5`
    ]);

    expect(nativeDecideAttackRepeat(context,{
      runtimeMode:0,repeatPercent:()=>50,chance:percent=>percent===50
    })).toBe(true);
    expect(context.bytes[1]).toBe(7);
    context.bytes[0x608]=1;
    expect(nativeDecideAttackRepeat(context,{
      runtimeMode:0,repeatPercent:()=>50,chance:()=>true
    })).toBe(false);
  });

  it('preserves the native attack presentation and optional dialogue order',()=>{
    const context={bytes:new Uint8Array(0x614)};
    context.bytes[0]=2;context.bytes[0x10]=7;
    context.bytes[0x425]=8;context.bytes[0x426]=9;context.bytes[0x604]=1;
    const events:string[]=[];
    nativePresentOrdinaryStrike(context,{
      chance:percent=>percent===0x19,
      call:(address,...args)=>{
        events.push(`${address}:${args.join(',')}`);
        return address==='43e320'?3:0;
      }
    });
    expect(events).toEqual([
      '403b8f:2','43e320:7','435829:7,2','403d85:2,0','406670:7,3',
      '435829:7,255','455123:4932176,8,9,7','40c02f:0,0',
      '43fcc9:2','45965d:0,0','4044e9:'
    ]);
  });

  it('preserves attack-tail recursion, vetoes and counter reset',()=>{
    const context={bytes:new Uint8Array(0x614)};
    context.bytes[0]=2;context.bytes[0x10]=7;
    const events:string[]=[];
    const host={
      runtimeCounter:0,
      actorPosition:()=>({x:8,y:9}),
      storeTargetSlot:(slot:number)=>events.push(`store-target-slot:${slot}`),
      call:(address:string,...args:number[])=>{
        events.push(`${address}:${args.join(',')}`);
        if(address==='45f670')return 19;
        if(address==='43f8be')return 4;
        if(address==='472c90')return 10;
        if(address==='436586')return 2;
        return 0;
      },
      runAttack:(_context:any,defender:number,attacker:number)=>
        events.push(`run:${defender}:${attacker}`)
    };
    nativeRunAttackTail(context,host);
    expect(host.runtimeCounter).toBe(1);
    expect(events).toEqual([
      '45f670:7','store-target-slot:2','43f8be:7','472c90:7',
      '4066e0:7,8','407a09:19,0,44','436586:7,2312,4,0,0',
      '435829:7,2','run:7:2'
    ]);

    host.runtimeCounter=1;events.length=0;
    nativeRunAttackTail(context,host);
    expect(host.runtimeCounter).toBe(2);
    expect(events).toEqual([
      '45f670:7','407a09:19,0,40','store-target-slot:2','43f8be:7',
      '472c90:7','4066e0:7,8','407a09:19,0,44','436586:7,2312,4,0,0',
      '435829:7,2','run:7:2'
    ]);
    host.runtimeCounter=2;events.length=0;
    nativeRunAttackTail(context,host);
    expect(host.runtimeCounter).toBe(0);
    expect(events).toEqual([]);
  });
});
