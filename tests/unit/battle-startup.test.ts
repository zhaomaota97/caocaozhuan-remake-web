import {describe,expect,it} from 'vitest';
import {
  nativeAllocateBattleBuffers42bac8,
  nativeAllocateBattleBuffers42bbc0,
  nativeDispatchBattleModeInput42c223,
  nativeEnterBattleMode42c0a2,
  nativeInitializeBattleStartup42b95e,
  nativeLoadBattleMark42ba29,
  nativeOpenBattleResources42bc2b,
  nativePresentBattleChapterLogo42bd60,
  nativePresentBattleIntro42bf1e,
  nativePresentBattleLogo42bc5f,
  nativePresentBattleOutro42bf54,
  nativeRunBattleModeLoop42bf8a,
  runNativeBattleModeEntry42c0a2Async,
  nativeStartBattleMode42b941,
  nativeTeardownBattleMode42b7b7,
  nativeWaitBattleAction42c5c6,
  nativeWaitBattleAction42c615,
  nativeWaitBattleFrame42c4fa
} from '../../src/native/functions/battleStartup';
import {NATIVE_PLAY_AGAIN_FORMAT}
  from '../../src/native/functions/nativeMessages';

describe('native battle startup batch',()=>{
  it('preserves the 0x42B7B7 and 0x42B941 teardown wrappers',()=>{
    const calls:string[]=[];
    const host={
      call:(address:string)=>{
        calls.push(address);
        return address==='42b95e'?1:0;
      }
    };
    nativeTeardownBattleMode42b7b7(host);
    nativeStartBattleMode42b941(host);
    expect(calls).toEqual([
      '42b5f0','42b95e','42bf8a','42b5f0'
    ]);
  });

  it('runs the full 0x42B95E startup call order',()=>{
    const calls:unknown[][]=[];
    const cursorTracker={
      mainWindow:undefined as unknown,
      cursorWindow:undefined as unknown,
      bytes:new Uint8Array(0x40)
    };
    expect(nativeInitializeBattleStartup42b95e({
      screenWidth:0x300,screenHeight:0x240,
      mainWindow:'main',
      cursorTracker,
      clientToScreen:(_window,point)=>({x:point.x+10,y:point.y+20}),
      setCursorPosition:()=>{},
      setCursor:()=>{},
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return 0;
      }
    })).toBe(1);
    expect(calls.map(([address])=>address)).toEqual([
      '4759bc','40be00','47ec82','47b4f7','48044d','42c89c',
      '42bac8','41e050','41e68f','42ba29','42c858',
      '42b81b','42bc2b','47fb05','475967','4759bc','42bf54',
      '42bc5f','42bf1e','42bd60'
    ]);
    expect(calls[2]).toEqual(['47ec82',0x300,0x218,1]);
    expect(cursorTracker.mainWindow).toBe('main');
    expect(new DataView(cursorTracker.bytes.buffer).getInt32(0x10,true))
      .toBe(0x14a);
    expect(new DataView(cursorTracker.bytes.buffer).getInt32(0x14,true))
      .toBe(0x104);
  });

  it('keeps all MARK and LOGO resource request sizes',()=>{
    const calls:unknown[][]=[];
    let markResource:unknown,markFile:unknown;
    nativeLoadBattleMark42ba29({
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='4032b0')markResource=args[0];
        if(address==='403320')markFile=args[0];
        return address==='40e090'?0x1234:0;
      }
    });
    expect(calls).toContainEqual(['418f5c',markFile,'MARK.E5',0]);
    expect(calls).toContainEqual([
      '419184',markFile,0,0x1234,0x1c7e0
    ]);
    expect(calls.at(-1)).toEqual(['4032d0',markResource]);

    calls.length=0;
    let logoState:unknown;
    nativePresentBattleLogo42bc5f({
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='4032b0')logoState=args[0];
        return address==='47fa40'?0x2000:0;
      }
    });
    expect(calls).toContainEqual([
      '41fc89',logoState,0xc,0x2000
    ]);
    expect(calls).toContainEqual([
      '47e09b',0,0,0x280,0x1e0,0x2000
    ]);
  });

  it('checks every 0x42BAC8 allocation and calls fatal handling on failure',()=>{
    const requests:string[]=[];
    let fatal=0;
    nativeAllocateBattleBuffers42bac8({
      call:(address:string,...args:unknown[])=>{
        if(address==='47f975'){
          requests.push(`${args[0]}:${args[1]}:${args[2]}`);
          return args[0]==='4aeb50'?0:1;
        }
        if(address==='42b540')fatal++;
        return 0;
      }
    });
    expect(requests).toEqual([
      '4af478:74240:1','4a1110:5120:1','4aab68:281600:1',
      '4af4a8:1600:1','4ae4c8:281600:1','4aeb50:160000:1',
      '4af490:20480:1','4ae4a8:3686400:1','4aab80:2914560:1',
      '4aeb38:102400:1'
    ]);
    expect(fatal).toBe(1);

    fatal=0;
    nativeAllocateBattleBuffers42bbc0({
      call:(address:string)=>{
        if(address==='47f975')return 0;
        if(address==='42b540')fatal++;
        return 0;
      }
    });
    expect(fatal).toBe(3);
  });

  it('opens battle containers and renders LOGO entry three',()=>{
    const calls:unknown[][]=[];
    nativeOpenBattleResources42bc2b({
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(calls).toEqual([
      ['41fb35',0x004ac640,'MMAP.E5'],
      ['41fb35',0x004ac538,'FACE.E5'],
      ['418f5c',0x004ae4bc,'IMSG.E5',0]
    ]);

    calls.length=0;
    let logoCheck=0;
    let chapterState:unknown;
    nativePresentBattleChapterLogo42bd60({
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='4032b0')chapterState=args[0];
        if(address==='47fa40')return 0x3000;
        return address==='41a284'?logoCheck++===1?1:0:0;
      }
    });
    expect(calls.filter(([address])=>address==='41fc89')).toHaveLength(4);
    expect(calls.filter(([address])=>address==='41fc89')
      .every(args=>args[1]===chapterState)).toBe(true);
    expect(calls.filter(([address])=>address==='47e09b')).toHaveLength(2);
    expect(calls).toContainEqual([
      '47e09b',0x120,0x154,0x40,0x40,0x3000
    ]);
  });

  it('honors the common-word 0x200 intro and outro gate',()=>{
    const calls:string[]=[];
    const host={
      commonWord:0,
      call:(address:string)=>{calls.push(address);return 0;}
    };
    nativePresentBattleIntro42bf1e(host);
    nativePresentBattleOutro42bf54(host);
    expect(calls).toEqual([
      '4759bc','41f862','4759bc','41f862'
    ]);
    calls.length=0;
    const skipped={...host,commonWord:0x200};
    nativePresentBattleIntro42bf1e(skipped);
    nativePresentBattleOutro42bf54(skipped);
    expect(calls).toEqual([]);
  });

  it('preserves the 0x42BF8A loop gates and mode seven terminal call',()=>{
    const state={interruptFlag:99,secondaryFlag:99};
    const calls:string[]=[];
    let modeCalls=0;
    nativeRunBattleModeLoop42bf8a(state,{
      mainWindow:'main',
      call:(address:string)=>{
        calls.push(address);
        if(address==='41bf67')return 0;
        if(address==='417ed2')return 1;
        if(address==='42c223')return modeCalls++===0?8:0x60;
        if(address==='42c0a2')return 0;
        return 0;
      }
    });
    expect(state.interruptFlag).toBe(0);
    expect(calls).toContain('473179');
    expect(calls).toContain('42c0a2');
    expect(calls.at(-1)).toBe('42c0a2');
  });

  it('runs the 0x42C0A2 frame loop and returns 0x42F699',()=>{
    let activeReads=0;
    const calls:string[]=[];
    let modeState:unknown;
    let messageArgs:unknown[]=[];
    const result=nativeEnterBattleMode42c0a2({
      mainWindow:'main',
      activeFlag:()=>activeReads++===0,
      call:(address:string,..._args:unknown[])=>{
        calls.push(address);
        if(address==='4032b0')modeState=_args[0];
        if(address==='41fb35')expect(_args[0]).toBe(modeState);
        if(address==='47fa40')return 0x4000;
        if(address==='42f699'){
          messageArgs=_args;
          return 7;
        }
        return 0;
      }
    });
    expect(result).toBe(7);
    expect(modeState).toBeDefined();
    expect(calls.filter(address=>address==='41e5f6')).toHaveLength(1);
    expect(calls).toContain('403340');
    expect(messageArgs).toEqual([
      {format:NATIVE_PLAY_AGAIN_FORMAT,args:[]},1
    ]);
    expect(calls.at(-1)).toBe('4032d0');
  });

  it('drives the same 0x42C0A2 sequence through asynchronous host gates',async()=>{
    const events:string[]=[];
    let active=true;
    const result=await runNativeBattleModeEntry42c0a2Async({
      mainWindow:'main',
      activeFlag:()=>active,
      call:(address,...args)=>{
        events.push(address);
        if(address==='47fa40')return 0x4000;
        if(address==='42f699'){
          events.push(`message:${args.at(-1)}`);
          return 0;
        }
        return 0;
      },
      waitActiveFrame:()=>{
        events.push('frame');
        active=false;
      },
      waitPresentationTicks:ticks=>{
        events.push(`wait:${ticks}`);
      },
      retryResult:callResult=>{
        events.push(`prompt:${callResult}`);
        return 1;
      }
    });
    expect(result).toBe(1);
    expect(events).toContain('47e09b');
    expect(events.indexOf('41e5f6')).toBeLessThan(
      events.indexOf('41e405')
    );
    expect(events.indexOf('wait:50')).toBeLessThan(
      events.indexOf('42f699')
    );
    expect(events.indexOf('42f699')).toBeLessThan(
      events.indexOf('prompt:0')
    );
    expect(events.slice(-3)).toEqual(['41e5c2','41e68f','4032d0']);
  });

  it('dispatches 0x42C223 modes until an exit flag is set',()=>{
    const state={interruptFlag:9,secondaryFlag:9};
    const calls:unknown[][]=[];
    const result=nativeDispatchBattleModeInput42c223(state,{
      tickCount:()=>10,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='40b8b0')return 0;
        if(address==='40bdd7')return 0x6c;
        return 0;
      }
    });
    expect(result).toBe(0x6c);
    expect(calls).toContainEqual(['475e67',0x004b6a98,0]);
    expect(calls.some(([address])=>address==='476870')).toBe(true);
  });

  it('preserves the three wait loops',()=>{
    const calls:string[]=[];
    let frameGate=0,action=0;
    nativeWaitBattleFrame42c4fa({
      call:(address:string)=>{
        calls.push(address);
        if(address==='42f7f0')return frameGate++===1?1:0;
        if(address==='425c0d')return 1;
        return 0;
      }
    });
    expect(calls).toEqual(['42f7f0','425c0d']);

    calls.length=0;
    expect(nativeWaitBattleAction42c5c6(3,{
      call:(address:string)=>{
        calls.push(address);
        if(address==='42c56b')return action++===2?4:0;
        return 0;
      }
    })).toBe(4);
    expect(calls.filter(address=>address==='42c522')).toHaveLength(2);

    calls.length=0;action=0;
    expect(nativeWaitBattleAction42c615({
      call:(address:string)=>{
        calls.push(address);
        if(address==='42c56b')return action++===0?0:3;
        return 0;
      }
    })).toBe(3);
    expect(calls).toEqual([
      '42c600','42c56b','47eac4','42c56b','42c600'
    ]);
  });
});
