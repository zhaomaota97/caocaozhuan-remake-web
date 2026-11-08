import {describe,expect,it} from 'vitest';
import '../../src/native/registerAll';
import {
  nativeInitializeFileHandles4839c0,
  type NativeCrtFileHandleHost,
  type NativeCrtStartupInfo,
  type NativeCrtStartupState
} from '../../src/native/functions/crtStartup';

class FileHandleHost {
  readonly smallThreshold=0xffff;
  readonly pages:Uint8Array[]=[];
  readonly events:string[]=[];
  readonly handleCounts:number[]=[];
  startup:NativeCrtStartupInfo={reserved2:undefined};
  failAllocation=false;

  allocateSmall(sizeUnits:number):Uint8Array|undefined{
    this.events.push(`allocate:${sizeUnits}`);
    if(this.failAllocation)return undefined;
    const page=new Uint8Array(sizeUnits*0x10);
    this.pages.push(page);
    return page;
  }
  allocateLarge(size:number):Uint8Array|undefined{
    this.events.push(`large:${size}`);
    if(this.failAllocation)return undefined;
    const page=new Uint8Array(size);
    this.pages.push(page);
    return page;
  }
  getStartupInfoA():NativeCrtStartupInfo{
    this.events.push('startup');
    return this.startup;
  }
  getFileType(handle:number):number{
    this.events.push(`type:${handle}`);
    if(handle===100)return 2;
    if(handle===101||handle===11)return 3;
    if(handle===10)return 1;
    return 0;
  }
  getStdHandle(descriptor:number):number{
    this.events.push(`std:${descriptor}`);
    if(descriptor===-10)return 100;
    if(descriptor===-11)return 101;
    return 0xffffffff;
  }
  setHandleCount(count:number):void{
    this.events.push(`set:${count}`);
    this.handleCounts.push(count);
  }
  call(address:string,..._args:unknown[]):number{
    this.events.push(`call:${address}`);
    return 0;
  }
  exit(code:number):never{
    this.events.push(`exit:${code}`);
    throw new Error(`exit ${code}`);
  }
}

function state():NativeCrtStartupState{
  return {
    pages:[],
    handleCount:0,
    heapRetryFlag:0,
    heapRetry:{callback:undefined},
    errorState:{useTable:0}
  };
}

function slot(page:Uint8Array,index:number):{
  handle:number;
  flags:number;
  marker:number;
}{
  const offset=index*8;
  return {
    handle:new DataView(
      page.buffer,page.byteOffset,page.byteLength
    ).getUint32(offset,true),
    flags:page[offset+4]!,
    marker:page[offset+5]!
  };
}

describe('native CRT file-handle initialization 0x4839C0',()=>{
  it('initializes the first page and resolves all three standard handles',()=>{
    const host=new FileHandleHost();
    const runtime=state();
    nativeInitializeFileHandles4839c0(
      runtime,host as NativeCrtFileHandleHost
    );

    expect(runtime.pages).toHaveLength(1);
    expect(runtime.handleCount).toBe(0x20);
    expect(slot(runtime.pages[0]!,5)).toEqual({
      handle:0xffffffff,flags:0,marker:10
    });
    expect(slot(runtime.pages[0]!,0))
      .toEqual({handle:100,flags:0xc1,marker:10});
    expect(slot(runtime.pages[0]!,1))
      .toEqual({handle:101,flags:0x89,marker:10});
    expect(slot(runtime.pages[0]!,2)).toEqual({
      handle:0xffffffff,flags:0xc1,marker:10
    });
    expect(host.handleCounts).toEqual([0x20]);
  });

  it('copies inherited handles and marks inherited slots without std lookup',()=>{
    const host=new FileHandleHost();
    const reserved=new Uint8Array(4+3+3*4);
    const view=new DataView(reserved.buffer);
    view.setUint32(0,3,true);
    reserved.set([1,1,9],4);
    view.setUint32(7,10,true);
    view.setUint32(11,11,true);
    view.setUint32(15,12,true);
    host.startup={reserved2:reserved};
    const runtime=state();

    nativeInitializeFileHandles4839c0(
      runtime,host as NativeCrtFileHandleHost
    );

    expect(runtime.pages).toHaveLength(1);
    expect(slot(runtime.pages[0]!,0))
      .toEqual({handle:10,flags:0x81,marker:10});
    expect(slot(runtime.pages[0]!,1))
      .toEqual({handle:11,flags:0x81,marker:10});
    expect(slot(runtime.pages[0]!,2))
      .toEqual({handle:12,flags:0x89,marker:10});
    expect(host.events.filter(event=>event.startsWith('std:'))).toEqual([]);
    expect(host.handleCounts).toEqual([0x20]);
  });

  it('grows the handle table in native thirty-two-slot pages',()=>{
    const host=new FileHandleHost();
    const count=40;
    const reserved=new Uint8Array(4+count+count*4);
    new DataView(reserved.buffer).setUint32(0,count,true);
    host.startup={reserved2:reserved};
    const runtime=state();

    nativeInitializeFileHandles4839c0(
      runtime,host as NativeCrtFileHandleHost
    );

    expect(runtime.pages).toHaveLength(2);
    expect(runtime.handleCount).toBe(0x40);
    expect(host.handleCounts).toEqual([0x40]);
    expect(
      host.events.filter(event=>event.startsWith('allocate:'))
    ).toHaveLength(2);
  });

  it('preserves the fatal first-page allocation path',()=>{
    const host=new FileHandleHost();
    host.failAllocation=true;
    const runtime=state();
    expect(()=>nativeInitializeFileHandles4839c0(
      runtime,host as NativeCrtFileHandleHost
    )).toThrow('exit 255');
    expect(host.events).toEqual([
      'allocate:16','large:256','call:483c40','exit:255'
    ]);
  });
});
