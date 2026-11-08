import {describe,expect,it} from 'vitest';
import '../../src/native/registerAll';
import {
  nativeInitializeCommandLine4830c0,
  nativeParseCommandLine483160,
  type NativeCommandLineHost,
  type NativeCommandLineInitializeHost,
  type NativeCommandLineState,
  type NativeCommandLineLocaleState
} from '../../src/native/functions/crtCommandLine';

function cString(text:string):Uint8Array{
  const bytes=new TextEncoder().encode(text);
  return Uint8Array.from([...bytes,0]);
}

function bytes(...values:number[]):Uint8Array{
  return Uint8Array.from(values);
}

function parse(
  input:Uint8Array,
  copy:boolean,
  baseAddress=0x10000
):{
  output:{argumentCount:number;characterCount:number};
  destination?:Uint8Array;
  argv?:Uint32Array;
}{
  const output={argumentCount:0,characterCount:0};
  if(!copy){
    nativeParseCommandLine483160(
      input,undefined,undefined,output,{attributes:new Uint8Array(0x101)},{
        addressOf:(_buffer,offset)=>baseAddress+offset
      }
    );
    return {output};
  }
  const sized={argumentCount:0,characterCount:0};
  nativeParseCommandLine483160(
    input,undefined,undefined,sized,{attributes:new Uint8Array(0x101)},{
      addressOf:(_buffer,offset)=>baseAddress+offset
    }
  );
  const destination=new Uint8Array(sized.characterCount);
  const argv=new Uint32Array(sized.argumentCount);
  nativeParseCommandLine483160(
    input,argv,destination,output,{attributes:new Uint8Array(0x101)},{
      addressOf:(_buffer,offset)=>baseAddress+offset
    }
  );
  return {output,destination,argv};
}

describe('native CRT command-line parser 0x483160',()=>{
  it('preserves the sizing pass and emitted argv pointers',()=>{
    const input=cString('name "two words" plain');
    const counted=parse(input,false);
    const copied=parse(input,true);
    expect(counted.output).toEqual({argumentCount:4,characterCount:21});
    expect(copied.output).toEqual(counted.output);
    expect([...copied.destination!]).toEqual([
      ...cString('name'),...cString('two words'),...cString('plain')
    ]);
    expect([...copied.argv!]).toEqual([0x10000,0x10005,0x1000f,0]);
  });

  it('keeps unmatched quotes and embedded-quote crossing rules',()=>{
    expect([...parse(cString('one "two three'),true).destination!])
      .toEqual([...cString('one'),...cString('two three')]);
    expect([...parse(cString('one a"b c"d'),true).destination!])
      .toEqual([...cString('one'),...cString('ab cd')]);
    expect([...parse(cString('one "a""b"'),true).destination!])
      .toEqual([...cString('one'),...cString('a"b')]);
  });

  it('halves leading backslashes only when a quote follows',()=>{
    const input=bytes(
      0x6f,0x6e,0x65,0x20,0x22,0x61,0x5c,0x22,0x62,0x22,0
    );
    expect([...parse(input,true).destination!]).toEqual([
      ...cString('one'),0x61,0x22,0x62,0
    ]);
  });

  it('copies both DBCS bytes while counting one native character step',()=>{
    const input=bytes(0x22,0x81,0x40,0x22,0x20,0x78,0);
    const locale:NativeCommandLineLocaleState={
      attributes:Uint8Array.from({length:0x101},(_,index)=>
        index===0x82?4:0
      )
    };
    const output={argumentCount:0,characterCount:0};
    const destination=new Uint8Array(5);
    const argv=new Uint32Array(3);
    nativeParseCommandLine483160(
      input,argv,destination,output,locale,{
        addressOf:(_buffer,offset)=>0x20000+offset
      }
    );
    expect([...destination]).toEqual([0x81,0x40,0,0x78,0]);
    expect(output).toEqual({argumentCount:3,characterCount:5});
    expect([...argv]).toEqual([0x20000,0x20003,0]);
  });

  it('rejects an unterminated captured input instead of inventing a terminator',()=>{
    expect(()=>parse(bytes(0x61,0x62),true))
      .toThrow('Native command line is not NUL-terminated at offset 2');
  });
});

class CommandLineHeap {
  readonly smallThreshold=0xffff;
  readonly allocations:Uint8Array[]=[];
  readonly addresses=new Map<ArrayBufferLike,number>();
  readonly calls:string[]=[];
  readonly exits:number[]=[];
  private nextAddress=0x30000;

  allocate(size:number):Uint8Array{
    const allocation=new Uint8Array(size);
    this.allocations.push(allocation);
    this.addresses.set(allocation.buffer,this.nextAddress);
    this.nextAddress+=Math.max(size,0x10);
    return allocation;
  }
  register(buffer:Uint8Array,address:number):void{
    this.addresses.set(buffer.buffer,address);
  }
  addressOf(buffer:Uint8Array,offset:number):number{
    const base=this.addresses.get(buffer.buffer);
    if(base===undefined)throw new Error('unregistered command-line allocation');
    return base+buffer.byteOffset+offset;
  }
  allocateSmall(sizeUnits:number):Uint8Array{
    return this.allocate(sizeUnits*0x10);
  }
  allocateLarge(size:number):Uint8Array{
    return this.allocate(size);
  }
  getModuleFileNameA(destination:Uint8Array,_size:number):number{
    const path=cString('C:\\game\\Ekd5.exe');
    destination.set(path,0);
    return path.length;
  }
  call(address:string,..._args:unknown[]):number{
    this.calls.push(address);
    return 0;
  }
  exit(code:number):never{
    this.exits.push(code);
    throw new Error(`exit ${code}`);
  }
}

describe('native executable command-line setup 0x4830C0',()=>{
  it('runs the native count, combined allocation and fill passes',()=>{
    const host=new CommandLineHeap();
    const modulePath=new Uint8Array(0x104);
    host.register(modulePath,0x50000);
    const state:NativeCommandLineState={
      modulePath,
      commandLine:undefined,
      modulePathPointer:0,
      argumentCount:0,
      heapRetryFlag:0,
      heapRetry:{callback:undefined},
      errorState:{useTable:0}
    };

    nativeInitializeCommandLine4830c0(
      state,{attributes:new Uint8Array(0x101)},host
    );

    expect(state.modulePathPointer).toBe(0x50000);
    expect(state.argumentCount).toBe(1);
    const moduleCommandLine=cString('C:\\game\\Ekd5.exe');
    expect([...state.argumentBytes!.subarray(0,moduleCommandLine.length)])
      .toEqual([...moduleCommandLine]);
    const argumentBase=host.addressOf(state.argumentBytes!,0);
    expect([...state.argumentTable!]).toEqual([
      argumentBase,0
    ]);
    expect(host.calls).toEqual([]);
    expect(host.exits).toEqual([]);
  });

  it('uses a supplied nonempty command line instead of the module path',()=>{
    const host=new CommandLineHeap();
    const modulePath=new Uint8Array(0x104);
    const commandLine=cString('alt.exe one');
    host.register(modulePath,0x51000);
    host.register(commandLine,0x52000);
    const state:NativeCommandLineState={
      modulePath,
      commandLine,
      modulePathPointer:0,
      argumentCount:0,
      heapRetryFlag:0,
      heapRetry:{callback:undefined},
      errorState:{useTable:0}
    };

    nativeInitializeCommandLine4830c0(
      state,{attributes:new Uint8Array(0x101)},
      host as NativeCommandLineInitializeHost
    );

    expect(state.argumentCount).toBe(2);
    const expected=[...cString('alt.exe'),...cString('one')];
    expect([...state.argumentBytes!.subarray(0,expected.length)])
      .toEqual(expected);
  });
});
