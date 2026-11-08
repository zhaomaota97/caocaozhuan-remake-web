import {describe,expect,it} from 'vitest';
import {
  nativeOrderOpeningCharacters4326ac,
  nativePaintOpeningCharacter431e13,
  nativePaintOpeningNarration431504,
  nativePresentOpening431290,
  type NativeOpeningHost,
  type NativeOpeningState
} from '../../src/native/functions/openingPresentation';
import {createNativeTextState} from '../../src/native/functions/textState';

function host(events:string[]=[]):NativeOpeningHost{
  const preview=(value:unknown):string=>
    value instanceof Uint8Array?`u8:${value.length}`:String(value);
  const records=Array.from({length:40},(_,index)=>{
    const bytes=new Uint8Array(0x60);
    bytes[0]=index;
    bytes[0x27]=index;
    bytes[0x29]=index;
    bytes[0x2b]=index;
    bytes[0x2a]=0;
    bytes.set([65,66,0],8);
    return{bytes};
  });
  return{
    characterRecord:id=>records[id]!,
    text:createNativeTextState(),
    commonRecord:{bytes:new Uint8Array(0x40)},
    className:classId=>`class-${classId}`,
    messageBlock:index=>index===0
      ?Uint8Array.of(65,66,0)
      :Uint8Array.of(0x3b,0),
    call:(address:string,...args:unknown[])=>{
      events.push(`call:${address}:${args.map(preview).join(',')}`);
      if(address==='47fa40')return new Uint8Array(Number(args[1]??0));
      return 0;
    },
    beginDrawing:()=>events.push('begin'),
    endDrawing:()=>events.push('end'),
    waitTicks:ticks=>events.push(`wait:${ticks}`)
  };
}

function openingState():NativeOpeningState{
  return{
    characterIds:Array.from({length:0x19},(_,index)=>index+1),
    textCursor:0
  };
}

describe('native opening presentation',()=>{
  it('preserves 0x431E13 character-card format strings and fields',()=>{
    const events:string[]=[];
    const openingHost=host(events);
    const state=openingState();
    state.characterIds[0]=1;
    const character=openingHost.characterRecord(1);
    character.bytes[0x27]=1;
    character.bytes[0x29]=2;
    character.bytes[0x2b]=4;
    character.bytes[0x2c]=3;
    nativePaintOpeningCharacter431e13(0,state,openingHost);
    expect(events.filter(event=>event.startsWith('call:40faa0:')))
      .toEqual([
        'call:40faa0:48c858,u8:2',
        'call:40faa0:48c860',
        'call:40faa0:48c888,2,1',
        'call:40faa0:48c8a4',
        'call:40faa0:48c8b8,3',
        'call:40faa0:48c8c0',
        'call:40faa0:48c8d4,class-4'
      ]);

    events.length=0;
    state.characterIds[0]=3;
    const special=openingHost.characterRecord(3);
    special.bytes[0x2a]=1;
    nativePaintOpeningCharacter431e13(0,state,openingHost);
    expect(events.filter(event=>event.startsWith('call:40faa0:')))
      .toEqual([
        'call:40faa0:48c850',
        'call:40faa0:48c860',
        'call:40faa0:48c86c',
        'call:40faa0:48c8a4',
        'call:40faa0:48c8b0',
        'call:40faa0:48c8c0',
        'call:40faa0:48c8d0,48c850'
      ]);
  });

  it('orders the 25 opening characters by native byte +0x27',()=>{
    const state=openingState();
    const openingHost=host();
    openingHost.characterRecord=id=>({
      bytes:Uint8Array.from({length:0x40},(_,offset)=>
        offset===0x27?id:0
      )
    });
    nativeOrderOpeningCharacters4326ac(state,openingHost);
    expect(state.characterIds).toEqual(
      Array.from({length:0x19},(_,index)=>0x19-index)
    );
    expect(state.textCursor).toBe(0);
  });

  it('consumes one narration page through its semicolon terminator',()=>{
    const state=openingState();
    const events:string[]=[];
    nativePaintOpeningNarration431504(state,host(events));
    expect(state.textCursor).toBe(2);
    expect(events.some(event=>
      event.startsWith('call:41e9b4:240,208,64,64,')
    )).toBe(true);
    expect(events.at(-1)).toBe('end');
  });

  it('runs all 24 display iterations and final teardown',()=>{
    const state=openingState();
    const events:string[]=[];
    nativePresentOpening431290(1,state,host(events));
    expect(events).toContain('call:41e050:0,2');
    expect(events).toContain('call:41e050:1,2');
    expect(events).toContain('call:42c646:200');
    expect(events).toContain('call:474619:4b69b8');
    expect(events.some(event=>event.startsWith('call:418f49:')))
      .toBe(true);
    expect(events.some(event=>event.startsWith('call:4032d0:')))
      .toBe(true);
  });
});
