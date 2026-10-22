import {describe,expect,it} from 'vitest';
import {
  nativeAccumulateSurfaceRect,nativeCurrentSurfaceSize,
  nativeDrawSurfaceRectangle,
  nativeSetSurfaceDrawMode,nativeSetSurfaceDrawParameters,
  nativeSetSurfaceDrawState,nativeSetSurfacePattern,
  type NativeSurfacePatternState,
  type NativeSurfaceDrawState
} from '../../src/native/functions/windowDrawingState';

function state(currentSurface=1,deferred=true):NativeSurfaceDrawState{
  return {
    currentSurface,deferred,
    surfaceWidth:[320,640],surfaceHeight:[200,480],
    dirty:{
      x:[0,0],y:[0,0],width:[0,0],height:[0,0]
    },
    drawModes:[0,0],drawMasks:[0,0],drawValues:[0,0],
    drawParametersA:[0,0],drawParametersB:[0,0]
  };
}

describe('native window drawing state',()=>{
  it('preserves 0x47C883 immediate flush behavior',()=>{
    const calls:string[]=[];
    const drawing=state(1,false);
    nativeAccumulateSurfaceRect(drawing,4,5,6,0,{
      flush:(...args)=>calls.push(args.join(':'))
    });
    nativeAccumulateSurfaceRect(drawing,4,5,6,7,{
      flush:(...args)=>calls.push(args.join(':'))
    });
    expect(calls).toEqual(['1:4:5:6:7']);
    expect(drawing.dirty).toEqual({
      x:[0,0],y:[0,0],width:[0,0],height:[0,0]
    });
  });

  it('preserves 0x47C883 deferred rectangle union',()=>{
    const drawing=state();
    nativeAccumulateSurfaceRect(drawing,10,20,5,6,{flush:()=>{}});
    nativeAccumulateSurfaceRect(drawing,8,22,4,10,{flush:()=>{}});
    nativeAccumulateSurfaceRect(drawing,12,18,2,2,{flush:()=>{}});
    expect(drawing.dirty).toEqual({
      x:[0,8],y:[0,18],width:[0,7],height:[0,14]
    });
  });

  it('preserves 0x47D1A5 current-surface dimensions',()=>{
    expect(nativeCurrentSurfaceSize(state())).toEqual({
      width:640,height:480
    });
  });

  it('preserves 0x47D1CA mode and submask selection',()=>{
    const drawing=state();
    for(const [mode,mask] of [[0,1],[1,3],[2,7],[3,15]] as const){
      nativeSetSurfaceDrawMode(drawing,mode);
      expect(drawing.drawModes[1]).toBe(mode);
      expect(drawing.drawMasks[1]).toBe(mask);
    }
    nativeSetSurfaceDrawMode(drawing,4);
    expect(drawing.drawMasks[1]).toBe(15);
  });

  it('preserves 0x47D239 4-bit parameter adjustment',()=>{
    const drawing=state();
    nativeSetSurfaceDrawMode(drawing,3);
    nativeSetSurfaceDrawState(drawing,7,0x25,0x2b);
    expect(drawing.drawValues[1]).toBe(7);
    expect(drawing.drawParametersA[1]).toBe(0x15);
    expect(drawing.drawParametersB[1]).toBe(0x1b);
    nativeSetSurfaceDrawMode(drawing,4);
    nativeSetSurfaceDrawState(drawing,8,0x25,0x2b);
    expect(drawing.drawParametersA[1]).toBe(0x25);
    expect(drawing.drawParametersB[1]).toBe(0x2b);
  });

  it('preserves 0x47D1F1 parameter selection',()=>{
    const drawing=state();
    nativeSetSurfaceDrawMode(drawing,3);
    nativeSetSurfaceDrawParameters(drawing,4,0x1f,0x22);
    expect(drawing.drawValues[1]).toBe(4);
    expect(drawing.drawParametersA[1]).toBe(0x1f);
    expect(drawing.drawParametersB[1]).toBe(0x12);
    nativeSetSurfaceDrawMode(drawing,7);
    nativeSetSurfaceDrawParameters(drawing,5,0x25,0x2b);
    expect(drawing.drawValues[1]).toBe(5);
    expect(drawing.drawParametersA[1]).toBe(0x25);
    expect(drawing.drawParametersB[1]).toBe(0x2b);
  });

  it('preserves 0x47D38D packed and mode-7 pattern copies',()=>{
    const patternState=(mode:number):NativeSurfacePatternState=>({
      currentSurface:1,drawModes:[0,mode],
      rowCount:0,pattern:new Uint8Array(0x120)
    });
    const packed=patternState(2);
    nativeSetSurfacePattern(
      packed,2,Uint8Array.from([0x12,0x34,0x56,0x78,0x9a,0xbc,0xde,0xf0])
    );
    expect(packed.rowCount).toBe(2);
    expect([...packed.pattern.slice(0,16)]).toEqual([
      0x11,0x12,0x13,0x14,0x15,0x16,0x17,0x18,
      0x19,0x1a,0x1b,0x1c,0x1d,0x1e,0x1f,0x10
    ]);
    const direct=patternState(7);
    const source=Uint8Array.from({length:16},(_,index)=>index+1);
    nativeSetSurfacePattern(direct,2,source);
    expect([...direct.pattern.slice(0,16)]).toEqual([...source]);
  });

  it('preserves 0x47DBC3 surface offsets and operation dispatch',()=>{
    const calls:string[]=[];
    const state={
      currentSurface:1,originX:[10,32],originY:[20,34]
    };
    const host={
      directPattern:(rect:any)=>calls.push(`direct:${Object.values(rect)}`),
      ditheredPattern:(rect:any)=>calls.push(`dither:${Object.values(rect)}`),
      maskedPattern:(rect:any)=>calls.push(`mask:${Object.values(rect)}`),
      setDither:(mask:number)=>calls.push(`maskvalue:${mask}`)
    };
    nativeDrawSurfaceRectangle(state,5,6,-2,8,0,host);
    nativeDrawSurfaceRectangle(state,5,6,20,7,1,host);
    nativeDrawSurfaceRectangle(state,5,6,20,7,2,host);
    nativeDrawSurfaceRectangle(state,5,6,20,7,9,host);
    expect(calls).toEqual([
      'direct:30,40,37,42',
      'maskvalue:65535','dither:37,40,52,41',
      'mask:37,40,52,41'
    ]);
  });
});
