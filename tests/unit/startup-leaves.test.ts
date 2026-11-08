import {describe,expect,it} from 'vitest';
import {
  nativeClearDualStorage403470,
  nativeComputeStorageRowOffset402f21,
  nativeExceptionContinue402016,
  nativeExceptionContinue40310a,
  nativeInitializeTable4026ba,
  nativeDestroyGlobalWinModule40319a,
  nativeDestroyWinModule40133e,
  nativeDrainSceneUntilExit40bba8,
  nativeInitializeWinModule40316a,
  nativeInitializeWinModule4031a9,
  nativeResetAndDrainScene40bdd7
  ,nativeRenderSceneBackground40bc37,nativeReadTableChunks4028a6,
  nativeSceneBackgroundSelection40bc37,
  type NativeTableLoadState
} from '../../src/native/functions/startupLeaves';

describe('native startup leaves',()=>{
  it('keeps both ATL wrapper call orders',()=>{
    const calls:unknown[][]=[];
    const host={
      call:(address:string,...args:number[])=>{
        calls.push([address,...args]);
        return 0;
      },
      appendCallback:(callback:number)=>{
        calls.push([callback.toString(16)]);return true;
      }
    };
    nativeInitializeWinModule40316a(host);
    nativeInitializeWinModule4031a9(host);
    expect(calls).toEqual([
      ['401265',0x004917b0],
      ['40319a'],
      ['403510',0x00492788],
      ['4031d9']
    ]);
  });

  it('delegates the global and local module destructors',()=>{
    const state={
      bytes:new Uint8Array(0x1000)
    };
    const host={free:(_pointer:unknown)=>{}} as never;
    expect(()=>nativeDestroyWinModule40133e(state,host)).not.toThrow();
    expect(()=>nativeDestroyGlobalWinModule40319a(state,host)).not.toThrow();
    expect(state.bytes.every(value=>value===0)).toBe(true);
  });

  it('clears both 0xA0-byte 0x403470 storage halves',()=>{
    const state={bytes:new Uint8Array(0x140)};
    state.bytes.fill(0xff);
    nativeClearDualStorage403470(state);
    expect(state.bytes.every(value=>value===0)).toBe(true);
  });

  it('drains 0x40BBA8 only outside mode two and exit bits',()=>{
    const calls:string[]=[];
    const state={mode:0};
    nativeDrainSceneUntilExit40bba8(state,{
      advanceStoryQueue:()=>{
        calls.push('4180c1');
        state.mode=2;
      }
    });
    expect(calls).toEqual(['4180c1']);
  });

  it('runs 0x40BDD7 background rebuild then drain',()=>{
    const calls:string[]=[];
    const state={mode:2};
    expect(nativeResetAndDrainScene40bdd7(state,{
      rebuildSceneBackground:()=>{calls.push('40bc37');state.mode=2;},
      advanceStoryQueue:()=>calls.push('4180c1')
    })).toBe(2);
    expect(calls).toEqual(['40bc37']);
  });

  it('preserves the 0x402F21 byte and dimension query order',()=>{
    const events:string[]=[];
    const state={bytes:new Uint8Array(0x20)};
    state.bytes[0x1c]=1;
    state.bytes[0x1d]=2;
    state.bytes[0x1e]=3;
    state.bytes[0x1f]=4;
    expect(nativeComputeStorageRowOffset402f21(state,{
      dimension:()=>{events.push('4036c0');return 10;}
    })).toBe(0x14+0x14+20+30+0xc00);
    expect(events).toEqual(['4036c0','4036c0']);
  });

  it('preserves captured exception continuations',()=>{
    const events:string[]=[];
    const target={bytes:new Uint8Array(0x1000)};
    const host={
      reset:()=>events.push('reset'),
      call:(address:string,...args:unknown[])=>
        events.push(`${address}:${args.join(',')}`),
      continuation:(address:number)=>{
        events.push(`continue:${address}`);
        return address;
      }
    };
    expect(nativeExceptionContinue402016(target,host)).toBe(0x0040202d);
    expect(nativeExceptionContinue40310a(target,host)).toBe(0x00403123);
    expect(events).toEqual([
      'reset','481030:0,0','continue:4202541',
      '4025ae:[object Object],1','481030:0,0','continue:4206883'
    ]);
  });

  it('runs 0x40BC37 mode selection and redraw order',()=>{
    const events:string[]=[];
    const state={
      scene:{bytes:new Uint8Array(4)},
      resourceView:{limit:0x100000,basePointer:0x1000,mode:4},
      cachedKey:[-1,-1,-1] as [number,number,number]
    };
    state.scene.bytes[1]=9;
    nativeRenderSceneBackground40bc37(state,{
      allocate:()=>0,
      sceneMode:()=>2,
      mapPointer:()=> 'map',
      loadMapDescriptor:(key,pointer)=>
        events.push(`load:${key}:${String(pointer)}`),
      call:(address,...args)=> {
        events.push(`${address}:${args.join(',')}`);
        return 0;
      }
    });
    expect(events[0]).toBe('42b81b:14');
    expect(events).toContain('40bc1a:49,map');
    expect(events.slice(-2)).toEqual([
      '41e5f6:','42b81b:0'
    ]);
    expect(events).toContain('47e09b:0,40,640,400,map');
    expect(state.cachedKey).toEqual([-1,-1,0x31]);
  });

  it('maps 0x40BC37 story modes to the native resource layouts',()=>{
    expect(nativeSceneBackgroundSelection40bc37(0,17)).toEqual({
      sceneMode:0,sceneByte:17,resourceIndex:17,
      workSize:0x3e800,copyMode:'linear'
    });
    expect(nativeSceneBackgroundSelection40bc37(1,0)).toEqual({
      sceneMode:1,sceneByte:0,resourceIndex:114,
      workSize:0x7d000,copyMode:'linear'
    });
    expect(nativeSceneBackgroundSelection40bc37(2,53)).toEqual({
      sceneMode:2,sceneByte:53,resourceIndex:93,
      workSize:0,copyMode:'tiled'
    });
  });

  it('maps every byte scene key with native wrap semantics',()=>{
    for(let sceneByte=0;sceneByte<=0xff;sceneByte++){
      expect(nativeSceneBackgroundSelection40bc37(0,sceneByte)).toEqual({
        sceneMode:0,sceneByte,resourceIndex:sceneByte,
        workSize:0x3e800,copyMode:'linear'
      });
      expect(nativeSceneBackgroundSelection40bc37(1,sceneByte)).toEqual({
        sceneMode:1,sceneByte,resourceIndex:(sceneByte+0x72)&0xff,
        workSize:0x7d000,copyMode:'linear'
      });
      expect(nativeSceneBackgroundSelection40bc37(2,sceneByte)).toEqual({
        sceneMode:2,sceneByte,resourceIndex:(sceneByte+0x28)&0xff,
        workSize:0,copyMode:'tiled'
      });
    }
  });

  it('loads both 0x4028A6 table halves in native order',()=>{
    const state={
      bytes:new Uint8Array(0x24),
      stream:'stream',
      tablePointer:{
        first:new Array<Uint8Array|undefined>(40),
        second:new Array<Uint8Array|undefined>(40)
      },
      chunkIndex:0
    };
    state.bytes[0x1c]=1;
    state.bytes[0x1d]=2;
    state.bytes[0x1e]=1;
    const events:string[]=[];
    expect(nativeReadTableChunks4028a6(state,{
      read:(_stream,_offset,size,buffer)=>{
        events.push(`read:${size}:${buffer.length}`);
        return size;
      },
      chunkSize:()=>10,
      indexForSize:()=>0,
      allocate:size=>{
        events.push(`allocate:${size}`);
        return new Uint8Array(size);
      },
      free:()=>{},
      swapHeap:()=>0,
      status:()=>1,
      prepare:(_stream,size)=>events.push(`prepare:${size}`)
    })).toBe(1);
    expect(events).toEqual([
      'prepare:40','allocate:10','read:10:10',
      'allocate:10','read:10:10','allocate:10','read:10:10'
    ]);
    expect(state.tablePointer.first.filter(Boolean)).toHaveLength(2);
    expect(state.tablePointer.second.filter(Boolean)).toHaveLength(1);
  });

  it('runs the 0x4026BA header and table teardown transaction',()=>{
    const state:NativeTableLoadState={
      bytes:new Uint8Array(0x24),
      stream:'stream',
      tablePointer:undefined,
      tableBlock:undefined,
      chunkIndex:-1
    };
    state.bytes[0x1d]=1;
    new DataView(state.bytes.buffer).setUint32(0x20,100,true);
    const events:string[]=[];
    expect(nativeInitializeTable4026ba(state,{
      read:(_stream,_offset,size,buffer)=>{
        events.push(`header:${size}:${buffer.length}`);
        return size;
      },
      chunkSize:()=>4,
      indexForSize:size=>{
        events.push(`index:${size}`);
        return 11;
      },
      allocate:size=>new Uint8Array(size),
      free:()=>events.push('free'),
      swapHeap:()=>0,
      status:()=>1,
      prepare:()=>{}
    })).toBe(1);
    expect(new DataView(state.bytes.buffer).getUint32(0x20,true)).toBe(2);
    expect(state.chunkIndex).toBe(11);
    expect(state.tablePointer?.first.filter(Boolean)).toHaveLength(1);
  });
});
