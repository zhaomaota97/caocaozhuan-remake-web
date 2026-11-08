import {describe,expect,it} from 'vitest';
import {
  nativeDrawBattleActors427a94,nativeRenderBattleActorRecord42a2c4
} from '../../src/native/functions/battleActorRender';
import type {NativeSurfaceDrawState}
  from '../../src/native/functions/windowDrawingState';
import type {NativeGraphicsSurfaceState}
  from '../../src/native/functions/windowSurfaceState';
import type {NativeSurfaceBlitState}
  from '../../src/native/functions/surfaceBlit';

function drawingState():NativeSurfaceDrawState{
  return {
    currentSurface:0,deferred:false,
    surfaceWidth:[0x280],surfaceHeight:[0x1b8],
    dirty:{
      x:[0],y:[0],width:[0],height:[0]
    },
    drawModes:[7],drawMasks:[0],drawValues:[0],
    drawParametersA:[0],drawParametersB:[0]
  };
}

function blitState():NativeSurfaceBlitState{
  return {
    currentSurface:0,originX:[0],originY:[0],
    clipRects:[{x:0,y:0,right:0x27f,bottom:0x1b7}],
    drawModes:[7],drawValues:[4],strides:[0x280]
  };
}

function graphicsState():NativeGraphicsSurfaceState{
  return {
    count:1,current:3,handles:['screen'],width:[0x280],height:[0x1b8],
    flip:[-1],bases:[0],baseAddress:0
  };
}

function actorRecord(fields:{
  x:number;y:number;depth:number;first:number;second:number
}){
  const bytes=new Uint8Array(0x40);
  const view=new DataView(bytes.buffer);
  view.setUint16(4,fields.x,true);
  view.setUint16(6,fields.y,true);
  view.setUint16(8,fields.depth,true);
  view.setUint16(0x1e,fields.first,true);
  view.setUint16(0x20,fields.second,true);
  view.setUint32(0x10,0x100,true);
  return {bytes};
}

describe('native battle actor rendering',()=>{
  it('preserves 0x42A2C4 field writes, source lookup and mask order',()=>{
    const record=actorRecord({
      x:0,y:0,depth:0,first:0x1234,second:0x5678
    });
    const projection=new Int16Array(10000);
    const surface=new Uint8Array(0x280*0x1b8);
    const source=new Uint8Array(0x30*0x40).fill(3);
    const calls:string[]=[];
    nativeRenderBattleActorRecord42a2c4(
      record,-32,128,projection,blitState(),{
        source:offset=>{
          calls.push(`source:${offset}`);
          return source;
        },
        surfaceBytes:()=>surface,
        surfaceOffset:(_index,x,y)=>y*0x280+x,
        flush:(_index,x,y,width,height)=>{
          calls.push(`flush:${x}:${y}:${width}:${height}`);
        }
      }
    );
    const view=new DataView(record.bytes.buffer);
    expect(view.getUint16(0x1e,true)).toBe(0xffe0);
    expect(view.getUint16(0x20,true)).toBe(0x40);
    expect(view.getUint16(0x22,true)).toBe(0x1234);
    expect(view.getUint16(0x24,true)).toBe(0x5678);
    expect(calls).toEqual(['source:256','flush:0:64:17:64']);
    expect([...projection].filter(value=>value===2)).toHaveLength(16);
    expect(projection[3*0x50]).toBe(2);
    expect(surface[64*0x280+8]).toBe(3);
  });

  it('retains the literal 0xFFFF x-coordinate correction',()=>{
    const record=actorRecord({
      x:0,y:0,depth:0,first:1,second:2
    });
    const calls:string[]=[];
    nativeRenderBattleActorRecord42a2c4(
      record,0xffff,0x40,new Int16Array(10000),blitState(),{
        source:()=>new Uint8Array(0x30*0x40),
        surfaceBytes:()=>new Uint8Array(0x280*0x1b8),
        surfaceOffset:(_index,x,y)=>y*0x280+x,
        flush:(_index,x,y,width,height)=>{
          calls.push(`${x}:${y}:${width}:${height}`);
        }
      }
    );
    expect(calls).toEqual(['0:0:48:64']);
  });

  it('draws 0x427A94 actors in the supplied native order',()=>{
    const first=actorRecord({
      x:50,y:20,depth:3,first:1,second:2
    });
    const second=actorRecord({
      x:1,y:21,depth:0,first:3,second:4
    });
    const records=new Map([[0x1000,first],[0x2000,second]]);
    const projection=new Int16Array(10000);
    const graphics=graphicsState();
    const drawing=drawingState();
    const blit=blitState();
    const locks:number[]=[];
    const sources:number[]=[];
    const flushes:string[]=[];
    nativeDrawBattleActors427a94(
      {count:2,records:[0x1000,0x2000]},{graphics,drawing,blit},
      projection,{originX:1,originY:2},{
        allocate:()=>0,
        dimension:kind=>kind===8?10:0,
        mapWord:()=>0,
        lockSurface:index=>{
          locks.push(index);
          return 0x5000;
        },
        record:pointer=>records.get(pointer)!,
        source:offset=>{
          sources.push(offset);
          return new Uint8Array(0x30*0x40);
        },
        surfaceBytes:()=>new Uint8Array(0x280*0x1b8),
        surfaceOffset:(_index,x,y)=>y*0x280+x,
        flush:(_index,x,y,width,height)=>{
          flushes.push(`${x}:${y}:${width}:${height}`);
        }
      }
    );
    const firstView=new DataView(first.bytes.buffer);
    const secondView=new DataView(second.bytes.buffer);
    expect(firstView.getUint16(0x1e,true)).toBe(0x0108);
    expect(firstView.getUint16(0x20,true)).toBe(0xe0);
    expect(secondView.getUint16(0x1e,true)).toBe(0xff78);
    expect(secondView.getUint16(0x20,true)).toBe(0x38);
    expect(locks).toEqual([0]);
    expect(sources).toEqual([256,256]);
    expect(flushes).toEqual(['264:224:48:64']);
    expect(graphics.current).toBe(0);
    expect(graphics.baseAddress).toBe(0x5000);
    expect(drawing.drawValues[0]).toBe(0);
    expect([...projection].filter(value=>value===2).length).toBeGreaterThan(0);
  });

  it('rejects a truncated 0x49EFC0 actor pointer list',()=>{
    expect(()=>nativeDrawBattleActors427a94(
      {count:2,records:[0x1000]},
      {graphics:graphicsState(),drawing:drawingState(),blit:blitState()},
      new Int16Array(10000),{originX:0,originY:0},{
        allocate:()=>0,dimension:()=>0,mapWord:()=>0,
        lockSurface:()=>0,record:()=>{throw new Error('unreachable');},
        source:()=>new Uint8Array(),surfaceBytes:()=>new Uint8Array(),
        surfaceOffset:()=>0,flush:()=>{}
      }
    )).toThrow('Native 0x49EFC0 actor pointer list is truncated');
  });
});
