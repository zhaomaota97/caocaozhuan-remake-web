import {expect,it} from 'vitest';
import {
  nativeCrtStrcmpi,
  nativeCrtExit480538,nativeCrtSprintf,nativeCrtStrcat,nativeCrtStrlen,
  nativeCrtExitWrapper481630,nativeCrtProcessExit481670,
  nativeRunStackCleanupCallbacks481590,
  nativeRunStackCleanupFrame4814b8,nativeRunStackCleanupFrame481559,
  nativeProbeStack481160,
  nativeToggleCase482ce0,
  nativeRunCallbackRange481720,
  nativeCrtMemMove4819e0,nativeFormatRouteLevel4758d0,
  nativeFormatSignedInteger47fbc3,nativeFormatUnsignedBase47fbf4,
  nativeBuildCurrentDirectoryPath418ed4,nativeBuildRelativePath418f06,
  nativeFormatPrintfInteger47fee2,nativeFormatPrintfOutput480138,
  nativeFormatPrintfString480061,
  nativeJoinDirectoryPath418e90,nativeMemCopy,nativeMemSet,
  nativeOpenFilePath418f5c
} from '../../src/native/functions/crtMemory';
import type {NativeCrtExitHost} from '../../src/native/functions/crtMemory';
import type {
  NativeCrtCallbackHost,NativeCrtProcessExitHost,
  NativeCrtProcessExitState
} from '../../src/native/functions/crtMemory';

it('preserves CRT memset/memcpy byte ranges and overlap behavior',()=>{
  const bytes=Uint8Array.of(1,2,3,4);
  expect(nativeMemSet(bytes,0x1ff,2)).toBe(bytes);
  expect([...bytes]).toEqual([0xff,0xff,3,4]);
  const overlap=Uint8Array.of(1,2,3,4,5);
  nativeMemCopy(overlap.subarray(1),overlap,4);
  expect([...overlap]).toEqual([1,1,2,3,4]);
  expect(()=>nativeMemSet(new Uint8Array(2),0,3)).toThrow(
    'Native memset destination is truncated'
  );
  const forward=Uint8Array.of(1,2,3,4,5);
  expect(nativeCrtMemMove4819e0(forward.subarray(1),forward,4))
    .toEqual(forward.subarray(1));
  expect([...forward]).toEqual([1,1,2,3,4]);
  const backward=Uint8Array.of(1,2,3,4,5);
  nativeCrtMemMove4819e0(backward,backward.subarray(1),4);
  expect([...backward]).toEqual([2,3,4,5,5]);
});

it('preserves both 0x481750 strcmpi locale branches',()=>{
  const cLocale={localeActive:false,toUpper:(value:number)=>value};
  expect(nativeCrtStrcmpi(
    Uint8Array.from([0x41,0x62,0x43,0]),Uint8Array.from([0x61,0x42,0x63,0]),
    cLocale
  )).toBe(0);
  expect(nativeCrtStrcmpi(
    Uint8Array.from([0x61,0]),Uint8Array.from([0x42,0]),cLocale
  )).toBe(-1);
  expect(nativeCrtStrcmpi(
    Uint8Array.from([0x42,0]),Uint8Array.from([0x61,0]),cLocale
  )).toBe(1);

  const locale={localeActive:true,toUpper:(value:number)=>
    value===0xe9?0x45:value>=0x61&&value<=0x7a?value-0x20:value
  };
  expect(nativeCrtStrcmpi(
    Uint8Array.from([0xe9,0]),Uint8Array.from([0x65,0]),locale
  )).toBe(0);
  expect(nativeCrtStrcmpi(
    Uint8Array.from([0xe9,0]),Uint8Array.from([0x66,0]),locale
  )).toBe(-1);
});

it('preserves CRT sprintf, strcat and strlen terminator behavior',()=>{
  const output=new Uint8Array(16);
  nativeCrtSprintf(
    output,Uint8Array.from([0x25,0x33,0x64,0x2f,0x25,0x33,0x64]),[4,9]
  );
  expect([...output.slice(0,7)]).toEqual([0x20,0x20,0x34,0x2f,0x20,0x20,0x39]);
  expect(output[7]).toBe(0);
  const appended=new Uint8Array(8);
  appended.set([65,66,0]);
  nativeCrtStrcat(appended,Uint8Array.of(67,68,0));
  expect([...appended]).toEqual([65,66,67,68,0,0,0,0]);
  expect(nativeCrtStrlen(appended)).toBe(4);
});

it('preserves 0x480138 printf flags, widths and conversions',()=>{
  expect(nativeFormatPrintfInteger47fee2(
    ()=>{},42,0,5,3,10,0
  )).toBe(5);
  let integer='';
  nativeFormatPrintfInteger47fee2(value=>{integer+=String.fromCharCode(value);},
    42,4,5,3,10,0);
  expect(integer).toBe('00042');
  integer='';
  nativeFormatPrintfInteger47fee2(value=>{integer+=String.fromCharCode(value);},
    0x2f,4,4,0,16,0);
  expect(integer).toBe('002f');
  let string='';
  nativeFormatPrintfString480061(
    value=>{string+=String.fromCharCode(value);},
    Uint8Array.of(65,66,67,68,0),0,6,3
  );
  expect(string).toBe('   ABC');

  let output='';
  const wrote=nativeFormatPrintfOutput480138(
    Uint8Array.from(Buffer.from('%+05d|%-6.3s|%*s|%%')),
    [-12,Uint8Array.from(Buffer.from('ABCDE')),6,
      Uint8Array.from(Buffer.from('AB'))],value=>{
      output+=String.fromCharCode(value);
    }
  );
  expect(output).toBe('-0012|ABC   |    AB|%');
  // 0x47FE3C returns the signed precision width plus consumed digits, so the
  // native engine count can differ from emitted bytes for precision zero.
  expect(wrote).toBe(19);
});

it('preserves the 0x418E90/0x418F06/0x418ED4 path concatenation order',()=>{
  const state={bytes:new Uint8Array(32)};
  nativeJoinDirectoryPath418e90(
    state,Uint8Array.of(0x43,0x3a,0),Uint8Array.of(0x61,0)
  );
  expect([...state.bytes.slice(0,5)]).toEqual([0x43,0x3a,0x5c,0x61,0]);
  state.bytes.fill(0);
  nativeBuildRelativePath418f06(state,Uint8Array.of(0x62,0));
  expect([...state.bytes.slice(0,4)]).toEqual([0x2e,0x5c,0x62,0]);
  state.bytes.fill(0);
  nativeBuildCurrentDirectoryPath418ed4(
    state,Uint8Array.of(0x63,0),{
      currentDirectory:()=>Uint8Array.of(0x44,0x3a,0)
    }
  );
  expect([...state.bytes.slice(0,5)]).toEqual([0x44,0x3a,0x5c,0x63,0]);
});

it('preserves both 0x418F5C file-open retry stages',()=>{
  const absolute:string[]=[];
  const relative:string[]=[];
  let attempt=0;
  const write={handle:0};
  expect(nativeOpenFilePath418f5c(
    write,Uint8Array.of(0x61,0),1,{
      currentDirectory:()=>Uint8Array.of(0x43,0x3a,0),
      openFile:(path,access)=>{
        absolute.push(`${new TextDecoder().decode(path)}:${access}`);
        attempt++;
        return undefined;
      }
    }
  )).toBe(0);
  expect(absolute).toHaveLength(7);
  expect(relative).toHaveLength(0);

  attempt=0;
  const read={handle:0};
  expect(nativeOpenFilePath418f5c(
    read,Uint8Array.of(0x61,0),0,{
      currentDirectory:()=>Uint8Array.of(0x43,0x3a,0),
      openFile:(path,access)=>{
        attempt++;
        (path[0]===0x2e?relative:absolute).push(
          `${new TextDecoder().decode(path)}:${access}`
        );
        return attempt===14?{id:'opened'}:undefined;
      }
    }
  )).toBe(1);
  expect(absolute).toHaveLength(14);
  expect(relative).toHaveLength(7);
  expect(read.handle).toEqual({id:'opened'});
});

it('preserves the recursive 0x47FBC3/0x47FBF4 integer formatter',()=>{
  const decimal=new Uint8Array(16);
  expect(nativeFormatUnsignedBase47fbf4(250,decimal,10)).toBe(3);
  expect(new TextDecoder('ascii').decode(decimal.slice(0,4))).toBe('250\0');
  const hexadecimal=new Uint8Array(16);
  nativeFormatUnsignedBase47fbf4(0x1f,hexadecimal,16);
  expect(new TextDecoder('ascii').decode(hexadecimal.slice(0,3)))
    .toBe('1f\0');
  const negative=new Uint8Array(16);
  expect(nativeFormatSignedInteger47fbc3(-123,negative,10))
    .toBe(negative);
  expect(new TextDecoder('ascii').decode(negative.slice(0,5)))
    .toBe('-123\0');
  const level=new Uint8Array(10);
  nativeFormatRouteLevel4758d0(-7,level,10);
  expect(new TextDecoder('ascii').decode(level.slice(0,4))).toBe('-7\0\0');
  expect(()=>nativeFormatSignedInteger47fbc3(1,new Uint8Array(4),1))
    .toThrow('Native integer base must be at least two');
});

it('orders the 0x480538 heap, graphics, cleanup and exit gates',()=>{
  const events:string[]=[];
  const drawing={
    currentSurface:0,deferred:false,
    surfaceWidth:[100],surfaceHeight:[50],
    dirty:{x:[0],y:[0],width:[0],height:[0]},
    drawModes:[7],drawMasks:[0],drawValues:[0],
    drawParametersA:[0],drawParametersB:[0]
  };
  const state={
    heapState:0x1234,
    processFlagByte1:4|8,
    graphics:{
      count:1,current:0,handles:[1],width:[100],height:[50],
      flip:[0],bases:[0],baseAddress:0x2000
    },
    drawing,
    cleanup:{surfaces:[1],palette:{} as unknown},
    process:{shutdownFlag:9,exiting:0,exitCode:99,mainWindow:'window'}
  };
  const host:NativeCrtExitHost={
    swapHeapState:(value:unknown)=>{
      events.push(`swap:${String(value)}`);
      return 0;
    },
    allocate:()=>0,
    initializeSurface:(
      width:number,height:number,address:number,mode:number
    )=>events.push(`initialize:${width}:${height}:${address}:${mode}`),
    flush:(
      surface:number,x:number,y:number,width:number,height:number
    )=>events.push(`flush:${surface}:${x}:${y}:${width}:${height}`),
    releaseSurface:index=>events.push(`release:${index}`),
    clearSurface:index=>events.push(`clear:${index}`),
    restoreMapMode:()=>events.push('map-mode'),
    restoreObject:(kind)=>events.push(`restore:${kind}`),
    deleteObject:(kind)=>events.push(`delete:${kind}`),
    deleteDeviceContext:()=>events.push('delete:dc'),
    destroyWindow:window=>events.push(`destroy:${String(window)}`),
    exitProcess:code=>events.push(`exit:${code}`)
  };
  nativeCrtExit480538(state,0,1,host);
  expect(events).toEqual([
    'swap:4660',
    'initialize:100:66:8192:0','flush:0:0:0:100:50',
    'release:0','clear:0','map-mode','restore:a','restore:b',
    'delete:surface','delete:dc','delete:backing','delete:palette',
    'destroy:window','exit:0'
  ]);
  expect(state.process).toMatchObject({
    shutdownFlag:0,exiting:1,exitCode:0
  });

  events.length=0;
  const quiet={
    ...state,
    processFlagByte1:0,
    cleanup:{surfaces:[1],palette:{} as unknown},
    process:{shutdownFlag:9,exiting:0,exitCode:99,mainWindow:'window'}
  };
  nativeCrtExit480538(quiet,7,1,host);
  expect(events).toEqual(['swap:4660','destroy:window','exit:7']);
});

it('runs 0x481720 callback ranges and the 0x481630/0x481670 exit order',()=>{
  const callbacks=new Map<number,unknown>([
    [100,'at-exit-a'],[104,0],[108,'at-exit-b'],
    [200,'init-a'],[204,'init-b'],[300,'term-a']
  ]);
  const events:string[]=[];
  const callbackHost:NativeCrtCallbackHost={
    dereference:address=>callbacks.get(address)??0,
    invoke:callback=>events.push(String(callback))
  };
  nativeRunCallbackRange481720(200,208,callbackHost);
  expect(events).toEqual(['init-a','init-b']);

  const state:NativeCrtProcessExitState={
    immediateExit:0,terminationFlag:0,exitMode:0,
    atExitStart:100,atExitEnd:112,
    initStart:200,initEnd:208,
    terminationStart:300,terminationEnd:304
  };
  const host:NativeCrtProcessExitHost={
    ...callbackHost,
    currentProcess:()=> 'process',
    terminateProcess:(process,code)=>
      events.push(`terminate:${String(process)}:${code}`),
    exitProcess:code=>events.push(`exit:${code}`)
  };
  events.length=0;
  nativeCrtProcessExit481670(7,0,1,state,host);
  expect(events).toEqual([
    'at-exit-b','at-exit-a','init-a','init-b','term-a'
  ]);
  expect(state).toMatchObject({
    immediateExit:0,terminationFlag:1,exitMode:1
  });

  events.length=0;
  Object.assign(state,{
    immediateExit:1,
    atExitStart:0,atExitEnd:0,initStart:0,initEnd:0,
    terminationStart:0,terminationEnd:0
  });
  nativeCrtExitWrapper481630(9,state,host);
  expect(events).toEqual(['terminate:process:9','exit:9']);
  expect(state.immediateExit).toBe(1);
});

it('runs 0x481590 pointer subtraction and both stack wrappers',()=>{
  const addresses:number[]=[];
  nativeRunStackCleanupCallbacks481590(
    0x30,8,3,address=>addresses.push(address)
  );
  expect(addresses).toEqual([0x28,0x20,0x18]);

  addresses.length=0;
  nativeRunStackCleanupFrame4814b8(
    {depthMinus20:0,targetPlus18:0x200},
    0x10,4,3,address=>addresses.push(address)
  );
  expect(addresses).toEqual([0x0c,0x08,0x04]);

  addresses.length=0;
  nativeRunStackCleanupFrame481559(
    {depthMinus1c:0,countPlus10:2,targetPlus14:0},
    0x20,8,address=>addresses.push(address)
  );
  expect(addresses).toEqual([0x18,0x10]);

  nativeRunStackCleanupFrame481559(
    {depthMinus1c:1,countPlus10:2,targetPlus14:0},
    0x20,8,address=>addresses.push(address)
  );
  expect(addresses).toEqual([0x18,0x10]);
});

it('touches the exact 0x481160 stack probe address',()=>{
  const writes:unknown[][]=[];
  nativeProbeStack481160(0x2020,0xdeadbeef,{
    stackBase:0x10000,
    writeStack:(address,value)=>writes.push([address,value])
  });
  expect(writes).toEqual([[0xdfe0,0xdeadbeef]]);
  writes.length=0;
  nativeProbeStack481160(0x20,0x1234,{
    stackBase:0x10000,
    writeStack:(address,value)=>writes.push([address,value])
  });
  expect(writes).toEqual([[0xffe0,0x1234]]);
});

it('preserves 0x482CE0 ASCII and locale case branches',()=>{
  const host={
    singleByteIsLower:(value:number)=>
      (value>=0x61&&value<=0x7a)||value===0xe9,
    requiresDoubleByte:(value:number)=>value>=0x8000,
    mapLower:(value:number,length:number)=>
      length===1
        ?{length:1,value:value===0xe9?0x65:value+0x20}
        :{length:2,value:((value&0xff)<<8)|((value>>>8)&0xff)}
  };
  expect(nativeToggleCase482ce0(0x41,{localeActive:0},host)).toBe(0x61);
  expect(nativeToggleCase482ce0(0x31,{localeActive:0},host)).toBe(0x31);
  expect(nativeToggleCase482ce0(0xe9,{localeActive:1},host)).toBe(0x65);
  expect(nativeToggleCase482ce0(0x31,{localeActive:1},host)).toBe(0x31);
  expect(nativeToggleCase482ce0(0x8141,{localeActive:1},host))
    .toBe(0x4181);
});
