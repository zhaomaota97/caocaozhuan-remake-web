import {describe,expect,it} from 'vitest';
import '../../src/native/registerAll';
import {
  nativeProcessEntry4817e0,
  type NativeProcessEntryHost,
  type NativeProcessEntryState
} from '../../src/native/functions/processEntry';

function cString(text:string):Uint8Array{
  return Uint8Array.from([...new TextEncoder().encode(text),0]);
}

function wideEnvironment(...entries:string[]):Uint16Array{
  const values:number[]=[];
  for(const entry of entries){
    for(const byte of cString(entry))values.push(byte);
  }
  values.push(0);
  return Uint16Array.from(values);
}

class ProcessEntryHost implements NativeProcessEntryHost {
  readonly smallThreshold=0xffff;
  readonly events:string[]=[];
  readonly allocations:Uint8Array[]=[];
  readonly freed:unknown[]=[];
  readonly exceptionFrames:{target:number;handler:number}[]=[];
  private nextAddress=0x50000;
  private readonly addresses=new Map<ArrayBufferLike,number>();

  getVersion():number{
    this.events.push('version');
    return 0x000a0f01;
  }
  createHeap(_flags:number,_initial:number,_maximum:number):unknown{
    this.events.push('create-heap');
    return {heap:true};
  }
  initializeHeapTable():boolean{
    this.events.push('initialize-heap-table');
    return true;
  }
  destroyHeap(_heap:unknown):void{
    this.events.push('destroy-heap');
  }
  allocate(size:number):Uint8Array{
    const allocation=new Uint8Array(size);
    this.allocations.push(allocation);
    this.addresses.set(allocation.buffer,this.nextAddress);
    this.nextAddress+=Math.max(0x10,size);
    return allocation;
  }
  register(buffer:Uint8Array,address:number):void{
    this.addresses.set(buffer.buffer,address);
  }
  allocateSmall(sizeUnits:number):Uint8Array{
    return this.allocate(sizeUnits*0x10);
  }
  allocateLarge(size:number):Uint8Array{
    return this.allocate(size);
  }
  addressOf(buffer:Uint8Array,offset:number):number{
    const base=this.addresses.get(buffer.buffer);
    if(base===undefined)throw new Error('unregistered process allocation');
    return base+buffer.byteOffset+offset;
  }
  locate(pointer:unknown):undefined{
    this.events.push(`locate:${String(pointer)}`);
    return undefined;
  }
  freeSmall(_location:never):void{
    throw new Error('unexpected small free');
  }
  freeLarge(pointer:unknown):void{
    this.freed.push(pointer);
  }
  getStartupInfoA(){
    this.events.push('startup-info');
    return {reserved2:undefined,flags:1,showWindow:7};
  }
  getFileType(handle:number):number{
    this.events.push(`file-type:${handle}`);
    return handle===100?2:3;
  }
  getStdHandle(descriptor:number):number{
    this.events.push(`std:${descriptor}`);
    return descriptor===-12?0xffffffff:descriptor===-10?100:101;
  }
  setHandleCount(count:number):void{
    this.events.push(`handle-count:${count}`);
  }
  getCommandLineA():Uint8Array{
    this.events.push('command-line');
    return cString('C:\\game\\Ekd5.exe "first arg"');
  }
  getEnvironmentStringsW():Uint16Array{
    this.events.push('environment-wide');
    return wideEnvironment('A=1');
  }
  getEnvironmentStringsA():Uint8Array|undefined{
    throw new Error('unexpected ANSI environment');
  }
  freeEnvironmentStringsW(_value:Uint16Array):void{
    this.events.push('free-environment-wide');
  }
  freeEnvironmentStringsA(_value:Uint8Array):void{
    throw new Error('unexpected ANSI environment free');
  }
  wideCharToMultiByte(
    _codePage:number,_flags:number,input:Uint16Array,length:number,
    output:Uint8Array|undefined,outputLength:number
  ):number{
    this.events.push(output?'convert-environment':'size-environment');
    if(!output)return length;
    const count=Math.min(length,outputLength,output.length);
    for(let index=0;index<count;index++)output[index]=input[index]!&0xff;
    return count;
  }
  getModuleFileNameA(destination:Uint8Array,_size:number):number{
    this.events.push('module-file-name');
    const name=cString('C:\\game\\Ekd5.exe');
    destination.set(name,0);
    return name.length;
  }
  getModuleHandleA():unknown{
    this.events.push('module-handle');
    return 'module';
  }
  call(address:string,...args:unknown[]):number{
    this.events.push(`${address}:${args.length}`);
    if(address==='475264')return 1;
    return 0;
  }
  exit(_code:number):never{
    this.events.push('exit');
    throw new Error('crt exit');
  }
  exitProcess(code:number):never{
    this.events.push(`exit-process:${code}`);
    throw new Error('process exit');
  }
  currentProcess():unknown{
    return 'process';
  }
  terminateProcess(_process:unknown,_code:number):void{
    this.events.push('terminate-process');
  }
  dereference(_address:number):unknown{
    return 0;
  }
  invoke(_callback:unknown):void{}
  installExceptionFrame(target:number,handler:number):unknown{
    this.exceptionFrames.push({target,handler});
    this.events.push('install-frame');
    return 'previous-frame';
  }
  restoreExceptionFrame(token:unknown):void{
    this.events.push(`restore-frame:${String(token)}`);
  }
}

function state():NativeProcessEntryState{
  return {
    version:{platform:0,build:0,minor:0,major:0,combined:0},
    heap:{},
    fileHandles:{
      pages:[],handleCount:0,heapRetryFlag:0,
      heapRetry:{callback:undefined},errorState:{useTable:0}
    },
    environmentStrings:{
      mode:0,heapRetryFlag:0,heapRetry:{callback:undefined}
    },
    environment:{
      block:undefined,pointers:undefined,pointerTableStorage:undefined,
      heapRetryFlag:0,heapRetry:{callback:undefined},
      errorState:{useTable:0}
    },
    commandLine:{
      modulePath:new Uint8Array(0x104),commandLine:undefined,
      modulePathPointer:0,argumentTable:undefined,argumentBytes:undefined,
      argumentStorage:undefined,argumentCount:0,heapRetryFlag:0,
      heapRetry:{callback:undefined},errorState:{useTable:0}
    },
    commandLineLocale:{attributes:new Uint8Array(0x101)},
    crtExit:{
      immediateExit:0,terminationFlag:0,exitMode:0,
      atExitStart:0,atExitEnd:0,initStart:0,initEnd:0,
      terminationStart:0,terminationEnd:0
    },
    exitCallbacks:{},
    application:{capturedReturnValue:42},
    errorState:{useTable:0},
    exceptionFrame:{}
  };
}

describe('native process entry 0x4817E0',()=>{
  it('runs the captured startup chain through WinMain and process exit',()=>{
    const host=new ProcessEntryHost();
    const runtime=state();
    host.register(runtime.commandLine.modulePath,0x70000);
    expect(()=>nativeProcessEntry4817e0(runtime,host)).toThrow(
      'process exit'
    );

    expect(runtime.version).toEqual({
      platform:0x010f,build:0x0a,minor:0x0f,major:0x01,combined:0x010f
    });
    expect(runtime.heap.heap).toEqual({heap:true});
    expect(runtime.fileHandles.handleCount).toBe(0x20);
    expect(runtime.environmentStrings.mode).toBe(1);
    expect(runtime.environment.block).toBeUndefined();
    expect(runtime.environment.pointers).toHaveLength(2);
    expect(runtime.commandLine.argumentCount).toBe(2);
    expect(runtime.crtExit.immediateExit).toBe(1);
    expect(runtime.crtExit.terminationFlag).toBe(1);
    expect(host.exceptionFrames).toEqual([{
      target:0x004877a8,handler:0x00482c08
    }]);
    expect(host.events).toContain('475264:2');
    expect(host.events.at(-1)).toBe('exit-process:42');
  });

  it('preserves the heap-creation failure exit',()=>{
    const host=new ProcessEntryHost();
    const runtime=state();
    host.register(runtime.commandLine.modulePath,0x70000);
    host.createHeap=()=>undefined;
    expect(()=>nativeProcessEntry4817e0(runtime,host)).toThrow(
      'process exit'
    );
    expect(host.events).toContain('483c40:1');
    expect(host.events.at(-1)).toBe('exit-process:255');
    expect(runtime.fileHandles.pages).toHaveLength(0);
  });
});
