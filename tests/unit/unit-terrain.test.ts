import {expect,it} from 'vitest';
import {
  nativeDrawUnitTerrain45137c,nativeUnitTerrainMaskOffset,
  nativeWriteUnitTerrainMask
} from '../../src/native/functions/unitTerrain';

it('preserves 0x45137C terrain mask offsets for both draw sizes',()=>{
  expect([9,10,2,1,7].map(terrain=>
    nativeUnitTerrainMaskOffset(terrain,48)
  )).toEqual([0x27c0,0x27c0,0x30c0,0x39c0,0x42c0]);
  expect([9,10,2,1,7].map(terrain=>
    nativeUnitTerrainMaskOffset(terrain,64)
  )).toEqual([0x4bc0,0x4bc0,0x5bc0,0x6bc0,0x7bc0]);
  expect(nativeUnitTerrainMaskOffset(13,48)).toBeUndefined();
  expect(nativeUnitTerrainMaskOffset(9,32)).toBe(0x27c0);
  expect(nativeUnitTerrainMaskOffset(9,64)).toBe(0x4bc0);
});

it('writes 0x430A07 row-major mask pixels only where source differs',()=>{
  const destination=Uint8Array.from([9,9,9,9,9,9]);
  const source=Uint8Array.from([0,7,7,0,7,8]);
  nativeWriteUnitTerrainMask(destination,source,3,2,7);
  expect([...destination]).toEqual([7,9,9,7,9,7]);
  expect(()=>nativeWriteUnitTerrainMask(
    new Uint8Array(4),new Uint8Array(5),3,2,7
  )).toThrow('Native terrain mask surface is truncated');
});

it('runs the complete 0x45137C 48-pixel mask draw',()=>{
  const actor={bytes:new Uint8Array(0x24)};
  const source=new Uint8Array(0x30*0x30).fill(5);
  const mask=new Uint8Array(0x30*0x30);
  mask[0]=1;
  const calls:string[]=[];
  const state={
    currentSurface:0,originX:[0],originY:[0],
    surfaceWidth:[0x280],surfaceHeight:[0x1b8],
    clipRects:[{x:0,y:0,right:0x27f,bottom:0x1b7}],
    drawMode:7
  };
  nativeDrawUnitTerrain45137c(10,20,0x30,0x30,0,source,{
    actorRecord:()=>actor,
    width:1,height:1,
    terrain:Uint8Array.of(9),
    animationRecord:()=>({bytes:new Uint8Array(6)}),
    resource:(offset,size)=>{
      expect(offset).toBe(0x27c0);
      expect(size).toBe(0x900);
      return mask;
    },
    battleLayer:()=>({
      state,
      host:{
        alternateView:()=>false,
        viewWidth:()=>0x280,
        viewHeight:()=>0x1b8,
        setInk:value=>calls.push(`ink:${value}`),
        blit:(x,y,width,height,source)=>{
          calls.push(`blit:${x}:${y}:${width}:${height}:${source[0]}`);
        }
      }
    })
  });
  expect(calls).toEqual([
    'ink:4','blit:10:20:48:48:0','ink:0'
  ]);
});

it('runs both native terrain-13 0x45137C draw passes',()=>{
  const actor={bytes:new Uint8Array(0x24)};
  const source=new Uint8Array(0x30*0x30).fill(3);
  const resources=new Map<number,Uint8Array>();
  const calls:string[]=[];
  const state={
    currentSurface:0,originX:[0],originY:[0],
    surfaceWidth:[0x280],surfaceHeight:[0x1b8],
    clipRects:[{x:0,y:0,right:0x27f,bottom:0x1b7}],
    drawMode:7
  };
  nativeDrawUnitTerrain45137c(10,20,0x30,0x30,0,source,{
    actorRecord:()=>actor,
    width:1,height:1,
    terrain:Uint8Array.of(13),
    animationRecord:()=>({bytes:Uint8Array.of(0,0,0,0,0,1)}),
    resource:(offset,size)=>{
      let bytes=resources.get(offset);
      if(!bytes){
        bytes=new Uint8Array(size);
        if(offset===0xdcc0)bytes.fill(0x2a);
        resources.set(offset,bytes);
      }
      return bytes;
    },
    battleLayer:()=>({
      state,
      host:{
        alternateView:()=>false,
        viewWidth:()=>0x280,
        viewHeight:()=>0x1b8,
        setInk:value=>calls.push(`ink:${value}`),
        blit:(x,y,width,height,source)=>{
          calls.push(`blit:${x}:${y}:${width}:${height}:${source[0]}`);
        }
      }
    })
  });
  expect(calls).toEqual([
    'ink:4','blit:10:20:48:48:3','ink:0',
    'ink:4','blit:10:20:48:48:42','ink:0'
  ]);
  expect(resources.has(0x112c0)).toBe(true);
  expect(resources.has(0xdcc0)).toBe(true);
});

it('copies terrain-13 MARK overlay into every native state draw',()=>{
  for(const state of [0,1,2,3]){
    const actor={bytes:new Uint8Array(0x24)};
    actor.bytes[0x0f]=state;
    const source=new Uint8Array(0x30*0x30).fill(3);
    const blits:number[][]=[];
    const stateValue={
      currentSurface:0,originX:[0],originY:[0],
      surfaceWidth:[0x280],surfaceHeight:[0x1b8],
      clipRects:[{x:0,y:0,right:0x27f,bottom:0x1b7}],
      drawMode:7
    };
    nativeDrawUnitTerrain45137c(10,20,0x30,0x30,0,source,{
      actorRecord:()=>actor,
      width:1,height:1,
      terrain:Uint8Array.of(13),
      animationRecord:()=>({bytes:new Uint8Array(6)}),
      resource:(offset,size)=>{
        const bytes=new Uint8Array(size);
        if([0xd3c0,0xe5c0,0xc1c0].includes(offset)){
          bytes.fill((offset+state+1)&0xff);
        }
        return bytes;
      },
      battleLayer:()=>({
        state:stateValue,
        host:{
          alternateView:()=>false,
          viewWidth:()=>0x280,
          viewHeight:()=>0x1b8,
          setInk:()=>{},
          blit:(_x,_y,_width,_height,source)=>{
            blits.push(Array.from(source.slice(0,2)));
          }
        }
      })
    });
    expect(blits).toHaveLength(2);
    const overlayOffset=state===0?0xd3c0
      :state===1||state===3?0xe5c0:0xc1c0;
    const overlay=(overlayOffset+state+1)&0xff;
    expect(blits[0]).toEqual([3,3]);
    expect(blits[1]).toEqual([overlay,overlay]);
  }
});

it('keeps the fixed native second layer for a non-64 terrain-13 draw',()=>{
  const actor={bytes:new Uint8Array(0x24)};
  const blits:Array<{width:number;height:number;first:number}>= [];
  const state={
    currentSurface:0,originX:[0],originY:[0],
    surfaceWidth:[0x280],surfaceHeight:[0x1b8],
    clipRects:[{x:0,y:0,right:0x27f,bottom:0x1b7}],
    drawMode:7
  };
  nativeDrawUnitTerrain45137c(10,20,0x20,0x20,0,new Uint8Array(0x400),{
    actorRecord:()=>actor,
    width:1,height:1,
    terrain:Uint8Array.of(13),
    animationRecord:()=>({bytes:new Uint8Array(6)}),
    resource:(offset,size)=>{
      const bytes=new Uint8Array(size);
      if(offset===0xd3c0)bytes.fill(0x35);
      return bytes;
    },
    battleLayer:()=>({
      state,
      host:{
        alternateView:()=>false,
        viewWidth:()=>0x280,
        viewHeight:()=>0x1b8,
        setInk:()=>{},
        blit:(_x,_y,width,height,source)=>{
          blits.push({width,height,first:source[0]!});
        }
      }
    })
  });
  expect(blits).toEqual([
    {width:0x20,height:0x20,first:0},
    {width:0x30,height:0x30,first:0x35}
  ]);
});
