import {describe,expect,it} from 'vitest';
import {S00Session} from '../../src/app/session';
import {NATIVE_BATTLE_TIMEOUT_RETREAT_FORMAT} from
  '../../src/native/functions/nativeMessages';

describe('S00Session native turn-limit boundary',()=>{
  it('treats a zero limit as an immediate terminal, not unlimited turns',async()=>{
    const writes:Array<[number,number,number]>=[];
    const messages:unknown[]=[];
    let camera:[number,number]|undefined;
    let finished=false;
    const session=Object.create(S00Session.prototype) as any;
    session.turnLimit=0;
    session.nativeBattleTurnIndex=0;
    session.state={
      units:[],
      memory:{
        writeU8:(address:number,value:number)=>writes.push([address,value,1]),
        writeU32:(address:number,value:number)=>writes.push([address,value,4])
      }
    };
    session.presentNativeCenteredMessage=(format:unknown)=>messages.push(format);
    session.renderer={
      showNativeCameraStep:async(x:number,y:number)=>{camera=[x,y];}
    };
    session.finishNativeBattleTerminalBoundary=()=>{finished=true;};

    expect(await session.applyNativeTurnLimitBoundary()).toBe(true);
    expect(messages).toEqual([NATIVE_BATTLE_TIMEOUT_RETREAT_FORMAT]);
    expect(writes).toEqual([
      [0x004b3d08+1,3,1],
      [0x004b3d08+0x14,0,4]
    ]);
    expect(camera).toEqual([0,0]);
    expect(finished).toBe(true);
  });
});
