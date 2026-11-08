import {describe,expect,it} from 'vitest';
import '../../src/native/registerAll';
import {
  nativeReportRuntimeError483c40,
  type NativeRuntimeErrorHost,
  type NativeRuntimeErrorState
} from '../../src/native/functions/crtRuntimeError';

const encoder=new TextEncoder();
const decoder=new TextDecoder();

function cString(text:string):Uint8Array{
  return Uint8Array.from([...encoder.encode(text),0]);
}

class RuntimeErrorHost {
  readonly events:string[]=[];
  readonly writes:{handle:number;data:number[];count:number}[]=[];
  readonly messages:unknown[][]=[];
  moduleName='C:\\game\\Ekd5.exe';

  getStdHandle(descriptor:number):number{
    this.events.push(`std:${descriptor}`);
    return 0x55;
  }
  writeFile(
    handle:number,data:Uint8Array,count:number,written:{value:number}
  ):number{
    this.events.push(`write:${handle}`);
    this.writes.push({handle,data:[...data],count});
    written.value=count;
    return 1;
  }
  getModuleFileNameA(destination:Uint8Array,_size:number):number{
    this.events.push('module');
    const name=cString(this.moduleName);
    destination.set(name,0);
    return name.length;
  }
  loadLibrary(name:string):unknown{
    this.events.push(`load:${name}`);
    return undefined;
  }
  getProcAddress(_module:unknown,name:string):unknown{
    this.events.push(`proc:${name}`);
    return undefined;
  }
}

function state():NativeRuntimeErrorState{
  return {
    consoleMode:0,
    tableConsoleMode:0,
    handlePages:[],
    dialog:{}
  };
}

function decode(value:unknown):string{
  const bytes=value as Uint8Array;
  const end=bytes.indexOf(0);
  return decoder.decode(bytes.subarray(0,end<0?bytes.length:end));
}

describe('native CRT runtime-error reporter 0x483C40',()=>{
  it('writes a table message to the native stderr handle',()=>{
    const host=new RuntimeErrorHost();
    const runtime=state();
    runtime.consoleMode=1;
    const page=new Uint8Array(0x100);
    new DataView(page.buffer).setUint32(0x10,42,true);
    runtime.handlePages=[page];

    nativeReportRuntimeError483c40(
      2,runtime,host as NativeRuntimeErrorHost
    );

    expect(host.writes).toHaveLength(1);
    expect(host.writes[0]!.handle).toBe(42);
    expect(decoder.decode(Uint8Array.from(host.writes[0]!.data)))
      .toBe('R6002\r\n- floating point not loaded\r\n');
    expect(host.events).toEqual(['write:42']);
  });

  it('falls back to GetStdHandle only when slot two is absent',()=>{
    const host=new RuntimeErrorHost();
    const runtime=state();
    runtime.consoleMode=1;
    nativeReportRuntimeError483c40(
      0x0a,runtime,host as NativeRuntimeErrorHost
    );
    expect(host.events).toEqual(['std:-12','write:85']);
    expect(host.writes[0]!.handle).toBe(0x55);
  });

  it('composes the native dialog text and forwards flag 0x12010',()=>{
    const host=new RuntimeErrorHost();
    const runtime=state();
    const messageCalls:unknown[][]=[];
    runtime.dialog.messageBox=(...args)=>{
      messageCalls.push(args);
      return 1;
    };
    nativeReportRuntimeError483c40(
      2,runtime,host as NativeRuntimeErrorHost
    );
    expect(messageCalls).toHaveLength(1);
    expect(decode(messageCalls[0]![1])).toBe(
      'Runtime Error!\n\nProgram: C:\\game\\Ekd5.exe\n\n' +
      'R6002\r\n- floating point not loaded\r\n'
    );
    expect(decode(messageCalls[0]![2]))
      .toBe('Microsoft Visual C++ Runtime Library');
    expect(messageCalls[0]![3]).toBe(0x12010);
    expect(host.events).toEqual(['module']);
  });

  it('does not open a dialog for message 0xFC and ignores unknown ids',()=>{
    const host=new RuntimeErrorHost();
    const runtime=state();
    const messageCalls:unknown[][]=[];
    runtime.dialog.messageBox=(...args)=>{
      messageCalls.push(args);
      return 1;
    };
    nativeReportRuntimeError483c40(
      0xfc,runtime,host as NativeRuntimeErrorHost
    );
    nativeReportRuntimeError483c40(
      0x7b,runtime,host as NativeRuntimeErrorHost
    );
    expect(host.events).toEqual([]);
    expect(messageCalls).toEqual([]);
  });
});
