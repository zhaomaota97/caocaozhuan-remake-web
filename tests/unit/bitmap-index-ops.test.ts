import {expect,it} from 'vitest';
import {createHash} from 'node:crypto';
import {
  NATIVE_INPUT_CLASS_TABLE_48B9D8,
  nativeAllocateFlagBit4284c5,nativeCompressWordFlags427f8e,
  nativeCopyAndClearImageWorkArea4266ed,
  nativeMapInputClass427f04,nativeReleaseFlagBit42852f,
  nativeAdvanceInputClass427f2e,nativeRebuildMapOverlay,
  nativeRebuildMapAfterEffect,nativeRenderMapOverlay,
  nativeResetMapOverlayWords
} from '../../src/native/functions/bitmapIndexOps';

it('copies then clears the 0x4266ED image work area',()=>{
  const buffer=new Uint8Array(0x960);
  const source=new Uint8Array(0x960);
  source.fill(7);
  const pointers:number[]=[];
  nativeCopyAndClearImageWorkArea4266ed(
    {limit:0x100000,basePointer:0x1000,mode:4},source,{
      allocate:()=>0,
      memoryAt:(pointer,size)=>{
        pointers.push(pointer);return buffer.subarray(0,size);
      }
    }
  );
  expect(pointers).toEqual([0x1000+200000,0x1000+200000]);
  expect(buffer.every(value=>value===0)).toBe(true);
});

it('uses the captured 0x427F04 input class table',()=>{
  expect(createHash('sha256').update(
    NATIVE_INPUT_CLASS_TABLE_48B9D8
  ).digest('hex')).toBe(
    '6f3c60ebd9dfa1329276651f650f9731700abd0bfd24946924f4936cdc9aa14e'
  );
  const output={value:-1};
  expect(nativeMapInputClass427f04(Uint8Array.of(0xe0),output)).toBe(0xe0);
  expect(output.value).toBe(2);
  expect(NATIVE_INPUT_CLASS_TABLE_48B9D8[16]).toBe(1);
  expect(NATIVE_INPUT_CLASS_TABLE_48B9D8[0xe0]).toBe(2);
  expect(NATIVE_INPUT_CLASS_TABLE_48B9D8[0xef]).toBe(1);
  expect(NATIVE_INPUT_CLASS_TABLE_48B9D8[8]).toBe(255);
  expect([...nativeAdvanceInputClass427f2e(Uint8Array.from([1,2,3]))])
    .toEqual([2,3]);
});

it('compresses the first 4000 0x427F8E words only',()=>{
  const words=new Uint16Array(4001);
  words.set([0,1,2,3,0xffff],0);
  words[4000]=2;
  nativeCompressWordFlags427f8e(words);
  expect([...words.slice(0,5)]).toEqual([0,0,1,1,1]);
  expect(words[4000]).toBe(2);
});

it('runs the 0x428160/0x4281B3 overlay rebuild order',()=>{
  const words=new Uint16Array(4001);
  words.fill(3,0,4000);
  words[4000]=7;
  const events:string[]=[];
  const host={
    words,
    call:(address:string,..._args:unknown[])=>{
      events.push(address);
      return 0;
    }
  };
  nativeResetMapOverlayWords(host);
  expect(words.slice(0,4000).every(value=>value===9)).toBe(true);
  expect(words[4000]).toBe(7);
  expect(events).toEqual(['427ff2']);

  events.length=0;
  nativeRebuildMapOverlay(host);
  expect(events).toEqual(['41e5db','427ff2','41e5f6']);
});

it('runs the 0x428B11 rebuild and effect-finalizer tail',()=>{
  const events:string[]=[];
  const host={
    words:new Uint16Array(4000),
    call:(address:string,..._args:unknown[])=>{
      events.push(address);
      return 0;
    }
  };
  expect(nativeRebuildMapAfterEffect(host)).toBe(0);
  expect(events[0]).toBe('41e5db');
  expect(events.at(-2)).toBe('41e5f6');
  expect(events.at(-1)).toBe('41e405');
});

it('renders only the flagged 0x427FF2 8x8 map tiles',()=>{
  const words=new Uint16Array(4000);
  words[0]=1;
  words[1]=2;
  words[80]=3;
  const tileIndices=new Uint16Array(0x32*200);
  tileIndices[0]=2;
  tileIndices[1]=4;
  tileIndices[200]=6;
  const calls:unknown[][]=[];
  const host={
    words,tileIndices,rowStride:200,startX:0x28,
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      return address==='47fa40'?Number(args[1]):0;
    }
  };
  nativeRenderMapOverlay(host);
  expect(calls.filter(([address])=>address==='47e09b')).toEqual([
    ['47e09b',0x28,0x28,8,8,128],
    ['47e09b',0x30,0x28,8,8,256],
    ['47e09b',0x28,0x30,8,8,384]
  ]);
  expect(calls.at(-2)?.[0]).toBe('427a94');
  expect(calls.at(-1)).toEqual(['47d281',0,0x28,0x280,0x1b8]);
});

it('allocates and releases 0x4284C5/852F flag bits',()=>{
  const state={value:0b1011};
  expect(nativeAllocateFlagBit4284c5(state)).toBe(2);
  expect(state.value).toBe(0b1111);
  nativeReleaseFlagBit42852f(state,2);
  expect(state.value).toBe(0b1011);
  state.value=0xffffffff;
  expect(nativeAllocateFlagBit4284c5(state)).toBe(0xffff);
  state.value=0x0000ffff;
  expect(nativeAllocateFlagBit4284c5(state)).toBe(0x00010010);
  expect(state.value).toBe(0x0001ffff);
  state.value=0x7fffffff;
  expect(nativeAllocateFlagBit4284c5(state)).toBe(0x8000001f);
  expect(state.value).toBe(0xffffffff);
});
