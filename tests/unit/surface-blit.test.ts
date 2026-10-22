import {describe,expect,it} from 'vitest';
import {
  nativeAndBlitRows,nativeBlitSurface,nativeCopyBlitRows,
  nativeExpandPackedSurface,nativeOrBlitRows,
  nativeTransparentBlitRows,nativeXorBlitRows,
  type NativeSurfaceBlitState
} from '../../src/native/functions/surfaceBlit';

describe('native indexed surface blit',()=>{
  it('expands packed four-bit rows at 0x47F905',()=>{
    expect([...nativeExpandPackedSurface(
      3,2,Uint8Array.from([0x12,0x34,0x56,0x78])
    )]).toEqual([
      0x11,0x12,0x13,0x15,0x16,0x17
    ]);
  });

  it('preserves the 0x47F649..0x47F740 row operations',()=>{
    const run=(operation:(typeof nativeCopyBlitRows)):[number[],number[]]=>{
      const source=Uint8Array.from([1,2,3,4,5,6]);
      const destination=Uint8Array.from([0x10,0x21,0x32,0x43,0x54,0x65]);
      operation({
        source,sourceOffset:0,sourceStride:3,
        destination,destinationOffset:0,destinationStride:3,
        width:2,height:2,mode:3
      });
      return [[...source],[...destination]];
    };
    expect(run(nativeCopyBlitRows)[1]).toEqual([
      1,2,0x32,4,5,0x65
    ]);
    expect(run(nativeAndBlitRows)[1]).toEqual([
      0,0,0x32,0,4,0x65
    ]);
    expect(run(nativeOrBlitRows)[1]).toEqual([
      0x11,0x23,0x32,0x47,0x55,0x65
    ]);
    expect(run(nativeXorBlitRows)[1]).toEqual([
      1,3,0x32,7,1,0x65
    ]);
    expect(run(nativeTransparentBlitRows)[1]).toEqual([
      1,2,0x32,4,5,0x65
    ]);
  });

  it('clips 0x47E09B to the native surface rectangle and flushes once',()=>{
    const state:NativeSurfaceBlitState={
      currentSurface:1,originX:[0,0],originY:[0,0],
      clipRects:[
        {x:0,y:0,right:8,bottom:8},
        {x:0,y:0,right:4,bottom:1}
      ],
      drawModes:[0,7],drawValues:[0,4],strides:[4,4]
    };
    const surface=new Uint8Array(16);
    const calls:string[]=[];
    nativeBlitSurface(
      state,1,0,3,3,
      Uint8Array.from([1,2,3,4,5,6,7,8,9]),
      {
        surfaceBytes:()=>surface,
        surfaceOffset:(_index,x,y)=>x+y*4,
        flush:(index,x,y,width,height)=>
          calls.push(`${index}:${x}:${y}:${width}:${height}`)
      }
    );
    expect([...surface]).toEqual([
      0,1,2,3,0,4,5,6,0,0,0,0,0,0,0,0
    ]);
    expect(calls).toEqual(['1:1:0:3:2']);
  });
});
