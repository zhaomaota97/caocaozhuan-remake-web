import {expect,it} from 'vitest';
import {
  nativeAdvanceInterpreterString40fd4a,
  nativeAllocateBlobArray40fe1f,nativeDrawTextGlyph40f501,
  nativeFillBlobArray40ff90,nativeReadInterpreterByte40fcb1,
  nativeReadInterpreterDword40fd1a,
  nativeReadInterpreterRows40fba9,
  nativeReadInterpreterWord40fce2,
  nativeReadInterpreterWordPair40fdda,
  type NativeBlobArrayState
} from '../../src/native/functions/textInterpreter';
import type {NativeSurfaceDrawState} from '../../src/native/functions/windowDrawingState';
import type {
  NativeMaskedSurfaceState,NativeSurfaceBlitHost
} from '../../src/native/functions/surfaceBlit';

function interpreterRecord(){
  const bytes=new Uint8Array(0x100);
  return {bytes,base:0x00400000};
}

it('reads 0x40FCB1/CE2/FD1A bytes in little-endian cursor order',()=>{
  const record=interpreterRecord();
  record.bytes.set([0x12,0x34,0x56,0x78],0x40);
  new DataView(record.bytes.buffer).setUint32(0x0c,0x00400040,true);
  expect(nativeReadInterpreterByte40fcb1(record)).toBe(0x12);
  expect(nativeReadInterpreterWord40fce2(record)).toBe(0x5634);
  const view=new DataView(record.bytes.buffer);
  expect(view.getUint32(8,true)).toBe(3);
  expect(view.getUint32(0x0c,true)).toBe(0x00400043);
  view.setUint32(0x0c,0x00400040,true);
  expect(nativeReadInterpreterDword40fd1a(record)).toBe(0x78563412);
  expect(view.getUint32(0x0c,true)).toBe(0x00400044);
});

it('advances 0x40FD4A past NUL and preserves the original pointer',()=>{
  const record=interpreterRecord();
  record.bytes.set([0x41,0x42,0,0x43],0x50);
  new DataView(record.bytes.buffer).setUint32(0x0c,0x00400050,true);
  expect(nativeAdvanceInterpreterString40fd4a(record)).toBe(0x00400050);
  expect(
    new DataView(record.bytes.buffer).getUint32(0x0c,true)
  ).toBe(0x00400053);
});

it('reads 0x40FDDA word one high and word zero low',()=>{
  const record=interpreterRecord();
  record.bytes.set([0x34,0x12,0x78,0x56],0x40);
  new DataView(record.bytes.buffer).setUint32(0x0c,0x00400040,true);
  expect(nativeReadInterpreterWordPair40fdda(record)).toBe(0x78121234);
  expect(
    new DataView(record.bytes.buffer).getUint32(0x0c,true)
  ).toBe(0x00400040);
});

it('runs 0x40FBA9 row reads including the optional +0x34 word',()=>{
  const record=interpreterRecord();
  const view=new DataView(record.bytes.buffer);
  view.setUint32(0x04,1,true);
  view.setUint32(0x20,0x00400080,true);
  view.setUint32(0x30,0,true);
  view.setUint32(0x34,1,true);
  view.setUint32(0x84,0x20,true);
  record.bytes.set([
    0,0,0xaa,0xbb,0x02,0x01,0x34,0x12
  ],0xa0);
  nativeReadInterpreterRows40fba9(record,1);
  expect(view.getUint32(0x0c,true)).toBe(0x004001a8);
  expect(view.getUint32(8,true)).toBe(0x108);
});

it('sets native draw state before 0x40F501 clipped mask rendering',()=>{
  const drawState:NativeSurfaceDrawState={
    currentSurface:0,deferred:false,
    surfaceWidth:[32],surfaceHeight:[8],
    dirty:{x:[0],y:[0],width:[0],height:[0]},
    drawModes:[7],drawMasks:[0],drawValues:[0],
    drawParametersA:[0],drawParametersB:[0]
  };
  const surfaceState:NativeMaskedSurfaceState={
    currentSurface:0,originX:[0],originY:[0],
    clipRects:[{x:8,y:2,right:24,bottom:3}],
    strides:[32],drawModes:drawState.drawModes,
    drawValues:drawState.drawValues,
    drawParametersA:drawState.drawParametersA,
    drawParametersB:drawState.drawParametersB
  };
  const bytes=new Uint8Array(32*8);
  const calls:string[]=[];
  const host:NativeSurfaceBlitHost={
    surfaceBytes:()=>bytes,
    surfaceOffset:(_index,x,y)=>y*32+x,
    flush:(_surface,x,y,width,height)=>
      calls.push(`flush:${x}:${y}:${width}:${height}`)
  };
  nativeDrawTextGlyph40f501(
    drawState,surfaceState,1,2,2,1,0x0003,
    Uint8Array.from([0x80,0]),host
  );
  expect(drawState.drawValues[0]).toBe(0);
  expect(drawState.drawParametersA[0]).toBe(3);
  expect(drawState.drawParametersB[0]).toBe(0);
  expect(bytes[2*32+8]).toBe(3);
  expect(bytes[2*32+9]).toBe(0);
  expect(calls).toEqual(['flush:8:2:16:1']);
});

it('rebuilds and fills the 0x40FE1F pointer array in native order',()=>{
  const state:NativeBlobArrayState={
    count:1,pointerHandle:0x10,
    slots:[{handle:0x11,bytes:new Uint8Array(1)}]
  };
  const events:string[]=[];
  let next=0x20;
  const host={
    allocate:(size:number)=>{
      const handle=next++;
      events.push(`allocate:${size}:${handle}`);
      return {handle,bytes:new Uint8Array(size)};
    },
    free:(handle:unknown)=>events.push(`free:${String(handle)}`)
  };
  expect(nativeAllocateBlobArray40fe1f(
    state,2,[3,2],host
  )).toBe(1);
  expect(events).toEqual([
    'free:17','free:16','allocate:8:32','allocate:3:33','allocate:2:34'
  ]);
  events.length=0;
  expect(nativeFillBlobArray40ff90(
    state,2,[2,1],host
  )).toBe(1);
  expect([...state.slots[0]!.bytes]).toEqual([0xff,0xff,0]);
  expect([...state.slots[1]!.bytes]).toEqual([0xff,0]);
  expect(events).toEqual([]);
});

it('rolls back earlier 0x40FE1F allocations on failure',()=>{
  const state:NativeBlobArrayState={count:0,slots:[]};
  const events:string[]=[];
  let next=10;
  let slotCalls=0;
  expect(nativeAllocateBlobArray40fe1f(
    state,2,[1,1],{
      allocate:(size:number)=>{
        if(size===1&&++slotCalls===2){
          return {handle:0,bytes:new Uint8Array(size)};
        }
        const handle=next++;
        events.push(`allocate:${size}:${handle}`);
        return {handle,bytes:new Uint8Array(size)};
      },
      free:(handle:unknown)=>events.push(`free:${String(handle)}`)
    }
  )).toBe(0);
  expect(events).toEqual([
    'allocate:8:10','allocate:1:11','free:11','free:10'
  ]);
  expect(state.count).toBe(2);
});

it('normalizes zero-byte 0x40FE1F allocations to the CRT one-byte request',()=>{
  const state:NativeBlobArrayState={count:0,slots:[]};
  const sizes:number[]=[];
  expect(nativeAllocateBlobArray40fe1f(state,0,[],{
    allocate:(size)=>{
      sizes.push(size);
      return {handle:0x30,bytes:new Uint8Array(size)};
    },
    free:()=>{}
  })).toBe(1);
  expect(sizes).toEqual([1]);
});
