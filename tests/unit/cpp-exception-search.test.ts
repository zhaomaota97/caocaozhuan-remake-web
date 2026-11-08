import {describe,expect,it} from 'vitest';
import '../../src/native/registerAll';
import {
  nativeDispatchCppException481df0,
  nativeSearchCppCatch4820a0,
  type NativeCppCatchRegionState,
  type NativeCppDispatcherHost,
  type NativeCppDispatcherState,
  type NativeCppHandlerSearchHost
} from '../../src/native/functions/cppExceptionSearch';

class HandlerSearchHost implements NativeCppHandlerSearchHost {
  readonly events:string[]=[];
  readonly calls:unknown[][]=[];
  dispatchException(code:number,_context:unknown):number{
    this.events.push(`dispatch:${code}`);
    return 0;
  }
  restoreExceptionList():void{
    this.events.push('restore');
  }
  call(address:string,...args:unknown[]):number{
    this.events.push(address);
    this.calls.push([address,...args]);
    return 0;
  }
}

function regionTable(namePresent:boolean):NativeCppCatchRegionState{
  return {
    entries:[
      {
        tryStart:0,tryEnd:10,
        data:{
          catchCount:1,
          descriptors:[{typeDescriptor:{namePresent:true}}]
        }
      },
      {
        tryStart:15,tryEnd:25,
        data:{
          catchCount:2,
          descriptors:[
            {},
            {typeDescriptor:{namePresent}}
          ]
        }
      }
    ]
  };
}

const record={
  code:0xe06d7363,flags:0,numberParameters:3,
  information:[0x19930520,0,0]
};

describe('native C++ catch search 0x4820A0',()=>{
  it('runs the optional SEH handler before searching catch regions',()=>{
    const host=new HandlerSearchHost();
    const table=regionTable(false);
    nativeSearchCppCatch4820a0(
      record,'registration','context','dispatcher',table,15,0,'extra',
      {customSehHandler:true},host
    );
    expect(host.events).toEqual([
      `dispatch:${0xe06d7363}`,'restore','482250'
    ]);
    expect(host.calls[0]).toHaveLength(11);
    expect(host.calls[0]![1]).toBe(record);
    expect(host.calls[0]![6]).toEqual({
      typeDescriptor:{namePresent:false}
    });
  });

  it('skips the final catch when its type descriptor has a name',()=>{
    const host=new HandlerSearchHost();
    nativeSearchCppCatch4820a0(
      record,'registration','context','dispatcher',
      regionTable(true),15,0,'extra',
      {customSehHandler:false},host
    );
    expect(host.events).toEqual([]);
  });

  it('does not transfer a region that excludes the current level',()=>{
    const host=new HandlerSearchHost();
    nativeSearchCppCatch4820a0(
      record,'registration','context','dispatcher',
      regionTable(false),35,0,'extra',
      {customSehHandler:false},host
    );
    expect(host.events).toEqual([]);
  });
});

class DispatcherHost extends HandlerSearchHost
  implements NativeCppDispatcherHost {
  readonly jumps:unknown[][]=[];
  unreadable=false;

  isBadReadPointer(_pointer:number,_size:number):boolean{
    return this.unreadable;
  }
  readThrownInfo(_pointer:number){
    return {
      objectFlags:0,
      types:[{
        pointer:0x700,
        flags:0,
        typePointer:0x800,
        name:Uint8Array.of(0x54,0x79,0x70,0x65,0)
      }]
    };
  }
  indirectJump(target:()=>void,argument:unknown):void{
    this.jumps.push([target,argument]);
    this.events.push('jump');
    target();
  }
  abort():never{
    this.events.push('abort');
    throw new Error('abort');
  }
}

function dispatcherState():NativeCppDispatcherState{
  const table=regionTable(true);
  table.entries[1]!.data={
    catchCount:1,
    descriptors:[{
      flags:0,
      typeDescriptor:{
        pointer:0x800,
        namePresent:true,
        name:Uint8Array.of(0x54,0x79,0x70,0x65,0)
      }
    }]
  };
  return {
    ...table,
    maxState:20,
    currentException:{
      record:{
        code:0xe06d7363,flags:0,numberParameters:3,
        information:[0x19930520,0,0x500]
      },
      frame:'current-frame',
      readable:true
    },
    unwindCallback:()=>{},
    terminateCallback:()=>{},
    customSehHandler:false
  };
}

describe('native C++ exception dispatcher 0x481DF0',()=>{
  it('replaces a rethrow record and transfers the first matching catch',()=>{
    const host=new DispatcherHost();
    const dispatcher=dispatcherState();
    const rethrow={
      code:0xe06d7363,flags:0,numberParameters:3,
      information:[0x19930520,0,0]
    };
    nativeDispatchCppException481df0(
      rethrow,{stateLevel:15},'third','fourth',dispatcher,0,0,'extra',
      dispatcher,host
    );
    expect(host.events).toEqual(['482250']);
    expect(host.calls[0]![1]).toBe(dispatcher.currentException!.record);
    expect(host.calls[0]![3]).toBe('current-frame');
    expect(host.calls[0]![7]).toBe(0x700);
  });

  it('unwinds after catch transfer when the captured flag is set',()=>{
    const host=new DispatcherHost();
    const dispatcher=dispatcherState();
    const unwinds:string[]=[];
    dispatcher.unwindCallback=()=>unwinds.push('callback');
    nativeDispatchCppException481df0(
      {
        code:0xe06d7363,flags:0,numberParameters:3,
        information:[0x19930520,0,0]
      },
      {stateLevel:15},'third','fourth',dispatcher,1,0,'extra',
      dispatcher,host
    );
    expect(host.events).toEqual(['482250','jump']);
    expect(unwinds).toEqual(['callback']);
    expect(host.jumps).toHaveLength(1);
  });

  it('returns without action when a rethrow has no current exception',()=>{
    const host=new DispatcherHost();
    const dispatcher=dispatcherState();
    dispatcher.currentException=undefined;
    nativeDispatchCppException481df0(
      {
        code:0xe06d7363,flags:0,numberParameters:3,
        information:[0x19930520,0,0]
      },
      {stateLevel:15},'third','fourth',dispatcher,0,0,'extra',
      dispatcher,host
    );
    expect(host.events).toEqual([]);
  });

  it('runs the unexpected path before a rethrow and terminates non-C++ exceptions',()=>{
    const host=new DispatcherHost();
    const dispatcher=dispatcherState();
    expect(()=>nativeDispatchCppException481df0(
      {
        code:0xe06d7363,flags:0,numberParameters:3,
        information:[0x19930520,0,0]
      },
      {stateLevel:20},'third','fourth',dispatcher,0,0,'extra',
      dispatcher,host
    )).toThrow('abort');

    host.events.length=0;
    dispatcher.terminateCallback=()=>host.events.push('terminate');
    expect(()=>nativeDispatchCppException481df0(
      {code:0x80000003,flags:0,numberParameters:0,information:[]},
      {stateLevel:15},'third','fourth',dispatcher,1,0,'extra',
      dispatcher,host
    )).toThrow('abort');
    expect(host.events).toEqual(['terminate','abort']);
  });
});
