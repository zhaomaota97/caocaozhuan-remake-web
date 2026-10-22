import {describe,expect,it} from 'vitest';
import type {NativeSurfaceDrawState} from '../../src/native/functions/windowDrawingState';
import {
  nativeDrawSurfaceOutline,nativeInitializeGraphicsSurface,
  nativeIntersectWindowRectangle,
  nativeRegisterGraphicsSurface,nativeResizeGraphicsSurface,
  nativeSelectGraphicsSurface,nativeSurfaceRasterAddress,
  nativeWriteSurfacePixel,
  type NativeGraphicsSurfaceState
} from '../../src/native/functions/windowSurfaceState';

function surfaces():NativeGraphicsSurfaceState{
  return {
    count:2,current:1,handles:['first','second',undefined],
    width:[320,-1,-1],height:[200,-1,0],flip:[-1,0,0],
    bases:[0,0,0],baseAddress:0x1000
  };
}

function drawing():NativeSurfaceDrawState{
  return {
    currentSurface:1,deferred:true,
    surfaceWidth:[320,640],surfaceHeight:[200,480],
    dirty:{x:[0,0],y:[0,0],width:[0,0],height:[0,0]},
    drawModes:[0,0],drawMasks:[0,0],drawValues:[0,0],
    drawParametersA:[0,0],drawParametersB:[0,0]
  };
}

describe('native window surface state',()=>{
  it('preserves 0x47EE0D first-size and resize branches',()=>{
    const state=surfaces(),calls:string[]=[];
    state.current=2;
    expect(nativeResizeGraphicsSurface(state,800,600,{
      cleanupGraphics:()=>calls.push('cleanup'),
      rebuildSurfaces:()=>{calls.push('rebuild');return 0;},
      selectSurface:(index)=>calls.push(`select:${index}`)
    })).toBe(1);
    expect(calls).toEqual([]);
    state.current=1;
    state.width[1]=640;state.height[1]=480;
    expect(nativeResizeGraphicsSurface(state,800,600,{
      cleanupGraphics:()=>calls.push('cleanup'),
      rebuildSurfaces:()=>{calls.push('rebuild');return 0;},
      selectSurface:(index)=>calls.push(`select:${index}`)
    })).toBe(1);
    expect(calls).toEqual(['cleanup','rebuild','select:1']);
    expect(nativeResizeGraphicsSurface(state,640,480,{
      cleanupGraphics:()=>calls.push('cleanup2'),
      rebuildSurfaces:()=>1,
      selectSurface:()=>calls.push('select2')
    })).toBe(0);
    expect(calls.at(-1)).toBe('cleanup2');
    expect(calls).not.toContain('select2');
  });

  it('preserves 0x47CA88 registration and positioning',()=>{
    const state=surfaces(),calls:string[]=[];
    state.count=1;
    const index=nativeRegisterGraphicsSurface(state,'new',800,600,1,{
      cleanupGraphics:()=>{},
      rebuildSurfaces:()=>0,
      selectSurface:()=>{},
      positionWindow:(width,height,flags)=>
        calls.push(`${width}:${height}:${flags}`)
    });
    expect(index).toBe(1);
    expect(state).toMatchObject({count:2,current:1});
    expect(state.handles[1]).toBe('new');
    expect([state.width[1],state.height[1]]).toEqual([800,600]);
    expect(calls).toEqual(['800:600:1']);
  });

  it('preserves 0x47CAE3 selection bounds and surface lock',()=>{
    const state=surfaces();
    nativeSelectGraphicsSurface(state,0,{lockSurface:()=>0x2000});
    expect(state.current).toBe(0);
    expect(state.baseAddress).toBe(0x2000);
    nativeSelectGraphicsSurface(state,9,{lockSurface:()=>0x3000});
    expect([state.current,state.baseAddress]).toEqual([0,0x2000]);
  });

  it('preserves 0x47D308 top-down and bottom-up raster address',()=>{
    const state=surfaces();
    state.flip[1]=-1;
    expect(nativeSurfaceRasterAddress(state,2,3)).toBe(
      state.baseAddress+2+3*state.width[1]!
    );
    state.flip[1]=0;
    expect(nativeSurfaceRasterAddress(state,2,3)).toBe(
      state.baseAddress+2+(state.height[1]!-3+15)*state.width[1]!
    );
  });

  it('preserves 0x473BEF surface selection and outline call order',()=>{
    const state=surfaces(),drawState=drawing(),calls:string[]=[];
    const rectangle={currentSurface:1,originX:[0,0],originY:[0,0]};
    const frame={depth:0};
    nativeDrawSurfaceOutline(
      {x:10,y:20,width:80},state,drawState,rectangle,frame,{
        lockSurface:index=>{
          calls.push(`lock:${index}`);return 0x2000;
        },
        beginLayer:()=>calls.push('begin'),
        endLayer:()=>calls.push('end'),
        directPattern:value=>
          calls.push(
            `rect:${value.x}:${value.y}:${value.right}:${value.bottom}`
          ),
        ditheredPattern:()=>{},
        maskedPattern:()=>{},
        setDither:()=>{}
      }
    );
    expect(calls).toEqual([
      'lock:0','begin','rect:10:36:26:84','end'
    ]);
    expect([state.current,drawState.currentSurface,rectangle.currentSurface])
      .toEqual([0,0,0]);
    expect(drawState.drawValues[0]).toBe(4);
    expect(drawState.drawParametersA[0]).toBe(0x15);
    expect(frame.depth).toBe(0);
  });

  it('preserves 0x47DB25 bounds, blend modes and pixel writes',()=>{
    const state=surfaces();
    state.width[1]=640;
    state.height[1]=480;
    state.flip[1]=-1;
    const drawState=drawing();
    const bounds={
      left:[0,0],top:[0,0],right:[99,99],bottom:[99,99]
    };
    const memory=new Map<number,number>();
    const calls:string[]=[];
    const host={
      readByte:(address:number)=>{calls.push(`read:${address}`);return memory.get(address)??0;},
      writeByte:(address:number,value:number)=>{
        calls.push(`write:${address}:${value}`);memory.set(address,value&255);
      }
    };
    drawState.drawValues[1]=1;
    drawState.drawModes[1]=0;
    memory.set(0x1000+2+3*640,0x21);
    nativeWriteSurfacePixel(state,drawState,bounds,2,3,0x7f,host);
    expect(calls).toEqual([
      'read:6018','write:6018:94','write:6018:30'
    ]);

    calls.length=0;
    drawState.drawModes[1]=7;
    nativeWriteSurfacePixel(state,drawState,bounds,2,3,0x7f,host);
    expect(calls).toEqual(['read:6018','write:6018:97']);

    calls.length=0;
    nativeWriteSurfacePixel(state,drawState,bounds,100,3,1,host);
    expect(calls).toEqual([]);
  });

  it('preserves 0x47D340 initialization and full dirty rect',()=>{
    const state=surfaces(),render=drawing(),calls:string[]=[];
    state.width[1]=640;state.height[1]=480;
    nativeInitializeGraphicsSurface(state,render,{
      initializeSurface:(width,height,address,mode)=>
        calls.push(`init:${width}:${height}:${address}:${mode}`),
      flush:(surface,x,y,width,height)=>
        calls.push(`flush:${surface}:${x}:${y}:${width}:${height}`)
    });
    expect(calls).toEqual(['init:640:496:4096:0']);
    expect(render.dirty).toEqual({
      x:[0,0],y:[0,0],width:[0,640],height:[0,480]
    });
  });

  it('preserves 0x47D689 clipped rectangle midpoint inclusion',()=>{
    expect(nativeIntersectWindowRectangle(
      {x:0,y:0,right:100,bottom:80},
      {x:20,y:10,right:120,bottom:90}
    )).toEqual({x:20,y:10,right:100,bottom:80});
    expect(nativeIntersectWindowRectangle(
      {x:0,y:0,right:10,bottom:10},
      {x:20,y:20,right:30,bottom:30}
    )).toBeUndefined();
  });
});
