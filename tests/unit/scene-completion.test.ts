import {describe,expect,it} from 'vitest';
import {
  nativeCompleteScene4182a4,nativeRenderLoadingGrid41e6f9
} from '../../src/native/functions/sceneCompletion';

function record(size:number){
  return {bytes:new Uint8Array(size)};
}

describe('native scene completion and loading grid',()=>{
  it('returns six for live classes zero through two',()=>{
    const characters=Array.from({length:0x80},()=>record(0x40));
    const view=new DataView(characters[5]!.bytes.buffer);
    view.setUint16(0x28,0x8000,true);
    view.setUint16(0x30,2,true);
    expect(nativeCompleteScene4182a4(
      characters,record(0x40),{} as never
    )).toBe(6);
  });

  it('runs the common EEX completion sequence at result four',()=>{
    const characters=Array.from({length:0x80},()=>record(0x40));
    const queue=record(0x40);
    const events:string[]=[];
    const host={
      currentWord:()=>0,
      nextState:()=>0,
      entryCount:()=>0,
      noAction:()=>0,
      clearInterpreter:()=>{},
      call:(address:string,...args:unknown[])=>{
        events.push(`${address}:${args.length}`);
        return 0;
      },
      virtualCall:()=>events.push('virtual')
    };
    expect(nativeCompleteScene4182a4(characters,queue,host)).toBe(4);
    expect(events).toContain('virtual');
    expect(events).toContain('417ed2:0');
    expect(events).toContain('417980:1');
  });

  it('renders one 0x41E6F9 row before the native wait break',()=>{
    const calls:unknown[][]=[];
    const positions:number[][]=[];
    nativeRenderLoadingGrid41e6f9({
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return address==='42c615'?2:0;
      },
      moveToXY:(x,y)=>positions.push([x,y]),
      capturedCursor:'cursor'
    });
    expect(calls[0]).toEqual(['41e5db']);
    expect(calls).toContainEqual(['41e6e2',0,0x004ad0a8]);
    expect(calls).toContainEqual(['40faa0','48b6c0',0]);
    expect(calls.at(-1)).toEqual(['42c615']);
    expect(calls.filter(([address])=>address==='41e5f6')).toHaveLength(1);
    expect(positions[0]).toEqual([6,0x4c]);
  });

  it('restores the captured 0x41E6F9 cursor at completion',()=>{
    const calls:unknown[][]=[];
    nativeRenderLoadingGrid41e6f9({
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return 0;
      },
      moveToXY:()=>{},
      capturedCursor:'captured'
    });
    expect(calls.filter(([address])=>address==='SetCursor')).toEqual([
      ['SetCursor','captured']
    ]);
    expect(calls.at(-1)).toEqual(['42c615']);
  });
});
