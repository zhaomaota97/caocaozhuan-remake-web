import {describe,expect,it} from 'vitest';
import {
  nativeDrawLegacyTextLine,nativeDrawLegacyTextLineAlternate,
  nativePresentBattleText,nativeDrawAnimatedMessageFrame,
  nativePresentChoicePanel42de12,
  nativePresentLegacyBattleText42cb6d,
  NATIVE_LEGACY_BATTLE_TEXT_STACK_LAYOUT,
  nativePresentActorText459777,
  nativePresentCenteredBanner40b940,
  nativeRedrawLegacyTextBufferOne,nativeRedrawLegacyTextBufferTwo,
  type NativeLegacyBattleText42cb6dHost
} from '../../src/native/functions/legacyTextRenderer';

describe('legacy native text renderer',()=>{
  it('preserves the 0x42CB6D actor layout and three-row text loop',()=>{
    const calls:unknown[][]=[];
    const subject={bytes:new Uint8Array(0x48)};
    const host:NativeLegacyBattleText42cb6dHost={
      mainWindow:'main',
      configRecord:{bytes:new Uint8Array(0x20)},
      keyRecord:{bytes:new Uint8Array(0x10)},
      lastTextRecord:null as unknown,
      paneFlag:0,
      captureBuffer:new Uint8Array(0x100),
      unitRecord:(unitId:number)=>unitId===7?subject:undefined,
      readWord:()=>(19<<8)|4,
      defaultStackLayout:()=>({captureX:0,captureY:0,orientation:0}),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='455e44')return 0x600;
        if(address==='455e6b')return 0x480;
        if(address==='477adc')return 3;
        if(address==='418c90')return 2;
        if(address==='403360')return 0x1000;
        if(address==='451a93')return 0x60;
        if(address==='451aa4')return 0x30;
        if(address==='451a4f')return 7;
        if(address==='451a60')return 9;
        if(address==='4075a7')return 0x21;
        if(address==='42c8b0')return 2;
        if(address==='47fa40')return 0x2000;
        return 0;
      }
    };
    host.configRecord.bytes[0x10]=1;
    const text=Uint8Array.of(0x41,0x42,0);
    expect(nativePresentLegacyBattleText42cb6d(text,7,0,host)).toBe(1);
    expect(host.paneFlag).toBe(1);

    expect(calls).toContainEqual([
      '47fcfd',0x2000,expect.any(Uint8Array),0x100
    ]);
    expect(calls).toContainEqual([
      '47e09b',119,857,0x10,0x10,expect.any(Uint8Array)
    ]);
    expect(calls).toContainEqual([
      '42c8b0',21,791,text.subarray(0),1
    ]);
    expect(calls).toContainEqual(['42c646',10]);
    expect(calls.filter(([address])=>address==='42c8b0')).toHaveLength(1);
    expect(calls.slice(-3).map(([address])=>address)).toEqual([
      '426066','473623','47e09b'
    ]);
  });

  it('uses the captured 0x42CB6D non-actor stack layout',()=>{
    const calls:unknown[][]=[];
    expect(nativePresentLegacyBattleText42cb6d(
      Uint8Array.of(0x41,0),0x200,0,{
        mainWindow:'main',
        configRecord:{bytes:new Uint8Array(0x20)},
        keyRecord:{bytes:new Uint8Array(0x10)},
        lastTextRecord:null,
        paneFlag:0,
        captureBuffer:new Uint8Array(0x100),
        unitRecord:()=>undefined,
        readWord:()=>0,
        defaultStackLayout:()=>NATIVE_LEGACY_BATTLE_TEXT_STACK_LAYOUT,
        call:(address:string,...args:unknown[])=>{
          calls.push([address,...args]);
          if(address==='455e44')return 0x600;
          if(address==='455e6b')return 0x480;
          if(address==='42c8b0')return 1;
          return 0;
        }
      }
    )).toBe(1);
    expect(calls[0]).toEqual(['455e44',0x004b4250]);
    expect(calls).toContainEqual([
      '47e251',0x30,0x40,0x10,0x10,expect.any(Uint8Array)
    ]);
  });

  it('rejects an uncaptured 0x42CB6D non-actor stack layout',()=>{
    expect(()=>nativePresentLegacyBattleText42cb6d(
      Uint8Array.of(0x41,0),0x200,0,{
        mainWindow:'main',
        configRecord:{bytes:new Uint8Array(0x20)},
        keyRecord:{bytes:new Uint8Array(0x10)},
        lastTextRecord:null,paneFlag:0,captureBuffer:new Uint8Array(0x100),
        unitRecord:()=>undefined,readWord:()=>0,
        defaultStackLayout:()=>undefined,
        call:(address)=>{
          if(address==='455e44')return 0x600;
          if(address==='455e6b')return 0x480;
          return 0;
        }
      }
    )).toThrow(/caller stack layout is not captured/);
  });

  it('keeps the pane stable when unitRecord creates a fresh object',()=>{
    let paneFlag=0;
    const host:NativeLegacyBattleText42cb6dHost={
      mainWindow:'main',
      configRecord:{bytes:new Uint8Array(0x20)},
      keyRecord:{bytes:new Uint8Array(0x10)},
      lastTextRecord:null,
      paneFlag,
      captureBuffer:new Uint8Array(0x100),
      unitRecord:()=>({bytes:new Uint8Array(0x48)}),
      recordIdentity:()=>0x1234,
      readWord:()=>(10<<8)|10,
      defaultStackLayout:()=>({captureX:0,captureY:0,orientation:0}),
      call:(address:string)=>{
        if(address==='455e44')return 0x600;
        if(address==='455e6b')return 0x480;
        if(address==='477adc')return 3;
        if(address==='418c90')return 2;
        if(address==='403360')return 0x1000;
        if(address==='451a4f'||address==='451a93')return 0;
        if(address==='451a60'||address==='451aa4')return 0;
        if(address==='42c8b0')return 1;
        return 0;
      }
    };
    const text=Uint8Array.of(0x41,0);
    nativePresentLegacyBattleText42cb6d(text,7,0,host);
    const firstPane=host.paneFlag;
    expect(host.lastTextRecord).toBe(0x1234);
    nativePresentLegacyBattleText42cb6d(text,7,0,host);
    paneFlag=host.paneFlag;
    expect(firstPane).toBe(1);
    expect(paneFlag).toBe(1);
  });

  it('preserves the 0x47650F layout and GDI call order',()=>{
    const calls:unknown[][]=[];
    const text=Uint8Array.from([0x41,0x42,0x43,0]);
    const host={
      runtimeModeIsThree:()=>false,
      windowWidth:()=>0x280,
      windowHeight:()=>0x1e0,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return address==='47fa40'?0x1234:0;
      }
    };

    nativeDrawLegacyTextLine(text,host);

    expect(calls.map(([address])=>address)).toEqual([
      '47cae3','41e5db','47d1ca','47fa40','47d38d','47dbc3',
      '47d1f1','40ed36','MoveToXY','40ec84','40ecbc','40faa0',
      '41e5f6','47cae3','475fc7'
    ]);
    expect(calls[0]).toEqual(['47cae3',0x12]);
    expect(calls[2]).toEqual(['47d1ca',7]);
    expect(calls[8]).toEqual(['MoveToXY',0x00492f38,38,1]);
    expect(calls[9]).toEqual(['40ec84',0x00492f38,0x12]);
    expect(calls[11]).toEqual(['40faa0',text]);
    expect(calls[14]).toEqual(['475fc7',0x004b6a98,0]);
  });

  it('preserves the alternate color and final flag',()=>{
    const calls:unknown[][]=[];
    const host={
      runtimeModeIsThree:()=>false,
      windowWidth:()=>16,
      windowHeight:()=>16,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return 0;
      }
    };
    nativeDrawLegacyTextLineAlternate(Uint8Array.from([0]),host);
    expect(calls[0]).toEqual(['47cae3',0x13]);
    expect(calls.at(-1)).toEqual(['475fc7',0x004b6a98,1]);
  });

  it('does no drawing while runtime mode three is active',()=>{
    const calls:string[]=[];
    nativeDrawLegacyTextLine(Uint8Array.from([0]),{
      runtimeModeIsThree:()=>true,
      windowWidth:()=>16,
      windowHeight:()=>16,
      call:(address:string,..._args:unknown[])=>{
        calls.push(address);
        return 0;
      }
    });
    expect(calls).toEqual([]);
  });

  it('preserves 0x476870, 0x476882 and 0x41F862 wrappers',()=>{
    const calls:unknown[][]=[];
    const host={
      runtimeModeIsThree:()=>false,
      windowWidth:()=>640,
      windowHeight:()=>480,
      mainWindow:'main',
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return 0;
      }
    };
    nativeRedrawLegacyTextBufferOne(Uint8Array.from([0x41,0]),host);
    expect(calls[0]).toEqual(['47cae3',0x12]);
    expect(calls.at(-1)).toEqual(['475fc7',0x004b6a98,0]);

    calls.length=0;
    nativeRedrawLegacyTextBufferTwo(Uint8Array.from([0x41,0]),host);
    expect(calls[0]).toEqual(['47cae3',0x13]);

    calls.length=0;
    nativeDrawAnimatedMessageFrame(3,1,2,4,5,host);
    expect(calls).toEqual([
      ['41f4bd',0x00497a78,'main',3,1,2,4,0,5]
    ]);
  });

  it('preserves the 0x42D5F1 record, icon and text-row sequence',()=>{
    const uiRecord={bytes:new Uint8Array(0x20)};
    const uiView=new DataView(uiRecord.bytes.buffer);
    uiView.setUint32(0x14,640,true);
    uiView.setUint32(0x18,480,true);
    const configRecord={bytes:new Uint8Array(0x20)};
    configRecord.bytes[0x10]=1;
    const calls:unknown[][]=[];
    let effectReads=0;
    let allocation=0x3000;
    const host={
      runtimeModeIsThree:()=>false,
      windowWidth:()=>640,
      windowHeight:()=>480,
      uiRecord,
      configRecord,
      keyRecord:{bytes:new Uint8Array(0x10)},
      handlerPointer:1,
      lastTextRecord:0,
      paneFlag:0,
      iconBuffer:new Uint8Array(0x18*0x18),
      textRecord:(unitId:number)=>unitId===7
        ?{record:{bytes:new Uint8Array(0x20)},handle:0x1234}
        :undefined,
      effectPosition:()=>{
        effectReads++;
        return {x:100,y:200};
      },
      effectType:()=>1,
      portraitIndex:()=>0x33,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='47fa40')return allocation++;
        if(address==='42c8b0')return 1;
        return 0;
      }
    };

    expect(nativePresentBattleText(
      Uint8Array.from([0x41,0x42,0x43,0x44,0]),7,0,host
    )).toBe(1);
    expect(effectReads).toBe(1);
    expect(calls.filter(([address])=>address==='47e251')).toHaveLength(1);
    expect(calls.filter(([address])=>address==='47e09b')).toHaveLength(5);
    expect(calls.filter(([address])=>address==='42c8b0')).toHaveLength(4);
    expect(calls.filter(([address])=>address==='42c646'))
      .toEqual([['42c646',10],['42c646',10]]);
    expect(calls.at(-2)?.[0]).toBe('473623');
    expect(calls.at(-1)?.[0]).toBe('47e09b');
  });

  it('runs the free-text pane and the runtime 0x42CB6D branch',()=>{
    const uiRecord={bytes:new Uint8Array(0x20)};
    const uiView=new DataView(uiRecord.bytes.buffer);
    uiView.setUint32(0x14,640,true);
    uiView.setUint32(0x18,480,true);
    const calls:unknown[][]=[];
    const host={
      runtimeModeIsThree:()=>false,
      windowWidth:()=>640,
      windowHeight:()=>480,
      uiRecord,
      configRecord:{bytes:new Uint8Array(0x20)},
      keyRecord:{bytes:new Uint8Array(0x10)},
      handlerPointer:1,
      lastTextRecord:0,
      paneFlag:0,
      iconBuffer:new Uint8Array(0x18*0x18),
      textRecord:()=>undefined,
      effectPosition:()=>({x:0,y:0}),
      effectType:()=>0xff,
      portraitIndex:()=>0,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='47fa40')return 0x3000;
        if(address==='42c8b0')return 1;
        return 0;
      }
    };
    nativePresentBattleText(
      Uint8Array.from([0x41,0x42,0x43,0x44,0x45,0]),999,0,host
    );
    expect(calls.some(([address])=>address==='473202')).toBe(true);
    expect(calls.some(([address])=>address==='42c646')).toBe(true);

    calls.length=0;
    const alternateHost={
      ...host,
      runtimeModeIsThree:()=>true,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return address==='42cb6d'?7:0;
      }
    };
    expect(nativePresentBattleText(
      Uint8Array.from([0x41,0]),7,0,alternateHost
    )).toBe(7);
    expect(calls).toEqual([['42cb6d',Uint8Array.from([0x41,0]),7,0]]);
  });

  it('lays out and selects three-row text through 0x42DE12',()=>{
    const calls:unknown[][]=[];
    let allocation=0x4000;
    let textCalls=0;
    const text=Uint8Array.from([0x41,0x42,0x0a,0x43,0x44,0]);
    const selected=nativePresentChoicePanel42de12(text,3,{
      mainWindow:'main',
      windowWidth:()=>640,
      windowHeight:()=>480,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='47fa40')return allocation++;
        if(address==='4075a7')return 5;
        if(address==='42c8b0'){
          textCalls++;
          return 3;
        }
        if(address==='425c26')return 216;
        if(address==='425c37')return 241;
        if(address==='42c56b')return 1;
        return 0;
      }
    });
    expect(selected).toBe(1);
    expect(textCalls).toBe(2);
    expect(calls.filter(([address])=>address==='42fd5a')).toHaveLength(15);
    expect(calls.filter(([address])=>address==='42c8b0')).toEqual([
      ['42c8b0',27,222,text.subarray(0),0],
      ['42c8b0',27,242,text.subarray(3),0]
    ]);
    expect(calls).toContainEqual(['40ec84',0x00492f38,0x1f]);
    expect(calls.filter(([address])=>address==='47e251').slice(-2))
      .toEqual([
        ['47e251',216,221,0x120,0x12,expect.any(Number)],
        ['47e251',216,241,0x120,0x12,expect.any(Number)]
      ]);
    expect(calls.slice(-6)).toHaveLength(6);
    expect(calls.at(-1)).toEqual(['473623',0x004b6930]);
  });

  it('routes class-2 actor text through the 0x459777 camera branches',()=>{
    const actors=Array.from({length:0x73},()=>({bytes:new Uint8Array(1)}));
    actors[2].bytes[0]=10;
    const calls:unknown[][]=[];
    const host={
      actors,
      readWord:()=> (9<<8)|7,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='45f670')return (args[0] as {bytes:Uint8Array}).bytes[0]!;
        if(address==='418c90')return 2;
        if(address==='403360')return 0x1000;
        if(address==='425af0')return 1;
        return 0;
      }
    };
    nativePresentActorText459777(
      Uint8Array.from([0x41,0]),10,11,host
    );
    expect(calls.filter(([address])=>address!=='45f670')).toEqual([
      ['418c90',actors[2]],
      ['418c90',actors[2]],
      ['403360',actors[2]],
      ['45503f',0x004b4250,7,9],
      ['425af0',actors[2],2],['425af0',actors[2],4],
      ['406690',actors[2],6],['43fcc9',actors[2]],
      ['42c557'],
      ['42d5f1',Uint8Array.from([0x41,0]),10,0],
      ['442718',actors[2],6],['43fcc9',actors[2]]
    ]);

    calls.length=0;
    nativePresentActorText459777(
      Uint8Array.from([0x42,0]),99,88,{...host,actors:[]}
    );
    expect(calls).toEqual([
      ['42c557'],['42d5f1',Uint8Array.from([0x42,0]),88,0]
    ]);
  });

  it('draws both 0x40B940 banner stages and ignores style five',()=>{
    const calls:unknown[][]=[];
    const host={
      mainWindow:'main',
      clientRect:()=>({left:1,top:2,right:641,bottom:482}),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return address==='40be40'?1:0;
      }
    };
    nativePresentCenteredBanner40b940(2,'text',host);
    expect(calls.filter(([address])=>address==='41ecf8')).toEqual([
      ['41ecf8',1,42,641,482,0x40,2,0x18,0x0048b214,1],
      ['41ecf8',1,42,641,482,0x40,1,0x15,0x0048b214,1],
      ['41ecf8',1,42,641,482,0x40,2,0x18,'text',1],
      ['41ecf8',1,42,641,482,0x40,1,0x15,'text',1]
    ]);
    expect(calls.filter(([address])=>address==='42c646')).toEqual([
      ['42c646',0x14],['42c646',0x28]
    ]);
    calls.length=0;
    nativePresentCenteredBanner40b940(5,'ignored',host);
    expect(calls).toEqual([]);
  });
});
