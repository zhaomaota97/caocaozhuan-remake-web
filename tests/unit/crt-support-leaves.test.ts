import {describe,expect,it} from 'vitest';
import {
  nativeAbnormalTermination480f9a,nativeAmsgExit481980,
  nativeAbort483e80,nativeAbortContext48286e,nativeAbortForwarder4827de,
  nativeAmsgExit4819b0,nativeCallSettingFrame480c80,
  nativeCallSettingFrame482720,
  nativeCleanupCrt4839b0,nativeCreateCrtHeap483bc0,
  nativeCrtShutdownError483c00,
  nativeConditionalDrawText4806bd,nativeCurrentDirectoryIndex4805a0,
  nativeDispatchException480c40,nativeExceptionContinue480ce0,
  nativeDispatchExceptionFrame480de0,nativeDispatchSeh480d10,
  nativeExpandBitmapBits480788,nativeExit481650,
  nativeGlobalUnwind480ef0,nativeIndirectCleanupJump480b90,
  nativeInitializeBitmapPalette480638,
  nativeInitializeCrtTable482f70,
  nativeInitializeRuntimeEnvironment48044d,
  nativeInvokeRegisteredExitCallback480580,nativeIsExecutable483e60,
  nativeCppExceptionDispatch481d20,nativeFindExceptionRegion480e70,
  nativeCompareStrings481330,nativeFatalCppException482230,
  nativeFindRuntimeTableEntry482f20,nativeIsCppException482430,
  nativeCallExceptionHandler4822e0,nativeExceptionCleanup4823ca,
  nativeIsReadable483e20,nativeIsWritable483e40,
  nativeLocalUnwind480f32,nativeLocalUnwindFrame482cc5,
  nativeLookupCrtTable484de0,
  nativeLocaleType482f90,nativeMapCodePage483730,
  nativeMessageBoxDispatch484ad0,
  nativeNlgNotify480fbd,
  nativeNlgNotify480fc6,nativeRaiseException481030,
  nativeRtlUnwind480be0,nativeRtlUnwind484ed0,
  nativeRelativeThrowInfo4826f0,nativeResetLocaleTables483790,
  nativeSelectCodePage4836e0,
  nativeStringCopy484b60,
  nativeTransferExceptionFrame482250,nativeUnwindTrapFrames482170,
  nativeRunExitCallbacks481600,nativeTerminateHandler482770,
  nativeUnexpectedHandler482800,nativeUnwindCallback482670
  ,nativeSelectGlyphBitmap4806e4
} from '../../src/native/functions/crtSupportLeaves';

describe('native CRT support leaves',()=>{
  it('runs registered exit callback and drive-letter leaf',()=>{
    let calls=0;
    expect(nativeInvokeRegisteredExitCallback480580({
      callback:()=>calls++
    })).toBe(1);
    expect(calls).toBe(1);
    expect(nativeCurrentDirectoryIndex4805a0({
      currentDirectory:()=>Uint8Array.of(0x64,0x3a)
    })).toBe(4);
  });

  it('conditionally forwards 0x4806BD text drawing',()=>{
    const calls:unknown[][]=[];
    const bytes=Uint8Array.of(1);
    const extra=Uint8Array.of(2);
    nativeConditionalDrawText4806bd(0,bytes,1,2,3,extra,{
      call:(address,...args)=>{
        calls.push([address,...args]);
        return 0;
      }
    });
    nativeConditionalDrawText4806bd(1,bytes,1,2,3,extra,{
      call:(address,...args)=>{
        calls.push([address,...args]);
        return 0;
      }
    });
    expect(calls).toEqual([['47e382',bytes,1,2,3,extra]]);
  });

  it('expands 0x480788 packed and flat bitmap modes',()=>{
    const packed=Uint8Array.from({length:0x10},(_,index)=>index);
    nativeExpandBitmapBits480788(1,packed,0);
    expect(packed[0]).toBe(0);
    expect(packed[1]).toBe(3);
    expect(packed[2]).toBe(6);
    expect(packed[3]).toBe(7);
    const flat=Uint8Array.from({length:0x10},()=>1);
    nativeExpandBitmapBits480788(1,flat,1);
    expect(flat.every(value=>value===3)).toBe(true);
    const untouched=Uint8Array.of(1);
    nativeExpandBitmapBits480788(0,untouched,0);
    expect(untouched[0]).toBe(1);
  });

  it('restores the exception list before indirect cleanup',()=>{
    const events:string[]=[];
    nativeIndirectCleanupJump480b90('target',{
      restoreExceptionList:()=>events.push('restore'),
      indirectCall:(target,argument)=>events.push(`${String(target)}:${String(argument)}`)
    });
    expect(events).toEqual(['restore','target:undefined']);
  });

  it('preserves RtlUnwind flags and frame arguments',()=>{
    const calls:unknown[][]=[];
    const record={exceptionFlags:7};
    nativeRtlUnwind480be0('frame',record,{
      rtlUnwind:(...args)=>calls.push(args),
      restoreExceptionList:()=>calls.push(['restore'])
    });
    expect(calls).toEqual([
      ['frame',0x00480c0c,record,0],['restore']
    ]);
    expect(record.exceptionFlags).toBe(5);
    calls.length=0;
    nativeGlobalUnwind480ef0('frame',{
      rtlUnwind:(...args)=>calls.push(args)
    });
    expect(calls).toEqual([['frame',0x00480f08,undefined,0]]);
  });

  it('retains NLG captured register fields',()=>{
    const state={target:0,opAddress:0,frame:0};
    nativeNlgNotify480fbd(state,9,{eax:10,ebp:11});
    expect(state).toEqual({target:9,opAddress:10,frame:11});
    nativeNlgNotify480fc6(state,{eax:12,ebp:13,frameTarget:14});
    expect(state).toEqual({target:14,opAddress:12,frame:13});
  });

  it('raises the captured exception and runs exit callbacks in order',()=>{
    const calls:unknown[][]=[];
    nativeRaiseException481030('a','b',{
      raiseException:(...args)=>calls.push(args)
    },{code:0xe06d7363,flags:1});
    expect(calls).toEqual([[0xe06d7363,1,['a','b']]]);
    calls.length=0;
    nativeRunExitCallbacks481600({callback:()=>calls.push(['callback'])},{
      call:(address,...args)=>{
        calls.push([address,...args]);
        return 0;
      }
    });
    expect(calls).toEqual([
      ['callback'],['481720',0x0048b120,0x0048b12c],
      ['481720',0x0048b000,0x0048b11c]
    ]);
  });

  it('forwards the CRT exit triplet',()=>{
    const calls:number[][]=[];
    expect(()=>nativeExit481650(5,{
      exit:(...args):never=>{
        calls.push(args);
        throw new Error('exit');
      }
    })).toThrow();
    expect(calls).toEqual([[5,1,0]]);
  });

  it('unwinds 0x480F32 frame entries and cleanup callbacks',()=>{
    const frame={bytes:new Uint8Array(0x10)};
    const view=new DataView(frame.bytes.buffer);
    view.setUint32(8,0x5000,true);
    view.setUint32(0x0c,1,true);
    const table=Uint8Array.of(
      0xff,0xff,0xff,0xff,0,0,0,0,0x44,0x33,0x22,0x11
    );
    const calls:string[]=[];
    nativeLocalUnwind480f32(frame,0,{
      memoryAt:()=>table,
      call:(address:string)=>{
        calls.push(address);
        return 0;
      }
    });
    expect(view.getUint32(0x0c,true)).toBe(0xffffffff);
    expect(calls).toEqual(['480fc6','0x11223344']);
    expect(nativeAbnormalTermination480f9a({
      abnormalTermination:()=>1
    })).toBe(1);
  });

  it('captures the 0x480C40 implicit EAX dispatcher value',()=>{
    const calls:unknown[][]=[];
    nativeDispatchException480c40('r','s','d','c','eax',{
      call:(address,...args)=>{
        calls.push([address,...args]);
        return 9;
      }
    });
    expect(calls).toEqual([[
      '481d20','r','s','d','c','eax',undefined,undefined,0
    ]]);
  });

  it('forwards Win32 call-settings-frame transactions',()=>{
    const calls:unknown[][]=[];
    expect(nativeCallSettingFrame480c80(1,2,3,4,5,{
      enterExceptionFrame:(...args)=>{
        calls.push(args);
        return 7;
      }
    })).toBe(7);
    expect(calls).toEqual([[1,2,3,4,5,0x00480ce0]]);
    const state={bytes:new Uint8Array(0x18)};
    const view=new DataView(state.bytes.buffer);
    view.setUint32(8,0x88,true);
    view.setUint32(0x0c,0x99,true);
    view.setUint32(0x10,0xaa,true);
    expect(nativeExceptionContinue480ce0('record',state,'dispatch',{
      call:(address,...args)=>{
        calls.push([address,...args]);
        return 8;
      }
    })).toBe(8);
    expect(calls.at(-1)).toEqual([
      '481d20','record',0x99,'dispatch',0,0x88,0xaa,state,0
    ]);
  });

  it('preserves both 0x481980/4819B0 fatal exit paths',()=>{
    const calls:string[]=[];
    expect(()=>nativeAmsgExit481980(7,{useTable:1},{
      call:(address)=>calls.push(address),
      exit:():never=>{
        calls.push('exit');
        throw new Error('exit');
      }
    })).toThrow();
    expect(calls).toEqual(['483c00','483c40','exit']);
    calls.length=0;
    expect(()=>nativeAmsgExit4819b0('message',{useTable:0},{
      call:address=>calls.push(address),
      exitProcess:():never=>{
        calls.push('exit-process');
        throw new Error('exit');
      }
    })).toThrow();
    expect(calls).toEqual(['483c40','exit-process']);
  });

  it('collects 0x48044D environment state in native order',()=>{
    const state={
      flags:0,environment:new Uint8Array(0x1b),
      firstUnavailable:-1,selectedIndex:-1,
      registeredCallback:{},heapHandle:undefined
    };
    const events:string[]=[];
    let optionCalls=0;
    const host={
      processOption:()=>0,
      optionSupported:()=>1,
      heapCreationOptions:()=>1,
      processOptionValue:(index:number)=>{
        optionCalls++;
        return index===4?0:1;
      },
      swapHeapState:(value:unknown)=>{
        events.push(`heap:${typeof value}`);
        return 'heap';
      },
      call:(address:string)=>{
        events.push(address);
        return address==='4805a0'?2:address==='480612'?1:0;
      }
    };
    expect(nativeInitializeRuntimeEnvironment48044d(state,host)).toBe(0);
    expect(state.flags).toBe(6|0x800|0x400|0x200|0x1000|0x10|0x2000);
    expect(state.firstUnavailable).toBe(4);
    expect(state.selectedIndex).toBe(2);
    expect(state.environment[0]).toBe(1);
    expect(optionCalls).toBe(26);
    expect(state.heapHandle).toBe('heap');
    expect(events).toContain('480638');
    expect(events).toContain('heap:function');
  });

  it('initializes 0x480638 palette fields at exact offsets',()=>{
    const state={bytes:new Uint8Array(0x40)};
    const calls:string[]=[];
    nativeInitializeBitmapPalette480638(state,{
      call:(address)=>{
        calls.push(address);
        return 0;
      }
    });
    const view=new DataView(state.bytes.buffer);
    expect(view.getUint32(0x30,true)).toBe(8);
    expect(view.getUint32(0x18,true)).toBe(0x004bcc08);
    expect([...calls.slice(0,3)]).toEqual(['47cf49','47d1a5','47fa78']);
  });

  it('selects and expands 0x4806E4 bitmap glyphs',()=>{
    const calls:string[]=[];
    const bitmap=Uint8Array.from({length:0x10},()=>1);
    nativeSelectGlyphBitmap4806e4(
      [0],0,0x0041,1,[0],{enabled:1},{
        symbolBitmap:()=>bitmap,
        setDrawPosition:()=>{},
        call:(address:string)=>{
          calls.push(address);
          return 0;
        },
        memoryAt:()=>bitmap
      } as never
    );
    expect(calls).toEqual(['47d239','47e382']);
  });

  it('forwards small abort, table and local-unwind leaves',()=>{
    const calls:string[]=[];
    expect(()=>nativeAbortForwarder4827de({
      abort:():never=>{
        calls.push('abort');
        throw new Error('abort');
      }
    })).toThrow();
    nativeAbortContext48286e({
      call:address=>{
        calls.push(address);
        return 0;
      }
    });
    expect(nativeInitializeCrtTable482f70(7,{
      call:(address,...args)=>{
        calls.push(`${address}:${args.join(',')}`);
        return 3;
      }
    })).toBe(3);
    nativeCleanupCrt4839b0({
      call:(address,...args)=>{
        calls.push(`${address}:${args.join(',')}`);
        return 0;
      }
    });
    const frame={bytes:new Uint8Array(0x20)};
    const view=new DataView(frame.bytes.buffer);
    view.setUint32(0x18,0,true);
    view.setUint32(0x1c,5,true);
    nativeLocalUnwindFrame482cc5(frame,{
      localUnwind:(_frame,index)=>calls.push(`unwind:${index}`)
    });
    expect(calls).toEqual([
      'abort','482770','482f90:7,0,4','4834d0:-3','unwind:5'
    ]);
  });

  it('creates the private CRT heap and preserves failure cleanup',()=>{
    const events:string[]=[];
    const state:{heap?:unknown}={heap:'old'};
    expect(nativeCreateCrtHeap483bc0(state,{
      createHeap:()=> 'heap',
      initializeHeapTable:()=>true,
      destroyHeap:()=>{}
    })).toBe(1);
    expect(state.heap).toBe('heap');
    expect(nativeCreateCrtHeap483bc0(state,{
      createHeap:()=>undefined,
      initializeHeapTable:()=>true,
      destroyHeap:()=>{}
    })).toBe(0);
    expect(nativeCreateCrtHeap483bc0(state,{
      createHeap:()=> 'heap2',
      initializeHeapTable:()=>false,
      destroyHeap:heap=>events.push(`destroy:${String(heap)}`)
    })).toBe(0);
    expect(events).toEqual(['destroy:heap2']);
  });

  it('handles 0x483C00 shutdown callbacks and pointer checks',()=>{
    const calls:string[]=[];
    nativeCrtShutdownError483c00({
      mode:0,tableMode:1,callback:()=>calls.push('callback')
    },{call:(address,...args)=>calls.push(`${address}:${args.join(',')}`)});
    expect(calls).toEqual(['483c40:252','callback','483c40:255']);
    expect(nativeIsReadable483e20('p',1,{
      isBadReadPointer:()=>false
    })).toBe(true);
    expect(nativeIsWritable483e40('p',1,{
      isBadWritePointer:()=>true
    })).toBe(false);
    expect(nativeIsExecutable483e60('p',{
      isBadCodePointer:()=>false
    })).toBe(true);
  });

  it('runs abort, RtlUnwind and CRT table lookup leaves',()=>{
    const calls:string[]=[];
    expect(()=>nativeAbort483e80({
      call:(address,...args)=>calls.push(`${address}:${args.join(',')}`),
      exit:():never=>{
        calls.push('exit');
        throw new Error('exit');
      }
    })).toThrow();
    expect(calls).toEqual(['483c40:10','484c60:22','exit']);
    calls.length=0;
    nativeRtlUnwind484ed0(1,2,3,4,{
      rtlUnwindExternal:(...args)=>calls.push(args.join(','))
    });
    expect(calls).toEqual(['1,2,3,4']);
    const entry={id:7,value:'v'};
    expect(nativeLookupCrtTable484de0(7,{
      entries:[{id:1,value:'x'},entry]
    })).toBe(entry);
  });

  it('implements 0x484B60 bounded NUL-filled string copy',()=>{
    const destination=new Uint8Array(6);
    destination.fill(0xff);
    nativeStringCopy484b60(
      destination,Uint8Array.of(0x41,0x42,0),6
    );
    expect([...destination]).toEqual([0x41,0x42,0,0,0,0]);
  });

  it('lazily loads and dispatches 0x484AD0 MessageBoxA',()=>{
    const events:string[]=[];
    const state:{module?:unknown;messageBox?:unknown;
      activeWindow?:()=>unknown;lastActivePopup?:(value:unknown)=>unknown}={};
    const host={
      loadLibrary:(name:string)=>{
        events.push(`load:${name}`);
        return 'user32';
      },
      getProcAddress:(_module:unknown,name:string)=>{
        events.push(`proc:${name}`);
        if(name==='MessageBoxA')return(..._args:unknown[])=>{
          events.push('message-box');
          return 6;
        };
        if(name==='GetActiveWindow')return()=>{
          events.push('active');
          return 'main';
        };
        return(value:unknown)=>{
          events.push(`popup:${String(value)}`);
          return 'popup';
        };
      }
    };
    expect(nativeMessageBoxDispatch484ad0(
      'owner','text','title',state as never,host
    )).toBe(6);
    expect(events).toEqual([
      'load:user32.dll','proc:MessageBoxA','proc:GetActiveWindow',
      'proc:GetLastActivePopup','active','popup:main','message-box'
    ]);
    events.length=0;
    nativeMessageBoxDispatch484ad0(
      'owner','text','title',state as never,host
    );
    expect(events).toEqual(['active','popup:main','message-box']);
  });

  it('dispatches unwind callbacks and relative throw info',()=>{
    const events:string[]=[];
    nativeUnwindCallback482670({
      callback:()=>events.push('callback'),argument:'arg'
    },{
      indirectJump:(callback,argument)=>{
        callback();
        events.push(`jump:${String(argument)}`)
      }
    });
    expect(events).toEqual(['callback','jump:arg']);
    expect(nativeRelativeThrowInfo4826f0(0x100,[0x20,4,8],{
      readI32:pointer=>{
        events.push(`read:${pointer}`);
        return 0x10;
      }
    })).toBe(0x13c);
    expect(events).toContain('read:260');
  });

  it('forwards 0x482720 and terminates through callbacks',()=>{
    expect(nativeCallSettingFrame482720('a','b',0x100,{
      callSettingFrame:(...args)=>args
    })).toEqual(['a','b',0x100]);
    const events:string[]=[];
    expect(()=>nativeTerminateHandler482770({
      callback:()=>events.push('callback')
    },{
      abort:():never=>{
        events.push('abort');
        throw new Error('abort');
      }
    })).toThrow();
    expect(events).toEqual(['callback','abort']);
    events.length=0;
    expect(()=>nativeUnexpectedHandler482800({
      callback:()=>events.push('callback')
    },{
      call:address=>events.push(address),
      abort:():never=>{
        events.push('abort');
        throw new Error('abort');
      }
    })).toThrow();
    expect(events).toEqual(['callback','48286e','abort']);
  });

  it('queries locale types and code-page mappings',()=>{
    const attributes=new Uint8Array(0x101);
    const c1=new Uint16Array(0x100);
    attributes[3]=4;
    c1[2]=8;
    const state={attributes,c1};
    expect(nativeLocaleType482f90(2,0xffff,4,state)).toBe(1);
    expect(nativeLocaleType482f90(2,8,1,state)).toBe(1);
    expect(nativeLocaleType482f90(2,4,1,state)).toBe(0);
    expect(nativeMapCodePage483730(0x3a4)).toBe(0x411);
    expect(nativeMapCodePage483730(0x3a8)).toBe(0x804);
    expect(nativeMapCodePage483730(0x3b5)).toBe(0x412);
    expect(nativeMapCodePage483730(0x3b6)).toBe(0x404);
    expect(nativeMapCodePage483730(1)).toBe(0);
    const cpState={explicit:0,current:936};
    expect(nativeSelectCodePage4836e0(-2,cpState,{
      oemCodePage:()=>437,ansiCodePage:()=>1252
    })).toBe(437);
    expect(nativeSelectCodePage4836e0(-3,cpState,{
      oemCodePage:()=>437,ansiCodePage:()=>1252
    })).toBe(1252);
    expect(nativeSelectCodePage4836e0(-4,cpState,{
      oemCodePage:()=>0,ansiCodePage:()=>0
    })).toBe(936);
  });

  it('resets the complete 0x483790 locale state',()=>{
    const state={
      bytes:new Uint8Array(0x101).fill(0xff),
      fields:{cff0:1,d884:2,cff4:3,cff8:4,cffc:5,d000:6}
    };
    nativeResetLocaleTables483790(state);
    expect(state.bytes.every(value=>value===0)).toBe(true);
    expect(Object.values(state.fields).every(value=>value===0)).toBe(true);
  });

  it('bridges 0x480D10 and 0x480DE0 exception frames',()=>{
    const record={code:0xe06d7363,flags:0,numberParameters:3,information:[]};
    const events:string[]=[];
    expect(nativeDispatchSeh480d10(
      record,2,3,4,5,6,7,{
        dispatchException:(code)=> {
          events.push(`dispatch:${code}`);
          return 1;
        },
        restoreExceptionList:()=>events.push('restore')
      }
    )).toBe(0);
    expect(events).toEqual([
      `dispatch:${0xe06d7363}`,'restore'
    ]);
    const frame={
      tableRecord:{},registration:1,dispatcher:{},extra:{},
      callback:()=>9,abnormal:0
    };
    expect(nativeDispatchExceptionFrame480de0(record,frame,'dispatcher',{
      call:(address)=> {
        events.push(address);
        return 0;
      },
      rtlUnwind:()=>events.push('unwind')
    })).toBe(9);
    expect(events).toContain('481d20');
    expect(events).toContain('unwind');
    record.flags=2;
    expect(nativeDispatchExceptionFrame480de0(record,frame,'dispatcher',{
      call:()=>0,rtlUnwind:()=>{}
    })).toBe(1);
    expect(frame.abnormal).toBe(1);
  });

  it('searches 0x480E70 exception regions in reverse order',()=>{
    const output={start:-1,end:-1};
    const entries=[
      {tryStart:0,tryEnd:10},
      {tryStart:10,tryEnd:20},
      {tryStart:20,tryEnd:30}
    ];
    expect(nativeFindExceptionRegion480e70(
      {entries},0,15,output
    )).toEqual(entries[2]);
    expect(output).toEqual({start:2,end:3});
  });

  it('dispatches 0x481D20 signature, callback and unwind branches',()=>{
    const events:string[]=[];
    const record={
      code:0xe06d7363,flags:0,numberParameters:3,
      information:[0x19930521,0,0x100]
    };
    const table={signature:0x19930520,field1:1,field3:1};
    expect(nativeCppExceptionDispatch481d20(
      record,1,2,3,table,4,5,0,{
        call:address=>{
          events.push(address);
          return 0;
        },
        readFunction:pointer=>{
          events.push(`read:${pointer}`);
          return()=>77;
        }
      }
    )).toBe(77);
    expect(events).toEqual(['read:264']);
    expect(nativeCppExceptionDispatch481d20(
      {...record,flags:2},1,2,3,table,undefined,5,0,{
        call:address=>{
          events.push(address);
          return 0;
        },
        readFunction:()=>undefined
      }
    )).toBe(1);
    expect(events.at(-1)).toBe('482170');
  });

  it('ports string comparison and C++ exception predicates',()=>{
    expect(nativeCompareStrings481330(
      Uint8Array.of(0x41,0),Uint8Array.of(0x41,0)
    )).toBe(0);
    expect(nativeCompareStrings481330(
      Uint8Array.of(0x41),Uint8Array.of(0x42)
    )).toBe(-1);
    expect(nativeCompareStrings481330(
      Uint8Array.of(0x43),Uint8Array.of(0x42)
    )).toBe(1);
    const record={
      code:0xe06d7363,flags:0,numberParameters:3,
      information:[0x19930520,0,0]
    };
    expect(nativeIsCppException482430(record)).toBe(1);
    record.information=[0x19930520,0,1];
    expect(nativeIsCppException482430(record)).toBe(0);
    const calls:string[]=[];
    nativeFatalCppException482230(record,{
      call:address=>calls.push(address)
    });
    expect(calls).toEqual(['482770']);
  });

  it('looks up 0x482F20 runtime table exception codes and misses',()=>{
    const first={exceptionCode:1,id:2,value:3};
    const second={exceptionCode:4,id:5,value:6};
    expect(nativeFindRuntimeTableEntry482f20(4,{
      entries:[first,second]
    })).toBe(second);
    expect(nativeFindRuntimeTableEntry482f20(9,{
      entries:[first,second]
    })).toBeUndefined();
  });

  it('walks 0x482170 trap frames and invokes cleanup callbacks',()=>{
    const state={frameIndex:0};
    const events:string[]=[];
    const table={
      count:3,
      entries:[
        {nextIndex:1,callback:()=>events.push('callback-0')},
        {nextIndex:2},
        {nextIndex:-1}
      ]
    };
    nativeUnwindTrapFrames482170(state,'ignored',table,2,{
      callSettingFrame:(callback,_state,flags)=>{
        events.push(`flags:${flags}`);
        callback();
      }
    });
    expect(events).toEqual(['flags:259','callback-0']);
    expect(state.frameIndex).toBe(2);
  });

  it('transfers 0x482250 exceptions and restores handler state',()=>{
    const events:string[]=[];
    const record={code:0xe06d7363,flags:0,numberParameters:3,information:[]};
    const state={frameIndex:0};
    const table={count:1,entries:[{nextIndex:-1}]};
    nativeTransferExceptionFrame482250(
      record,state,{}, {},table,{offset:0},'target',
      {start:0,end:0},undefined,undefined, {
        call:(address,...args)=>{
          events.push(`${address}:${args.length}`);
          return address==='4822e0'?0x1234:0;
        },
        indirectJump:target=>events.push(`jump:${String(target)}`)
      }
    );
    expect(events).toEqual([
      '482460:4','480be0:2','482170:4','4822e0:7','jump:4660'
    ]);
    expect(state.frameIndex).toBe(1);
    events.length=0;
    expect(nativeCallExceptionHandler4822e0(
      record,2,3,4,5,6,7,{
        call:(address)=>{
          events.push(address);
          return 8;
        },
        setCurrentException:()=>events.push('set')
      }
    )).toBe(8);
    expect(events).toEqual(['set','480c80','4823ca']);
  });

  it('runs captured 0x4823CA cleanup only for matching exception state',()=>{
    const events:string[]=[];
    nativeExceptionCleanup4823ca({
      exceptionCode:0xe06d7363,numberParameters:3,
      information0:0x19930520,ebx:1
    },{
      abnormalTermination:()=>{
        events.push('abnormal');
        return 1;
      },
      call:address=>{
        events.push(address);
        return 0;
      }
    });
    expect(events).toEqual(['abnormal','482670']);
  });
});
