import {describe,expect,it} from 'vitest';
import {
  NATIVE_EEX_OUT_OF_MEMORY,
  NATIVE_EEX_READ_FAILURE,
  NATIVE_SCRIPT_QUEUE_VTABLE,
  nativeCreateScriptQueueHost,
  nativeAdvanceScriptQueue4180c1,
  nativeAdvanceScriptRows4105a8,
  nativeAdvanceScriptRows41084e,
  nativeInstallScriptHeader410273,
  nativeLoadCurrentEex417ed2,
  type NativeScriptQueueHost
} from '../../src/native/functions/scriptQueueAdvance';

function setI32(bytes:Uint8Array,offset:number,value:number):void{
  new DataView(
    bytes.buffer,bytes.byteOffset+offset,4
  ).setInt32(0,value,true);
}

function getI32(bytes:Uint8Array,offset:number):number{
  return new DataView(
    bytes.buffer,bytes.byteOffset+offset,4
  ).getInt32(0,true);
}

function host(
  steps:number[],words:number[]=[],count=0
):NativeScriptQueueHost{
  return{
    currentWord:()=>words.shift()??0,
    nextState:()=>steps.shift()??0,
    entryCount:()=>count,
    noAction:()=>1,
    clearInterpreter:()=>{}
  };
}

describe('native script queue advance',()=>{
  it('returns four when the native +0x28 queue gate is closed',()=>{
    const state={bytes:new Uint8Array(0x40)};
    expect(nativeAdvanceScriptRows41084e(
      state,1,0,host([])
    )).toBe(4);
  });

  it('latches the interpreter word on callback result two',()=>{
    const state={bytes:new Uint8Array(0x40)};
    setI32(state.bytes,0x14,0);
    expect(nativeAdvanceScriptRows4105a8(
      state,0,host([2],[0x1234])
    )).toBe(2);
    expect(state.bytes[0x10]).toBe(0x34);
    expect(state.bytes[0x11]).toBe(0x12);
    expect(getI32(state.bytes,0x14)).toBe(0);
  });

  it('propagates interpreter result eight as return five',()=>{
    const state={bytes:new Uint8Array(0x40)};
    setI32(state.bytes,0x14,0);
    expect(nativeAdvanceScriptRows4105a8(
      state,0,host([8])
    )).toBe(5);
  });

  it('runs the exact reset chain whenever advance returns four',()=>{
    const state={bytes:new Uint8Array(0x40)};
    const calls:string[]=[];
    expect(nativeAdvanceScriptQueue4180c1(
      state,host([], []),
      {
        call:(address,...args)=>{
          calls.push(`${address}:${args.map(String).join(',')}`);
          return 0;
        }
      }
    )).toBe(4);
    expect(calls).toEqual([
      '418e30:4917104',
      '417ed2:',
      'virtual:0:',
      '417966:[object Object]',
      '417980:[object Object]'
    ]);
  });

  it('uses the live 0x492F90 vtable callbacks and native handler dispatch',()=>{
    const state={bytes:new Uint8Array(0x200),base:0x00400000};
    setI32(state.bytes,0x0c,0x00400010);
    state.bytes[0x10]=0x34;
    state.bytes[0x11]=0x12;
    setI32(state.bytes,0x20,0x00400100);
    setI32(state.bytes,0x30,0);
    setI32(state.bytes,0x100,0x10);
    const dispatched:Array<[string,unknown]>=[];
    const nativeHost=nativeCreateScriptQueueHost(state,(target,interpreter)=>{
      dispatched.push([target,interpreter]);
      return 0x1234;
    });
    expect(NATIVE_SCRIPT_QUEUE_VTABLE).toEqual({
      pointer:0x00486610,
      reset:0x0041023c,
      nextState:0x004109ef,
      noAction:0x00418c00,
      currentWord:0x00418c20,
      entryCount:0x0040fc87
    });
    expect(nativeHost.currentWord()).toBe(0);
    expect(nativeHost.noAction()).toBe(0x1234);
    setI32(state.bytes,0x0c,0x00400010);
    state.bytes[0x10]=2;
    state.bytes[0x11]=0;
    expect(nativeHost.nextState()).toBe(0x1234);
    expect(dispatched).toEqual([['0x00411fdc',state]]);
    expect(nativeHost.entryCount()).toBe(4);
    expect(nativeHost.clearInterpreter()).toBeUndefined();
  });

  it('preserves mode 7, mode 4 and mode 3 completion ordering',()=>{
    const state={bytes:new Uint8Array(0x40),base:0x00400000};
    setI32(state.bytes,0x14,-1);
    setI32(state.bytes,0x28,1);
    setI32(state.bytes,0x0c,0x00400000);
    expect(nativeAdvanceScriptRows4105a8(
      state,0,host([7,4,3],[0x1111],1)
    )).toBe(4);
    expect(getI32(state.bytes,4)).toBe(1);
    expect(getI32(state.bytes,8)).toBe(0);
    expect(getI32(state.bytes,0x28)).toBe(0);
  });

  it('preserves the mode 3 row-boundary return and mode 9 completion',()=>{
    const state={bytes:new Uint8Array(0x40),base:0x00400000};
    setI32(state.bytes,0x14,-1);
    setI32(state.bytes,0x28,1);
    setI32(state.bytes,0x0c,0x00400000);
    expect(nativeAdvanceScriptRows4105a8(
      state,0,host([7,4,3],[0],3)
    )).toBe(3);
    expect(getI32(state.bytes,4)).toBe(1);

    const completed={bytes:new Uint8Array(0x40),base:0x00400000};
    setI32(completed.bytes,0x14,-1);
    setI32(completed.bytes,0x28,1);
    setI32(completed.bytes,0x0c,0x00400000);
    expect(nativeAdvanceScriptRows4105a8(
      completed,0,host([9,4,3],[0],3)
    )).toBe(4);
    expect(getI32(completed.bytes,0x28)).toBe(0);
  });

  it('rejects callback result five through the mode-4 tail',()=>{
    const state={bytes:new Uint8Array(0x40)};
    setI32(state.bytes,0x14,-1);
    expect(nativeAdvanceScriptRows4105a8(
      state,0,host([4,5])
    )).toBe(1);
  });

  it('installs the fixed 0x10 EEX body offset and entry pointer',()=>{
    const state={bytes:new Uint8Array(0x40)};
    setI32(state.bytes,4,0);
    setI32(state.bytes,8,0x10);
    const buffer=new Uint8Array(0x20);
    buffer.set([0x45,0x45,0x58,0]);
    expect(nativeInstallScriptHeader410273(state,buffer,{
      free:()=>{},
      ddeConnection:()=>undefined,
      ddeTransaction:()=>0,
      entryDword:(_buffer,offset,index)=>0x400000+offset+index*4
    })).toBe(1);
    expect(getI32(state.bytes,0x30)).toBe(0x10);
    expect(getI32(state.bytes,0x0c)).toBe(0x400020);
    expect(getI32(state.bytes,0x28)).toBe(1);
  });

  it('walks the extension table, sends type-one DDE and closes the file',()=>{
    const state={bytes:new Uint8Array(0x40)};
    const buffer=new Uint8Array(0x20);
    buffer.set([0x45,0x45,0x58,0,1,1, 1,0,2,0, 65,0, 0,0,0,0]);
    const dde:Array<{
      data:string;count:number;connection:unknown;item:unknown;
      format:number;type:number;timeout:number;result:unknown;
    }>=[];
    const events:string[]=[];
    expect(nativeLoadCurrentEex417ed2(
      state,Uint8Array.of(0,0,0,0,0,0,0,0),{
        openFile:name=>{
          events.push(`open:${name}`);
          return{handle:'file',bytes:buffer};
        },
        allocate:size=>({
          handle:'allocation',bytes:new Uint8Array(size)
        }),
        readFile:(_file,destination)=>{
          destination.set(buffer);
          events.push('read');
          return buffer.length;
        },
        closeFile:()=>events.push('close'),
        free:()=>events.push('free'),
        showMessage:()=>events.push('message'),
        ddeConnection:()=> 'connection',
        ddeTransaction:(
          data,count,connection,item,format,type,timeout,result
        )=>{
          dde.push({
            data:new TextDecoder().decode(data),count,connection,item,
            format,type,timeout,result
          });
          return 1;
        },
        entryDword:()=>0x400000
      }
    )).toBe(1);
    expect(events).toEqual(['open:R_00.EEX','read','close']);
    expect(dde).toEqual([{
      data:'A\u0000',count:2,connection:'connection',item:0,
      format:0,type:0x4050,timeout:0xffffffff,result:0
    }]);
    expect(getI32(state.bytes,0x34)).toBe(1);
  });

  it('preserves the native EEX open-failure format and filename argument',()=>{
    const state={bytes:new Uint8Array(0x40)};
    const messages:Array<[Uint8Array,...Uint8Array[]]>=[];
    expect(nativeLoadCurrentEex417ed2(
      state,Uint8Array.of(0,0,0,0,0,0,0,0),{
        openFile:()=>undefined,
        allocate:()=>({handle:'allocation',bytes:new Uint8Array()}),
        readFile:()=>0,
        closeFile:()=>{},
        free:()=>{},
        showMessage:(...values)=>messages.push(values),
        ddeConnection:()=>undefined,
        ddeTransaction:()=>0,
        entryDword:()=>0
      }
    )).toBe(0);
    expect(messages).toHaveLength(1);
    expect(messages[0]![0]).toEqual(NATIVE_EEX_READ_FAILURE);
    expect(new TextDecoder().decode(messages[0]![1])).toBe('R_00.EEX');
  });

  it('preserves allocation failure before the file close',()=>{
    const state={bytes:new Uint8Array(0x40)};
    const events:string[]=[];
    expect(nativeLoadCurrentEex417ed2(
      state,Uint8Array.of(0,0,0,0,0,0,0,0),{
        openFile:()=>({
          handle:'file',bytes:Uint8Array.of(0x45,0x45,0x58,0)
        }),
        allocate:()=>({handle:0,bytes:new Uint8Array()}),
        readFile:()=>0,
        closeFile:()=>events.push('close'),
        free:()=>events.push('free'),
        showMessage:format=>events.push(
          format===NATIVE_EEX_OUT_OF_MEMORY?'out-of-memory':'message'
        ),
        ddeConnection:()=>undefined,
        ddeTransaction:()=>0,
        entryDword:()=>0
      }
    )).toBe(0);
    expect(events).toEqual(['out-of-memory','close']);
  });
});
