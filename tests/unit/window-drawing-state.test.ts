import {describe,expect,it} from 'vitest';
import {
  nativeAccumulateSurfaceRect,nativeCurrentSurfaceSize,
  nativeSetSurfaceDrawMode,nativeSetSurfaceDrawState,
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
});
