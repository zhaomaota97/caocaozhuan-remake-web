import {describe,expect,it} from 'vitest';
import {
  nativeConstructMainUi4758f8,
  nativeConstructToolbarOwner47b230,
  nativeConstructToolbarUi475937,
  nativeConstructUiOwner47b080,
  nativeCloseRosterWindows479bf1,
  nativeDestroyMainUi475919,
  nativeDestroyToolbarOwner47b1c0,
  nativeDestroyToolbarUi475958,
  nativeDestroyUiOwner47aff0,
  nativeDestroyUiSection47b120,
  nativeDestroyUiSection47b170,
  nativeHideRosterAndRecreateToolbar479bd9,
  nativeResetRosterIds479954,
  nativeResolveRosterId4799b0,
  nativeTeardownEditor47126d,
  nativeTeardownEditor47127c,
  nativeTeardownUiSequence4758e9,
  nativeTeardownUiSequence475928
} from '../../src/native/functions/uiObjectLifecycle';

function section(bytes:Uint8Array,offset:number){
  return{bytes:bytes.subarray(offset)};
}

function owner(){
  const bytes=new Uint8Array(0x140);
  return{
    bytes,
    section06:section(bytes,0x18),
    section13:section(bytes,0x4c),
    section20:section(bytes,0x80),
    section2d:section(bytes,0xb4),
    section38:section(bytes,0xe0)
  };
}

function lifecycleHost(events:string[]=[]){
  const global={count:0};
  const host={
    lifecycleGlobal:()=>global,
    call:(_address:string,..._args:unknown[])=>0,
    appendCallback:(callback:number)=>{
      events.push(`callback:${callback.toString(16)}`);return true;
    },
    setVtable:()=>{},
    releaseExtra:()=>{},
    destroyExtension:()=>{},
    remove:()=>{},
    setWindowProc:()=>0,
    releaseRegistry:()=>{},
    releasePointer:(_pointer:unknown)=>{},
    deleteObject:(_object:unknown)=>{}
  };
  return {global,host,events};
}

function dword(bytes:Uint8Array,offset:number):number{
  return new DataView(
    bytes.buffer,bytes.byteOffset,bytes.byteLength
  ).getUint32(offset,true);
}

describe('native UI object lifecycle',()=>{
  it('preserves the editor and two-part teardown wrappers',()=>{
    const calls:string[]=[];
    const state=owner();
    const tiles=new Map<number,{bytes:Uint8Array}>([
      [0x004b6598,{bytes:new Uint8Array(0x30)}],
      [0x004b6058,{bytes:new Uint8Array(0x30)}]
    ]);
    const fixture=lifecycleHost(calls);
    const host={
      ...fixture.host,
      record:(address:number)=>{
        calls.push(`record:${address.toString(16)}`);
        return tiles.get(address)!;
      },
      displayContext:()=> 'dc',
      deleteDC:(dc:unknown)=>calls.push(`deleteDC:${String(dc)}`)
    };
    nativeTeardownEditor47126d(host);
    nativeTeardownEditor47127c(host);
    nativeTeardownUiSequence4758e9(state,host);
    nativeTeardownUiSequence475928(state,host);
    expect(calls).toEqual([
      'record:4b6598','deleteDC:dc',
      'record:4b6058','deleteDC:dc',
      'callback:475919','callback:475958'
    ]);
  });

  it('constructs and destroys the nested UI owner in native order',()=>{
    const state=owner();
    const fixture=lifecycleHost();
    nativeConstructUiOwner47b080(state,fixture.host);
    expect(fixture.global.count).toBe(6);
    expect([
      0,0x18,0x4c,0x80,0xb4,0xe0
    ].map(offset=>dword(state.bytes,offset))).toEqual([
      0x00487658,0x004876d0,0x004876d0,0x004876d0,
      0x004876e0,0x004876e0
    ]);
    nativeDestroyUiOwner47aff0(state,fixture.host);
    expect(fixture.global.count).toBe(0);
    expect([
      0,0x18,0x4c,0x80,0xb4,0xe0
    ].map(offset=>dword(state.bytes,offset))).toEqual(
      Array(6).fill(0x00486f00)
    );
  });

  it('preserves section payload offsets and main/toolbar wrappers',()=>{
    const firstBytes=new Uint8Array(0x40);
    const secondBytes=new Uint8Array(0x40);
    new DataView(firstBytes.buffer).setUint32(0x20,0x11,true);
    new DataView(secondBytes.buffer).setUint32(0x18,0x22,true);
    const released:number[]=[];
    const firstFixture=lifecycleHost();
    const secondFixture=lifecycleHost();
    firstFixture.host.releasePointer=(pointer:unknown)=>{
      released.push(Number(pointer));
    };
    secondFixture.host.releasePointer=(pointer:unknown)=>{
      released.push(Number(pointer));
    };
    nativeDestroyUiSection47b120(
      {bytes:firstBytes},firstFixture.host
    );
    nativeDestroyUiSection47b170(
      {bytes:secondBytes},secondFixture.host
    );
    expect(released).toEqual([0x11,0x22]);
    expect(dword(firstBytes,0)).toBe(0x00486f00);
    expect(dword(secondBytes,0)).toBe(0x00486f00);

    const fixture=lifecycleHost();
    const state=owner();
    nativeConstructMainUi4758f8(state,fixture.host);
    expect(dword(state.bytes,0)).toBe(0x00487658);
    nativeDestroyMainUi475919(state,fixture.host);
    nativeConstructToolbarUi475937(state,fixture.host);
    expect(dword(state.bytes,0)).toBe(0x00487668);
    nativeDestroyToolbarUi475958(state,fixture.host);
    expect(fixture.global.count).toBe(0);
  });

  it('constructs and destroys the toolbar owner subclass',()=>{
    const state=owner();
    const fixture=lifecycleHost();
    nativeConstructToolbarOwner47b230(state,fixture.host);
    expect(new DataView(state.bytes.buffer).getUint32(0,true))
      .toBe(0x00487668);
    expect(fixture.global.count).toBe(4);
    nativeDestroyToolbarOwner47b1c0(state,fixture.host);
    expect(fixture.global.count).toBe(0);
    expect([0,0x18,0x4c,0x80].map(offset=>dword(state.bytes,offset)))
      .toEqual(Array(4).fill(0x00486f00));
  });

  it('hides the roster before recreating the toolbar',()=>{
    const calls:unknown[][]=[];
    nativeHideRosterAndRecreateToolbar479bd9('main',{
      showWindow:(window:unknown,command:number)=>{
        calls.push(['show',window,command]);
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(calls).toEqual([
      ['show','main',0],
      ['47645e']
    ]);
  });

  it('resets and resolves 0x200 native roster-id entries',()=>{
    const state={
      ids:new Uint32Array(0x200).fill(0x1234),
      current:7
    };
    const calls:unknown[][]=[];
    const baseHost={
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    };
    nativeResetRosterIds479954(state,5,baseHost);
    expect(state.current).toBe(0);
    expect(state.ids[0]).toBe(5);
    expect(state.ids[1]).toBe(0xffff);
    expect(state.ids.slice(2).every(value=>value===0xffff)).toBe(true);
    expect(calls).toEqual([['479728',5]]);

    calls.length=0;
    state.ids[3]=9;
    nativeResolveRosterId4799b0(state,9,{
      ...baseHost,
      findRosterIndex:()=>3
    });
    expect(state.current).toBe(3);
    expect(calls).toEqual([['479728',9]]);

    calls.length=0;
    nativeResolveRosterId4799b0(state,12,{
      ...baseHost,
      findRosterIndex:()=>0xffff
    });
    expect(state.current).toBe(0);
    expect(state.ids[0]).toBe(12);
    expect(calls).toEqual([['479728',12]]);
  });

  it('hides all 0x479BF1 roster windows before resetting ids',()=>{
    const calls:unknown[][]=[];
    const state={
      windows:['a','b','c'] as [unknown,unknown,unknown],
      ids:[1,2,3] as [number,number,number]
    };
    nativeCloseRosterWindows479bf1(state,{
      showWindow:(window:unknown,command:number)=>{
        calls.push(['show',window,command]);
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(calls).toEqual([
      ['show','a',0],['show','b',0],['show','c',0],['426c32']
    ]);
    expect(state.ids).toEqual([0xffff,0xffff,0xffff]);
  });
});
