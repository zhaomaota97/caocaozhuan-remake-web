import {describe,expect,it} from 'vitest';
import '../../src/native/registerAll';
import {
  nativeBuildEnvironmentPointers482fd0,
  nativeConvertEnvironmentStrings483370,
  type NativeCrtEnvironmentHost,
  type NativeCrtEnvironmentState,
  type NativeEnvironmentStringsHost,
  type NativeEnvironmentStringsState
} from '../../src/native/functions/crtEnvironment';

function cString(text:string):Uint8Array{
  return Uint8Array.from([...new TextEncoder().encode(text),0]);
}

class EnvironmentHeap {
  readonly smallThreshold=0xffff;
  readonly allocations:Uint8Array[]=[];
  readonly freed:unknown[]=[];
  readonly calls:string[]=[];
  readonly exits:number[]=[];
  readonly events:string[]=[];
  failAllocation=false;
  wideEnvironment:Uint16Array|undefined;
  ansiEnvironment:Uint8Array|undefined;
  private nextAddress=0x60000;

  allocate(size:number,fill=0):Uint8Array{
    const allocation=new Uint8Array(size);
    allocation.fill(fill);
    this.allocations.push(allocation);
    return allocation;
  }
  allocateSmall(sizeUnits:number):Uint8Array{
    if(this.failAllocation)return undefined as never;
    return this.allocate(sizeUnits*0x10);
  }
  allocateLarge(size:number):Uint8Array{
    if(this.failAllocation)return undefined as never;
    return this.allocate(size);
  }
  addressOf(buffer:Uint8Array,_offset:number):number{
    const index=this.allocations.indexOf(buffer);
    if(index<0)throw new Error('unknown environment allocation');
    return this.nextAddress+(index<<0x10);
  }
  locate(_pointer:unknown):undefined{
    return undefined;
  }
  freeSmall(_location:never):void{
    throw new Error('unexpected small-environment free');
  }
  freeLarge(pointer:unknown):void{
    this.freed.push(pointer);
  }
  call(address:string,..._args:unknown[]):number{
    this.calls.push(address);
    return 0;
  }
  exit(code:number):never{
    this.exits.push(code);
    throw new Error(`exit ${code}`);
  }
  getEnvironmentStringsW():Uint16Array|undefined{
    this.events.push('getW');
    return this.wideEnvironment;
  }
  getEnvironmentStringsA():Uint8Array|undefined{
    this.events.push('getA');
    return this.ansiEnvironment;
  }
  freeEnvironmentStringsW(_value:Uint16Array):void{
    this.events.push('freeW');
  }
  freeEnvironmentStringsA(_value:Uint8Array):void{
    this.events.push('freeA');
  }
  wideCharToMultiByte(
    _codePage:number,_flags:number,input:Uint16Array,length:number,
    output:Uint8Array|undefined,outputLength:number
  ):number{
    this.events.push(output?'convert':'size');
    if(!output)return length;
    const count=Math.min(length,outputLength,output.length);
    for(let index=0;index<count;index++)output[index]=input[index]!&0xff;
    return count;
  }
}

function environmentBlock(...entries:string[]):Uint8Array{
  return Uint8Array.from([
    ...entries.flatMap(entry=>[...cString(entry)]),0
  ]);
}

describe('native CRT environment pointer builder 0x482FD0',()=>{
  it('copies non-assignment entries and releases the original block',()=>{
    const host=new EnvironmentHeap();
    const block=environmentBlock(
      'PATH=C:\\bin','=C:=C:\\','HOME=C:\\home'
    );
    const state:NativeCrtEnvironmentState={
      block,
      pointers:undefined,
      pointerTableStorage:undefined,
      heapRetryFlag:0,
      heapRetry:{callback:undefined},
      errorState:{useTable:0}
    };

    nativeBuildEnvironmentPointers482fd0(
      state,host as NativeCrtEnvironmentHost
    );

    expect(state.block).toBeUndefined();
    expect(state.pointers).toHaveLength(3);
    const path=cString('PATH=C:\\bin');
    const home=cString('HOME=C:\\home');
    expect([...state.pointers![0]!.subarray(0,path.length)]).toEqual([...path]);
    expect([...state.pointers![1]!.subarray(0,home.length)]).toEqual([...home]);
    expect(state.pointers![2]).toBeUndefined();
    expect(host.freed).toEqual([block]);

    const table=new Uint32Array(
      state.pointerTableStorage!.buffer,
      state.pointerTableStorage!.byteOffset,
      3
    );
    expect([...table]).toEqual([
      host.addressOf(state.pointers![0]!,0),
      host.addressOf(state.pointers![1]!,0),
      0
    ]);
    expect(host.allocations).toHaveLength(3);
    expect(host.allocations[0]!.length).toBe(16);
    expect(host.allocations[1]!.length).toBe(16);
    expect(host.allocations[2]!.length).toBe(16);
    expect(host.calls).toEqual([]);
  });

  it('preserves the native allocation-failure exit path',()=>{
    const host=new EnvironmentHeap();
    const state:NativeCrtEnvironmentState={
      block:environmentBlock('PATH=C:\\bin'),
      pointers:undefined,
      pointerTableStorage:undefined,
      heapRetryFlag:0,
      heapRetry:{callback:undefined},
      errorState:{useTable:0}
    };
    host.failAllocation=true;

    expect(()=>nativeBuildEnvironmentPointers482fd0(
      state,host as NativeCrtEnvironmentHost
    )).toThrow('exit 255');
    expect(host.calls).toEqual(['483c40']);
    expect(host.exits).toEqual([255]);
    expect(state.block).toBeDefined();
  });

  it('rejects a truncated environment block instead of treating the end as NUL',()=>{
    const host=new EnvironmentHeap();
    const state:NativeCrtEnvironmentState={
      block:Uint8Array.from([0x41,0x3d,0x42]),
      pointerTableStorage:undefined,
      heapRetryFlag:0,
      heapRetry:{callback:undefined},
      errorState:{useTable:0}
    };
    expect(()=>nativeBuildEnvironmentPointers482fd0(
      state,host as NativeCrtEnvironmentHost
    )).toThrow('Native environment block is not NUL-terminated at offset 0');
  });
});

function wideEnvironment(...entries:string[]):Uint16Array{
  const values:number[]=[];
  for(const entry of entries){
    for(const byte of cString(entry))values.push(byte);
  }
  values.push(0);
  return Uint16Array.from(values);
}

describe('native CRT environment A/W adapter 0x483370',()=>{
  it('queries, allocates, converts and releases a wide environment block',()=>{
    const host=new EnvironmentHeap();
    host.wideEnvironment=wideEnvironment('A=1','B=2');
    const state:NativeEnvironmentStringsState={
      mode:0,
      heapRetryFlag:0,
      heapRetry:{callback:undefined}
    };

    const result=nativeConvertEnvironmentStrings483370(
      state,host as NativeEnvironmentStringsHost
    );

    expect(state.mode).toBe(1);
    expect([...result!.subarray(0,9)]).toEqual([
      0x41,0x3d,0x31,0,0x42,0x3d,0x32,0,0
    ]);
    expect(host.events).toEqual(['getW','size','convert','freeW']);
  });

  it('falls back to the ANSI block and preserves the copy/free order',()=>{
    const host=new EnvironmentHeap();
    host.ansiEnvironment=Uint8Array.from([
      0x41,0x3d,0x31,0,0x42,0x3d,0x32,0,0
    ]);
    const state:NativeEnvironmentStringsState={
      mode:0,
      heapRetryFlag:0,
      heapRetry:{callback:undefined}
    };

    const result=nativeConvertEnvironmentStrings483370(
      state,host as NativeEnvironmentStringsHost
    );

    expect(state.mode).toBe(2);
    expect([...result!.subarray(0,9)]).toEqual([
      0x41,0x3d,0x31,0,0x42,0x3d,0x32,0,0
    ]);
    expect(host.events).toEqual(['getW','getA','freeA']);
  });

  it('releases the wide source when the destination allocation fails',()=>{
    const host=new EnvironmentHeap();
    host.wideEnvironment=wideEnvironment('A=1');
    host.failAllocation=true;
    const state:NativeEnvironmentStringsState={
      mode:1,
      heapRetryFlag:0,
      heapRetry:{callback:undefined}
    };

    expect(nativeConvertEnvironmentStrings483370(
      state,host as NativeEnvironmentStringsHost
    )).toBeUndefined();
    expect(host.events).toEqual(['getW','size','freeW']);
  });
});
