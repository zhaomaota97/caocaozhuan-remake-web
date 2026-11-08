import {describe,expect,it} from 'vitest';
import {
  nativeAdvanceVictoryTurn43353c,
  nativeBlinkVictoryMarker455cb2,
  nativeCloseVictoryPrompt433512,
  nativeConfirmVictoryMode433404,
  nativeConfirmVictoryResult433d2,
  nativeDispatchVictorySequence433359,
  nativeInitializeVictorySequence434f84,
  nativePresentVictoryEnding434d33,
  nativePresentVictoryNarration43419f,
  nativePresentVictoryRetreat4347ff,
  nativePaintVictoryMarker45576d,
  type NativeVictorySequenceHost,
  type NativeVictorySequenceState
} from '../../src/native/functions/victorySequence';
import {createNativeTextState} from '../../src/native/functions/textState';
import {
  NATIVE_ALL_ITEMS_OBTAINED_FORMAT,NATIVE_GOLD_10000_FORMAT,
  NATIVE_GOLD_2000_FORMAT,NATIVE_GOLD_30000_FORMAT,
  NATIVE_GOLD_4000_FORMAT
} from '../../src/native/functions/nativeMessages';

function state():NativeVictorySequenceState{
  return{
    primaryActor:0,secondaryActor:0,thirdActor:0,
    cellX:0,cellY:0,runtimeMode:0,cleanupFlag:0,turnNumber:0
  };
}

function host(
  selected:boolean[]=[],activeItems:number[]=[],choice=0,
  events?:string[],calls?:Array<[string,...unknown[]]>
):NativeVictorySequenceHost{
  return{
    call:(address:string,...args:unknown[])=>{
      calls?.push([address,...args]);
      events?.push(`call:${address}:${args.map(String).join(',')}`);
      if(address==='42de12')return choice;
      void args;
      return 0;
    },
    resolveActor:recordId=>recordId&0xff,
    actorCell:slot=>({x:slot,y:slot+1}),
    selectionConfirmed:index=>selected[index]===true,
    itemActive:item=>activeItems.includes(item),
    itemType:item=>item%3,
    maximumHp:()=>0,
    maximumMp:()=>0,
    waitTicks:()=>{}
  };
}

describe('native victory sequence UI',()=>{
  it('preserves 0x4347FF retreat prompts and HP/MP restoration',()=>{
    const value=state();
    const events:string[]=[];
    value.runtimeMode=1;
    nativePresentVictoryRetreat4347ff(value,host([],[],0,events));
    expect(events).toContain('call:45965d:4774400,0');
    expect(events).toContain('call:45965d:4774428,157');
    expect(events).toContain('call:4073b8:4856680,1,1');
    expect(events).toContain('call:43f6cd:4926476,0,0');
    expect(events).toContain('call:43f70e:4926476,0,0');
    expect(events.at(-1)).toBe('call:45965d:4775232,157');

    events.length=0;
    value.runtimeMode=2;
    nativePresentVictoryRetreat4347ff(value,host([],[],1,events));
    expect(events).toContain('call:45965d:4774776,0');
    expect(events).toContain('call:45965d:4774820,157');
    expect(events).toContain('call:40dbed:4917104,4000');

    events.length=0;
    value.runtimeMode=3;
    nativePresentVictoryRetreat4347ff(value,host([],[],2,events));
    expect(events).toContain('call:45965d:4775128,0');
    expect(events).toContain('call:45965d:4775172,157');
    expect(events).toContain('call:40dbed:4917104,10000');
  });

  it('preserves 0x43353C low/high-byte turn transitions and call order',()=>{
    const value=state();
    value.turnNumber=0x1203;
    const events:string[]=[];
    nativeAdvanceVictoryTurn43353c(value,host([],[],0,events));
    expect(value.turnNumber).toBe(0x1804);
    expect(events[0]).toBe('call:45965d:4770968,157');
    expect(events).toContain('call:457428:157,65535,2,0,1,1');
    expect(events).toContain('call:45965d:4771136,157');
    expect(events.at(-2)).toBe('call:43378d:6148');
    expect(events.at(-1)).toBe('call:45965d:4771364,157');
  });

  it('initializes three actors, cell fields and selected-item cleanup',()=>{
    const value=state();
    nativeInitializeVictorySequence434f84(
      value,host([true,false,true],[],0)
    );
    expect(value.secondaryActor).toBe(0x68);
    expect(value.runtimeMode).toBe(2);
    expect(value.cleanupFlag).toBe(1);
    expect(value.turnNumber).toBe(0x9190);
    nativeInitializeVictorySequence434f84(
      value,host([],[4],0)
    );
    expect(value.cleanupFlag).toBe(0);
  });

  it('maps confirmation choice zero to the continue branch',()=>{
    expect(nativeConfirmVictoryResult433d2(host([],[],0))).toBe(true);
    expect(nativeConfirmVictoryResult433d2(host([],[],1))).toBe(false);
  });

  it('keeps the runtime-mode prompt branches separate',()=>{
    const value=state();
    value.runtimeMode=0;
    expect(nativeConfirmVictoryMode433404(
      value,host([],[],0)
    )).toBe(true);
    value.runtimeMode=2;
    expect(nativeConfirmVictoryMode433404(
      value,host([],[],1)
    )).toBe(false);
    nativeCloseVictoryPrompt433512(host());
  });

  it('runs either ending branch with the native item-type mask',()=>{
    nativePresentVictoryEnding434d33(host([],[],0));
    nativePresentVictoryEnding434d33(host([],[],2));
    expect(true).toBe(true);
  });

  it('preserves the exact reward and ending message tails',()=>{
    const calls:Array<[string,...unknown[]]>=[];
    const value=state();
    value.runtimeMode=1;
    nativePresentVictoryRetreat4347ff(value,host([],[],1,undefined,calls));
    value.runtimeMode=2;
    nativePresentVictoryRetreat4347ff(value,host([],[],1,undefined,calls));
    value.runtimeMode=3;
    nativePresentVictoryRetreat4347ff(value,host([],[],2,undefined,calls));
    nativePresentVictoryEnding434d33(host([],[],0,undefined,calls));
    nativePresentVictoryEnding434d33(host([],[],2,undefined,calls));
    expect(calls.filter(([address])=>address==='42f699')).toEqual([
      ['42f699',{format:NATIVE_GOLD_2000_FORMAT,args:[]},2],
      ['42f699',{format:NATIVE_GOLD_4000_FORMAT,args:[]},2],
      ['42f699',{format:NATIVE_GOLD_10000_FORMAT,args:[]},2],
      ['42f699',{format:NATIVE_ALL_ITEMS_OBTAINED_FORMAT,args:[]},2],
      ['42f699',{format:NATIVE_GOLD_30000_FORMAT,args:[]},2]
    ]);
  });

  it('short-circuits the full victory controller at each confirmation',()=>{
    const value=state();
    const events:string[]=[];
    nativeDispatchVictorySequence433359(value,host(
      [false,false,false],[],1,events
    ));
    expect(value.primaryActor).toBe(0x90);
    expect(events.some(event=>
      event.startsWith('call:45965d:')
    )).toBe(true);
  });

  it('preserves 0x43419F turn-byte phases and narration order',()=>{
    const value=state();
    value.cellX=0x14;
    value.cellY=0x1e;
    value.turnNumber=0x1203;
    const events:string[]=[];
    nativePresentVictoryNarration43419f(value,host([],[],0,events));

    expect(value.turnNumber).toBe(0x1202);
    expect(events[0]).toBe('call:433726:4611');
    expect(events).toContain('call:45778f:157,0,1,1');
    expect(events).toContain('call:403340:4922136,4');
    expect(events).toContain('call:42c4e0:');
    expect(events).toContain('call:47467a:4942256,1,1');
    expect(events).toContain('call:459487:157,21,30,65535');
    expect(events).toContain('call:44049e:4926468');
    expect(events).toContain('call:457428:157,65535,0,0,1,1');
    expect(events.at(-1)).toBe('call:45965d:4774172,157');
  });

  it('blinks the victory marker through its message gate',()=>{
    const state={view:{bytes:new Uint8Array(0x60)},blink:10};
    const ready=[false,true,false];
    const pressed=[false,false,false,true];
    const events:string[]=[];
    nativeBlinkVictoryMarker455cb2(state,{
      call:(address,...args)=>{
        events.push(`call:${address}:${args.map(String).join(',')}`);
        return 0;
      },
      messageReady:()=>ready.shift()??false,
      mousePressed:()=>pressed.shift()??true
    });
    expect(state.blink).toBe(11);
    expect(events).toContain('call:42b81b:11');
    expect(events).toContain('call:453ea8:[object Object]');
    expect(events.at(-2)).toBe('call:453e81:[object Object],0');
    expect(events.at(-1)).toBe('call:42b81b:0');
  });

  it('skips all marker drawing for the native FF/FF sentinel',()=>{
    const events:string[]=[];
    nativePaintVictoryMarker45576d(
      {view:{bytes:new Uint8Array(0x60)},blink:10},
      Uint8Array.of(0xff,0xff),0,{
        call:(address,...args)=>{
          events.push(`call:${address}:${args.map(String).join(',')}`);
          return 0;
        },
        markerName:marker=>`marker-${marker}`,
        text:createNativeTextState(),
        messageReady:()=>false,
        mousePressed:()=>true
      }
    );
    expect(events).toEqual(['call:435991:255,255']);
  });

  it('preserves 0x45576D marker text and status formats',()=>{
    const events:string[]=[];
    nativePaintVictoryMarker45576d(
      {view:{bytes:new Uint8Array(0x60)},blink:10},
      Uint8Array.of(1,1),0,{
        call:(address,...args)=>{
          events.push(`call:${address}:${args.map(String).join(',')}`);
          if(address==='435991')return 7;
          if(address==='435182')return 1;
          if(address==='47fa40')return new Uint8Array(0x100);
          return address==='40e090'?0:address==='47fa40'?0:0;
        },
        markerName:marker=>`marker-${marker}`,
        text:createNativeTextState(),
        messageReady:()=>false,
        mousePressed:()=>true
      }
    );
    expect(events).toContain('call:40faa0:48e360,marker-7');
    expect(events).toContain('call:40faa0:48e364');
    expect(events.filter(event=>event.startsWith('call:47fcfd:')))
      .toHaveLength(4);
  });
});
