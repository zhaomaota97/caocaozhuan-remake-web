import {describe,expect,it} from 'vitest';
import {
  nativeCommitShopDialog43dda8,
  nativeDispatchActorMenu43dc21,
  nativeDispatchShopDialog43dcdc,
  nativeDispatchTargetAction43e273,
  nativePlayTerrainSound43f4d3,
  nativeRunShopDialog43dd2b
} from '../../src/native/functions/battleActionControllers';
import {NATIVE_SEALED_FORMAT} from '../../src/native/functions/nativeMessages';

const actor={bytes:Uint8Array.of(0,0,0,0,3)};

describe('native battle action controllers',()=>{
  it('forwards the 0x43F4D3 terrain selector as the 0xFFFF coordinate pair',()=>{
    const calls:unknown[][]=[];
    nativePlayTerrainSound43f4d3(7,{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(calls).toEqual([
      ['43f38b',7,0xffff,0xff]
    ]);
  });

  it('preserves 0x43DC21 flag and menu item branches',()=>{
    const calls:unknown[][]=[];
    const host={
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='4066e0')return 1;
        return 0;
      }
    };
    nativeDispatchActorMenu43dc21({actor},host);
    expect(calls).toEqual([
      ['4066e0',actor,4],
      ['47467a',0x004b69b0,2,1],
      ['42f699',NATIVE_SEALED_FORMAT,2]
    ]);
    calls.length=0;
    let itemReads=0;
    nativeDispatchActorMenu43dc21({actor},{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='4066e0')return 0;
        if(address==='425af0')return 0;
        if(address==='4664cb')return itemReads++===0?4:0xff;
        return 0;
      }
    });
    expect(calls).toContainEqual(['43dc99',actor,4]);
  });

  it('runs the 0x43DCDC and 0x43DD2B shop dialog chain',()=>{
    const calls:unknown[][]=[];
    let dialogReads=0;
    nativeDispatchShopDialog43dcdc({actor},{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='425af0')return 0;
        if(address==='43dd2b')return dialogReads++===0?4:0xff;
        return 0;
      }
    });
    expect(calls).toContainEqual(['43dda8',actor,4]);

    calls.length=0;
    expect(nativeRunShopDialog43dd2b(actor,'main',{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return address==='46eba9'?5:0;
      }
    })).toBe(5);
    expect(calls.map(([address])=>address)).toEqual([
      '43e340','472a10','46eba9','43e3a0'
    ]);
  });

  it('commits selected shop actions and gates 0x43E273 target animation',()=>{
    const calls:unknown[][]=[];
    nativeCommitShopDialog43dda8({actor},2,{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='41dc43')return 1;
        return 0;
      }
    });
    expect(calls).toEqual([
      ['41dc43',0x00497750,2,3,1,0],
      ['442718',actor,6]
    ]);

    calls.length=0;
    const state={
      actor,coordinates:0x0502,actorClass:7,
      actorStatus:1,globalFlags:0
    };
    expect(nativeDispatchTargetAction43e273(
      state,4,5,{
        call:(address:string,...args:unknown[])=>{
          calls.push([address,...args]);return 7;
        }
      }
    )).toBe(1);
    expect(calls).toEqual([
      ['436586',actor,0x0502,4,5,0]
    ]);
    state.actorClass=1;state.globalFlags=0;
    expect(nativeDispatchTargetAction43e273(
      state,4,5,{call:()=>0}
    )).toBe(0);
  });
});
