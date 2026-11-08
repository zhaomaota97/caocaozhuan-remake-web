import {describe,expect,it} from 'vitest';
import {
  nativeDecideAttackRepeat,nativeGenerateAttackResults,
  nativeInitializeAttackContext,
  nativeOrdinaryAttackController,
  nativePresentAttackResults,nativePresentOrdinaryStrike,nativeRunAttackTail,
  nativeWritebackAttackResults
} from '../../src/native/functions/combat';

describe('native ordinary attack stages',()=>{
  it('keeps the 0x4064F1 strike presentation inside the repeat loop',async()=>{
    const events:string[]=[];
    const host={
      iteration:0,
      initialize:()=>{events.push('initialize');},
      applyResult:()=>{events.push('result');},
      presentStrike:()=>{events.push('strike');},
      writeback:()=>{events.push('writeback');},
      continueExchange:()=>{
        events.push('continue');
        return false;
      },
      presentResults:()=>{events.push('results');},
      finish:()=>{events.push('finish');}
    };
    await nativeOrdinaryAttackController(2,7,host);
    expect(events).toEqual([
      'initialize','result','strike','writeback','continue','results','finish'
    ]);
  });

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
      attackRewardEnabled:()=>true,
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

  it('separates 0x600 reward enablement from friendly selection',()=>{
    const context={bytes:new Uint8Array(0x614)};
    const selected:number[]=[];
    nativeInitializeAttackContext(context,2,7,{
      unitIdForSlot:slot=>100+slot,
      classByteForUnit:unitId=>unitId&0xff,
      defenderPosition:()=>({x:8,y:9}),
      fillTargetList:()=>{},
      attackRewardEnabled:()=>false,
      isFriendly:()=>true,
      selectCurrentUnit:unitId=>selected.push(unitId)
    });
    expect(new DataView(context.bytes.buffer).getUint32(0x600,true)).toBe(0);
    expect(selected).toEqual([102]);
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
    context.bytes[0x608]=0;
    let repeatDraws=0;
    expect(nativeDecideAttackRepeat(context,{
      runtimeMode:1,repeatPercent:()=>50,chance:()=>{
        repeatDraws++;return true;
      }
    })).toBe(false);
    expect(repeatDraws).toBe(0);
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

  it('preserves attack-tail recursion, vetoes and counter reset',async()=>{
    const context={bytes:new Uint8Array(0x614)};
    context.bytes[0]=2;context.bytes[0x10]=7;
    new DataView(context.bytes.buffer).setUint32(4,42,true);
    const events:string[]=[];
    let specialCounterEquipment=true;
    const host={
      runtimeCounter:0,
      attackRange:()=>4,
      actorPosition:()=>({x:8,y:9}),
      storeTargetSlot:(slot:number)=>events.push(`store-target-slot:${slot}`),
      call:(address:string,...args:number[])=>{
        events.push(`${address}:${args.join(',')}`);
        if(address==='45f670')return 19;
        if(address==='472c90')return 10;
        if(address==='436586')return 2;
        if(address==='407a09'&&args[2]===0x28)return specialCounterEquipment?1:0;
        return 0;
      },
      nativeRunAttack4064f1:(_context:any,defender:number,attacker:number)=>{
        events.push(`run:${defender}:${attacker}`);
      }
    };
    await nativeRunAttackTail(context,host);
    expect(host.runtimeCounter).toBe(1);
    expect(events).toEqual([
      '45f670:7','store-target-slot:2','472c90:7',
      '4066e0:7,8','407a09:42,0,44','436586:7,2312,4,0,0',
      '435829:7,2','run:7:2'
    ]);

    host.runtimeCounter=1;events.length=0;
    await nativeRunAttackTail(context,host);
    expect(host.runtimeCounter).toBe(2);
    expect(events).toEqual([
      '45f670:7','407a09:19,0,40','store-target-slot:2',
      '472c90:7','4066e0:7,8','407a09:42,0,44','436586:7,2312,4,0,0',
      '435829:7,2','run:7:2'
    ]);
    specialCounterEquipment=false;host.runtimeCounter=1;events.length=0;
    await nativeRunAttackTail(context,host);
    expect(host.runtimeCounter).toBe(0);
    expect(events).toEqual(['45f670:7','407a09:19,0,40']);
    host.runtimeCounter=2;events.length=0;
    await nativeRunAttackTail(context,host);
    expect(host.runtimeCounter).toBe(0);
    expect(events).toEqual([]);
  });

  it('generates per-target damage and native award maxima',()=>{
    const context={bytes:new Uint8Array(0x614)};
    context.bytes[0]=2;context.bytes[0x10]=7;context.bytes[0x11]=0xff;
    const calls:string[]=[];
    nativeGenerateAttackResults(context,{
      runtimeCounter:0,
      chance:percent=>percent===50,
      followupChance:()=>50,
      unitExperienceAward:()=>5,
      weaponExperienceAward:()=>3,
      armorExperienceAward:()=>2,
      call:(address,...args)=>{
        calls.push(`${address}:${args.join(',')}`);
        if(address==='45f670')return 107;
        if(address==='43bc4b')return 20;
        if(address==='472c90')return 100;
        return 0;
      }
    });
    const view=new DataView(context.bytes.buffer);
    expect(view.getUint32(0x84,true)).toBe(30);
    expect(view.getUint32(0x428,true)).toBe(5);
    expect(view.getUint32(0x42c,true)).toBe(3);
    expect(view.getUint32(0x430,true)).toBe(2);
    expect(view.getUint32(0x604,true)).toBe(1);
    expect(calls).toContain('407a09:107,0,57');
  });

  it('writes damage, status masks and experience in native order',()=>{
    const context={bytes:new Uint8Array(0x614)};
    context.bytes[0]=2;context.bytes[1]=7;context.bytes[0x10]=7;context.bytes[0x11]=0xff;
    context.bytes[0x424]=1;
    const view=new DataView(context.bytes.buffer);
    view.setUint32(4,420,true);
    view.setUint32(0x84,12,true);view.setUint32(0x254,5,true);
    view.setUint32(0x430,2,true);
    const calls:string[]=[];
    nativeWritebackAttackResults(context,{
      runtimeCounter:0,
      chance:()=>true,
      call:(address,...args)=>{
        calls.push(`${address}:${args.join(',')}`);
        if(address==='45f670')return 9;
        if(address==='472c90')return 100;
        if(address==='472840')return 20;
        if(address==='406610')return 0x32;
        if(address==='407a09')return [0x23,0x26,0x3e].includes(args[2]??0)?1:0;
        if(address==='43ff54')return 0;
        return 0;
      }
    });
    expect(calls.slice(0,12)).toEqual([
      '407a09:420,0,35','4066c0:7,8','406610:420','4066c0:7,8',
      '407a09:420,0,36','406610:420','407a09:420,0,37','406610:420',
      '407a09:420,0,38','4066c0:7,4','450984:7,2,12,5,0,0,2,1',
      '472c90:7'
    ]);
    expect(calls).toContain('43f6cd:7,2,88');
    expect(calls).toContain('43f70e:7,2,15');
    expect(calls).toContain('406690:7,32');
    expect(calls).toContain(`41dc43:${0x00497750},87,7,0,1`);
  });
});
