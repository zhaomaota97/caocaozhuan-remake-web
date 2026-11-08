import {describe,expect,it} from 'vitest';
import {
  nativeAndBlitRows,nativeBlitSurface,nativeCopyBlitRows,
  nativeBlitBattleLayer,nativeSetSurfaceClip,
  nativeComposeBattleLayers,nativeSubmitAnimationLayer,
  nativeCopyStridedRows,
  nativeDrawIndexedLayer,
  nativeBlitMaskedSurface,nativeExpandMaskRows,nativeExpandMaskSurface,
  nativeExpandMaskTransparentRows,
  nativeExpandPackedSurface,nativeFillColorRows,nativeFillSurfacePattern,
  nativeClearSurfaceMode,
  nativeDrawGridMapTile,
  nativeFillSurfaceRectangle,nativeOrBlitRows,
  nativePackSurface,nativeReadSurface,
  nativeReadSurfaceMode7,nativeBlitSelectedSurface,
  nativeReadSurfaceArraySlot,
  nativeInitializeSelectedSurface,nativeSetAndDrawRectangle,
  nativeBlitSelectedSurface64x80,
  nativeDrawAlternatingE5Sprite,
  nativeDrawDitherBorder,nativeDrawDitherLine,nativeDrawDitherSurfaceLine,
  nativeDrawVerticalDitherLine,nativeDrawWindowPanel,
  nativeCapturePanelSnapshot,
  nativePaintBattlefieldFrame,
  nativeDrawSurfaceBorder,
  nativeSelectDitherMask,
  nativeTransparentBlitRows,nativeXorBlitRows,
  type NativeSurfaceBlitState
} from '../../src/native/functions/surfaceBlit';
import type {NativeGraphicsSurfaceState}
  from '../../src/native/functions/windowSurfaceState';
import type {NativeSurfaceDrawState}
  from '../../src/native/functions/windowDrawingState';
import {nativeReadCharacterContainerResource}
  from '../../src/native/functions/wrapperFunctions';

describe('native indexed surface blit',()=>{
  it('draws 0x45CCA0 grid tiles through surface 8 and native frame order',()=>{
    const calls:string[]=[];
    const graphics:NativeGraphicsSurfaceState={
      count:9,current:0,handles:Array(9).fill(undefined),
      width:Array(9).fill(0x270),height:Array(9).fill(0x180),
      flip:Array(9).fill(0),bases:Array(9).fill(0),baseAddress:0
    };
    const drawing:NativeSurfaceDrawState={
      currentSurface:0,deferred:false,
      surfaceWidth:Array(9).fill(0x270),surfaceHeight:Array(9).fill(0x180),
      dirty:{x:Array(9).fill(0),y:Array(9).fill(0),
        width:Array(9).fill(0),height:Array(9).fill(0)},
      drawModes:Array(9).fill(7),drawMasks:Array(9).fill(0),
      drawValues:Array(9).fill(0),drawParametersA:Array(9).fill(0),
      drawParametersB:Array(9).fill(0)
    };
    const frame={depth:0};
    const tile=Uint8Array.from({length:0x30*0x30},()=>3);
    const destination=new Uint8Array(0x30*0x30);
    nativeDrawGridMapTile(9,graphics,drawing,frame,{
      lockSurface:index=>{
        calls.push(`lock:${index}`);
        return index===8?0x8000:0;
      },
      beginLayer:()=>calls.push('begin'),
      endLayer:()=>calls.push('end'),
      tileSource:offset=>{
        calls.push(`tile:${offset}`);
        return tile;
      },
      surfaceBlit:()=>({
        state:{
          currentSurface:8,originX:Array(9).fill(0),originY:Array(9).fill(0),
          clipRects:Array(9).fill({x:0,y:0,right:0x2ff,bottom:0x17f}),
          drawModes:Array(9).fill(7),drawValues:Array(9).fill(0),
          strides:Array(9).fill(0x270)
        },
        host:{
          surfaceBytes:()=>destination,
          surfaceOffset:(_surface,x,y)=>y*0x270+x,
          flush:(_surface,x,y,width,height)=>
            calls.push(`flush:${x}:${y}:${width}:${height}`)
        }
      })
    });
    expect(calls).toEqual([
      'lock:8','begin',`tile:${9*0x900}`,'flush:51:65:48:48','end','lock:0'
    ]);
    expect(graphics.current).toBe(0);
    expect(graphics.baseAddress).toBe(0);
    expect(frame.depth).toBe(0);
    expect(drawing.drawValues[8]).toBe(0);
    expect(drawing.drawParametersA[8]).toBe(0x1f);
    expect(drawing.drawParametersB[8]).toBe(0);
  });

  it('clears 0x47F5F9 surfaces with the native mode-dependent index',()=>{
    const destination=Uint8Array.from([1,2,3,4,5]);
    nativeClearSurfaceMode(2,2,destination,0);
    expect([...destination]).toEqual([0x10,0x10,0x10,0x10,5]);
    destination.fill(0xff);
    nativeClearSurfaceMode(2,2,destination,7);
    expect([...destination]).toEqual([0,0,0,0,0xff]);
    expect(()=>nativeClearSurfaceMode(
      3,2,new Uint8Array(5),7
    )).toThrow('Native surface clear destination is truncated');
  });

  it('reads 0x402221 slot surfaces through 0x47E251',()=>{
    const record={bytes:new Uint8Array(0xc40)};
    const view=new DataView(record.bytes.buffer);
    view.setUint32(8,3,true);
    view.setUint32(0x0c,2,true);
    view.setUint32(0x6bc+2*8,0x1111,true);
    view.setUint32(0x6bc+2*8+4,0x2222,true);
    view.setUint32(0xc2c+2*4,0x3333,true);
    const source=Uint8Array.from([1,2,3,4,5,6]);
    const destination=new Uint8Array(6);
    nativeReadSurfaceArraySlot(record,2,{
      destinationBuffer:()=>destination,
      readSurface:()=>({
        state:{
          currentSurface:0,originX:[0],originY:[0],
          clipRects:[{x:0,y:0,right:2,bottom:1}],
          drawModes:[7],strides:[3]
        },
        host:{
          surfaceBytes:()=>source,
          surfaceOffset:(_index,x,y)=>y*3+x
        }
      })
    });
    expect([...destination]).toEqual([1,2,3,4,5,6]);
  });

  it('draws 0x4611FA four-edge borders in copy and blit modes',()=>{
    for(const mode of [0,1]){
      const calls:string[]=[];
      nativeDrawSurfaceBorder('window',10,20,40,60,mode,{
        isVisible:()=>true,
        begin:()=>calls.push('begin'),
        setDrawParameters:(value,primary,secondary)=>
          calls.push(`ink:${value}:${primary}:${secondary}`),
        copyRectangle:(left,top,right,bottom)=>
          calls.push(`copy:${left}:${top}:${right}:${bottom}`),
        blitRectangle:(left,top,right,bottom)=>
          calls.push(`blit:${left}:${top}:${right}:${bottom}`),
        drawRectangle:(left,top,right,bottom)=>
          calls.push(`rect:${left}:${top}:${right}:${bottom}`),
        end:()=>calls.push('end')
      });
      expect(calls[0]).toBe('begin');
      expect(calls[1]).toBe('ink:0:18:0');
      expect(calls.slice(2,6).every(call=>call.startsWith(mode===0?'copy:':'blit:')))
        .toBe(true);
      if(mode===0)expect(calls).toContain('rect:10:20:40:60');
      expect(calls.slice(-2)).toEqual(['ink:0:31:0','end']);
    }
  });

  it('expands packed four-bit rows at 0x47F905',()=>{
    expect([...nativeExpandPackedSurface(
      3,2,Uint8Array.from([0x12,0x34,0x56,0x78])
    )]).toEqual([
      0x11,0x12,0x13,0x15,0x16,0x17
    ]);
  });

  it('preserves 0x443AED background and record layer order',()=>{
    const state={
      currentSurface:0,
      deferred:false,
      surfaceWidth:[320],surfaceHeight:[256],
      dirty:{x:[0],y:[0],width:[0],height:[0]},
      originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:319,bottom:255}],
      drawModes:[7],drawMasks:[0],drawValues:[0],
      drawParametersA:[0],drawParametersB:[0],strides:[320]
    };
    const view={bytes:new Uint8Array(0x84)};
    const viewData=new DataView(view.bytes.buffer);
    viewData.setInt32(0x78,10,true);
    viewData.setInt32(0x7c,100,true);
    viewData.setInt32(0x80,20,true);
    const record={bytes:new Uint8Array(0x28)};
    const recordData=new DataView(record.bytes.buffer);
    record.bytes[0x0c]=0;
    recordData.setInt32(0x20,20,true);
    recordData.setInt32(0x24,4,true);
    const surface=new Uint8Array(320*256);
    const allocations:number[]=[];
    const flushes:string[]=[];
    nativeComposeBattleLayers(state,view,record,1,{
      allocate:size=>{
        allocations.push(size);
        return new Uint8Array(size);
      },
      surfaceBytes:()=>surface,
      surfaceOffset:(_index,x,y)=>x+y*320,
      flush:(_index,x,y,width,height)=>{
        flushes.push(`${x}:${y}:${width}:${height}`);
      }
    });
    expect(allocations).toEqual([0x24000,0x20000]);
    expect(flushes).toEqual(['10:4:310:128','4:4:4:4']);
    expect([
      state.drawValues[0],state.drawParametersA[0],state.drawParametersB[0]
    ]).toEqual([4,0x12,0]);
  });

  it('preserves 0x443C1D clamping, record width and scratch copy',()=>{
    const state={
      currentSurface:0,
      deferred:false,
      surfaceWidth:[20],surfaceHeight:[20],
      dirty:{x:[0],y:[0],width:[0],height:[0]},
      originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:19,bottom:19}],
      drawModes:[7],drawMasks:[0],drawValues:[0],
      drawParametersA:[0],drawParametersB:[0],strides:[20]
    };
    const view={bytes:new Uint8Array(0x84)};
    const viewData=new DataView(view.bytes.buffer);
    viewData.setInt32(0x78,5,true);
    viewData.setInt32(0x7c,20,true);
    const record={bytes:new Uint8Array(0x28)};
    record.bytes[0x0c]=1;
    const surface=new Uint8Array(400);
    const allocations:number[]=[];
    const flushes:string[]=[];
    const host={
      allocate:(size:number)=>{
        allocations.push(size);
        return new Uint8Array(size);
      },
      surfaceBytes:()=>surface,
      surfaceOffset:(_index:number,x:number,y:number)=>x+y*20,
      flush:(_index:number,x:number,y:number,width:number,height:number)=>{
        flushes.push(`${x}:${y}:${width}:${height}`);
      }
    };
    const source=new Uint8Array(0x4000).fill(1);
    nativeSubmitAnimationLayer(
      state,view,0,1,10,10,source,record,host
    );
    expect(new DataView(record.bytes.buffer).getUint32(0x24,true)).toBe(10);
    nativeSubmitAnimationLayer(
      state,view,15,1,10,10,source,record,host
    );
    expect(allocations).toEqual([0x1c000,0x1c000]);
    expect(flushes).toEqual(['5:1:10:10','9:1:10:10']);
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

  it('draws 0x473623 indexed layers after decrementing +0x78',()=>{
    const record={bytes:new Uint8Array(0x80)};
    const data=new DataView(record.bytes.buffer);
    record.bytes[0x78]=2;
    data.setInt32(4,4,true);
    data.setInt32(0x1c,2,true);
    data.setInt32(0x34,3,true);
    data.setInt32(0x4c,2,true);
    data.setInt32(0x60,6,true);
    const surface={
      count:1,current:0,handles:['surface'],width:[10],height:[10],
      flip:[-1],bases:[0],baseAddress:0
    };
    const drawing={
      currentSurface:0,deferred:false,surfaceWidth:[10],surfaceHeight:[10],
      dirty:{x:[0],y:[0],width:[0],height:[0]},
      drawModes:[7],drawMasks:[0],drawValues:[0],
      drawParametersA:[0],drawParametersB:[0]
    };
    const blit:NativeSurfaceBlitState={
      currentSurface:0,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:9,bottom:9}],
      drawModes:[7],drawValues:[0],strides:[10]
    };
    const frame={depth:0};
    const destination=new Uint8Array(100);
    const calls:string[]=[];
    nativeDrawIndexedLayer(record,surface,drawing,blit,frame,{
      lockSurface:index=>{
        calls.push(`lock:${index}`);return 0;
      },
      beginLayer:()=>calls.push('begin'),
      endLayer:()=>calls.push('end'),
      resource:length=>{
        calls.push(`resource:${length}`);
        return Uint8Array.from([1,2,3,4,5,6]);
      },
      surfaceBytes:()=>destination,
      surfaceOffset:(_index,x,y)=>y*10+x,
      flush:(_index,x,y,width,height)=>
        calls.push(`flush:${x}:${y}:${width}:${height}`)
    });
    expect(record.bytes[0x78]).toBe(1);
    expect(calls).toEqual([
      'lock:0','begin','resource:6','flush:4:2:3:2','end'
    ]);
    expect([...destination.slice(24,27)]).toEqual([1,2,3]);
    expect([...destination.slice(34,37)]).toEqual([4,5,6]);
    expect(drawing.drawValues[0]).toBe(4);
    expect(drawing.drawParametersA[0]).toBe(0x1f);
  });

  it('preserves 0x41E61F and 0x41E64A mode-7 surface copying',()=>{
    const drawing={
      currentSurface:0,deferred:false,surfaceWidth:[10],surfaceHeight:[10],
      dirty:{x:[0],y:[0],width:[0],height:[0]},
      drawModes:[0],drawMasks:[0],drawValues:[0],
      drawParametersA:[0],drawParametersB:[0]
    };
    const readState={
      currentSurface:0,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:2,bottom:1}],
      drawModes:[0],strides:[4]
    };
    const source=Uint8Array.from([1,2,3,9,5,6,7,9]);
    const destination=new Uint8Array(6);
    nativeReadSurfaceMode7(
      readState,drawing,0,0,3,2,destination,{
        surfaceBytes:()=>source,
        surfaceOffset:(_index,x,y)=>x+y*4
      }
    );
    expect(drawing.drawModes[0]).toBe(7);
    expect([...destination]).toEqual([1,2,3,5,6,7]);

    const surface={
      count:1,current:1,handles:['surface'],width:[10],height:[10],
      flip:[-1],bases:[0],baseAddress:0
    };
    const blit:NativeSurfaceBlitState={
      currentSurface:1,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:9,bottom:9}],
      drawModes:[0],drawValues:[0],strides:[10]
    };
    const target=new Uint8Array(100);
    const calls:string[]=[];
    nativeBlitSelectedSurface(
      surface,drawing,blit,2,3,2,2,0,
      Uint8Array.from([1,2,3,4]),{
        lockSurface:index=>{
          calls.push(`lock:${index}`);return 0;
        },
        surfaceBytes:()=>target,
        surfaceOffset:(_index,x,y)=>y*10+x,
        flush:(_index,x,y,width,height)=>
          calls.push(`flush:${x}:${y}:${width}:${height}`)
      }
    );
    expect(calls).toEqual(['lock:0','flush:2:3:2:2']);
    expect([...target.slice(32,34)]).toEqual([1,2]);
    expect([...target.slice(42,44)]).toEqual([3,4]);
  });

  it('preserves 0x41E68F/6A3/8BA selected surface wrappers',()=>{
    const surface={
      count:1,current:1,handles:['surface'],width:[10],height:[10],
      flip:[-1],bases:[0],baseAddress:0
    };
    const drawing={
      currentSurface:1,deferred:false,surfaceWidth:[10],surfaceHeight:[10],
      dirty:{x:[0],y:[0],width:[0],height:[0]},
      drawModes:[0],drawMasks:[0],drawValues:[0],
      drawParametersA:[0],drawParametersB:[0]
    };
    const calls:string[]=[];
    nativeInitializeSelectedSurface(surface,drawing,{
      lockSurface:index=>{
        calls.push(`lock:${index}`);return 0x1000;
      },
      initializeSurface:(width,height,address,mode)=>
        calls.push(`init:${width}:${height}:${address}:${mode}`),
      flush:(index,x,y,width,height)=>
        calls.push(`flush:${index}:${x}:${y}:${width}:${height}`)
    });
    expect(calls).toEqual(['lock:0','init:10:26:4096:-1','flush:0:0:0:10:10']);

    const rectangle={currentSurface:1,originX:[0],originY:[0]};
    calls.length=0;
    nativeSetAndDrawRectangle(
      drawing,rectangle,10,20,5,4,0,0x12,{
        directPattern:value=>
          calls.push(`rect:${value.x}:${value.y}:${value.right}:${value.bottom}`),
        ditheredPattern:()=>{},
        maskedPattern:()=>{},
        setDither:()=>{}
      }
    );
    expect(calls).toEqual(['rect:10:20:14:23']);
    expect(drawing.drawValues[0]).toBe(0);
    expect(drawing.drawParametersA[0]).toBe(0x12);

    const blit:NativeSurfaceBlitState={
      currentSurface:1,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:79,bottom:89}],
      drawModes:[7],drawValues:[0],strides:[80]
    };
    calls.length=0;
    nativeBlitSelectedSurface64x80(
      surface,blit,0,0,new Uint8Array(0x40*0x50).fill(1),{
        lockSurface:()=>0,
        surfaceBytes:()=>new Uint8Array(80*90),
        surfaceOffset:(_index,x,y)=>y*80+x,
        flush:(index,x,y,width,height)=>
          calls.push(`fixed:${index}:${x}:${y}:${width}:${height}`)
      }
    );
    expect(calls.at(-1)).toBe('fixed:0:0:0:64:80');
  });

  it('preserves 0x41E6E2 and 0x41E8E1 alternating E5 sprite buffers',()=>{
    const size=0x40*0x50;
    const payloadStart=0x200;
    const bytes=new Uint8Array(payloadStart+size*2);
    const write32=(offset:number,value:number)=>{
      bytes[offset]=value>>>24;bytes[offset+1]=value>>>16;
      bytes[offset+2]=value>>>8;bytes[offset+3]=value;
    };
    for(let index=0;index<2;index++){
      write32(0x110+index*0xc,size);
      write32(0x114+index*0xc,size);
      write32(0x118+index*0xc,payloadStart+index*size);
      bytes.fill(
        0x11+index*0x11,
        payloadStart+index*size,payloadStart+(index+1)*size
      );
    }
    const container={bytes,dictionary:new Uint8Array()};
    const destination=new Uint8Array(size);
    expect(nativeReadCharacterContainerResource(container,0,destination))
      .toBe(size);
    expect(destination[0]).toBe(0x11);
    expect(destination[size-1]).toBe(0x11);

    const state={
      container,
      buffers:[new Uint8Array(size),new Uint8Array(size)] as
        [Uint8Array,Uint8Array],
      firstIndex:-1,secondIndex:-1,active:0
    };
    const surface={
      count:1,current:1,handles:['surface'],width:[80],height:[90],
      flip:[-1],bases:[0],baseAddress:0
    };
    const blit:NativeSurfaceBlitState={
      currentSurface:1,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:79,bottom:89}],
      drawModes:[7],drawValues:[0],strides:[80]
    };
    const host={
      lockSurface:()=>0,
      surfaceBytes:()=>new Uint8Array(80*90),
      surfaceOffset:(_index:number,x:number,y:number)=>y*80+x,
      flush:()=>{}
    };
    nativeDrawAlternatingE5Sprite(state,surface,blit,0,0,0,host);
    expect([state.firstIndex,state.active]).toEqual([0,1]);
    expect(state.buffers[0]![0]).toBe(0x11);
    nativeDrawAlternatingE5Sprite(state,surface,blit,0,0,0xe4,host);
    expect([state.firstIndex,state.active]).toEqual([0,1]);
    nativeDrawAlternatingE5Sprite(state,surface,blit,0,0,1,host);
    expect([state.secondIndex,state.active]).toEqual([1,0]);
    expect(state.buffers[1]![0]).toBe(0x22);
    nativeDrawAlternatingE5Sprite(state,surface,blit,0,0,1,host);
    expect([state.secondIndex,state.active]).toEqual([1,0]);
  });

  it('preserves 0x47F794 and 0x47F8AC readback layouts',()=>{
    const destination=Uint8Array.from({length:8},()=>9);
    nativeCopyStridedRows({
      width:2,height:2,destinationStride:3,sourceStride:4,
      destinationOffset:0,sourceOffset:0,
      source:Uint8Array.from([1,2,3,4,5,6,7,8]),
      destination
    });
    expect([...destination]).toEqual([1,2,9,5,6,9,9,9]);
    expect([...nativePackSurface(
      3,2,Uint8Array.from([0x12,0x34,0x56,0x78,0x9a,0xbc]),
      new Uint8Array(4)
    )]).toEqual([0x24,0x60,0x8a,0xc0]);
  });

  it('reads 0x47E251 across clipping and both pixel modes',()=>{
    const surface=Uint8Array.from([
      0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15
    ]);
    const state={
      currentSurface:0,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:2,bottom:1}],
      drawModes:[7],strides:[4]
    };
    const host={
      surfaceBytes:()=>surface,
      surfaceOffset:(_index:number,x:number,y:number)=>x+y*4,
      scratchBuffer:(size:number)=>{
        expect(size).toBe(5);
        return Uint8Array.of(0,0,8,9,0);
      }
    };
    expect([...nativeReadSurface(
      state,1,0,2,2,new Uint8Array(4),host
    )]).toEqual([1,2,5,6]);
    state.drawModes[0]=2;
    state.clipRects[0].bottom=0;
    expect([...nativeReadSurface(
      state,0,0,2,2,new Uint8Array(2),host
    )]).toEqual([0x01,0x89]);
  });

  it('fills 0x47DD8F patterns with every native operation',()=>{
    const fill=(operation:number,pattern:number[]):number[]=>{
      const surface=new Uint8Array(8).fill(9);
      const calls:string[]=[];
      nativeFillSurfacePattern(
        {
          currentSurface:0,
          clipRects:[{x:0,y:0,right:3,bottom:1}],
          strides:[4],drawModes:[7],drawValues:[operation],
          patternRows:1,pattern:Uint8Array.from(pattern)
        },
        {x:0,y:0,right:2,bottom:1},
        {
          surfaceBytes:()=>surface,
          surfaceOffset:(_index,x,y)=>x+y*4,
          flush:(index,x,y,width,height)=>
            calls.push(`${index}:${x}:${y}:${width}:${height}`)
        }
      );
      expect(calls).toEqual(['0:0:0:3:2']);
      return [...surface];
    };
    expect(fill(0,[1,2,3,4,5,6,7,8]))
      .toEqual([1,2,3,9,1,2,3,9]);
    expect(fill(1,[1,2,3,4,5,6,7,8]))
      .toEqual([8,11,10,9,8,11,10,9]);
    expect(fill(2,[1,2,3,4,5,6,7,8]))
      .toEqual([1,0,1,9,1,0,1,9]);
    expect(fill(3,[1,2,4,8,5,6,7,8]))
      .toEqual([9,11,13,9,9,11,13,9]);
    expect(fill(4,[1,0,3,0,5,0,7,0]))
      .toEqual([1,9,3,9,1,9,3,9]);
  });

  it('selects 0x47D723 primary and secondary dither values',()=>{
    const state=(operation:number)=>({
      currentSurface:0,drawValues:[operation],
      drawParametersA:[0x12],drawParametersB:[0x34]
    });
    expect([...nativeSelectDitherMask(state(0),0xa5a5)]).toEqual([
      0x12,0x34,0x12,0x34,0x34,0x12,0x34,0x12,
      0x12,0x34,0x12,0x34,0x34,0x12,0x34,0x12
    ]);
    expect([...nativeSelectDitherMask(state(4),0x8000)]).toEqual([
      0x12,...new Array<number>(15).fill(0)
    ]);
    expect([...nativeSelectDitherMask(state(5),0x8000)]).toEqual([
      0x34,...new Array<number>(15).fill(0x12)
    ]);
  });

  it('preserves 0x47F61D and 0x47DC50 rectangle fills',()=>{
    expect([...nativeFillColorRows(
      2,2,3,0x2a,new Uint8Array(6)
    )]).toEqual([0x2a,0x2a,0,0x2a,0x2a,0]);
    const fill=(operation:number):number[]=>{
      const surface=new Uint8Array(4).fill(9);
      nativeFillSurfaceRectangle(
        {
          currentSurface:0,
          clipRects:[{x:0,y:0,right:1,bottom:1}],
          strides:[2],drawModes:[7],drawValues:[operation],
          drawParametersA:[0x21],drawParametersB:[0x42]
        },
        {x:0,y:0,right:1,bottom:1},
        {
          surfaceBytes:()=>surface,
          surfaceOffset:(_index,x,y)=>x+y*2,
          flush:()=>{}
        }
      );
      return [...surface];
    };
    expect(fill(0)).toEqual([0x21,0x21,0x21,0x21]);
    expect(fill(1)).toEqual([0x28,0x28,0x28,0x28]);
    expect(fill(2)).toEqual([1,1,1,1]);
    expect(fill(3)).toEqual([0x29,0x29,0x29,0x29]);
    expect(fill(4)).toEqual([0x21,0x21,0x21,0x21]);
    expect(fill(5)).toEqual([0x42,0x42,0x42,0x42]);
  });

  it('draws 0x47D77B/47D89B/47DF7B dither borders',()=>{
    const surface=new Uint8Array(25);
    const state={
      currentSurface:0,
      clipRects:[{x:0,y:0,right:4,bottom:4}],
      strides:[5],drawModes:[7],drawValues:[0],
      dither:Uint8Array.from({length:16},(_,index)=>index+1)
    };
    const host={
      surfaceBytes:()=>surface,
      surfaceOffset:(_index:number,x:number,y:number)=>x+y*5
    };
    nativeDrawDitherLine(
      state,{x:0,y:1,right:2,bottom:1},host
    );
    expect([...surface.slice(5,8)]).toEqual([1,2,3]);
    nativeDrawVerticalDitherLine(
      state,{x:3,y:1,right:3,bottom:2},host
    );
    expect([surface[8],surface[13]]).toEqual([1,2]);
    surface.fill(0);
    const flushes:string[]=[];
    nativeDrawDitherBorder(state,{x:0,y:0,right:4,bottom:4},{
      ...host,
      flush:(index,x,y,width,height)=>
        flushes.push(`${index}:${x}:${y}:${width}:${height}`)
    });
    expect([...surface]).toEqual([
      1,2,3,4,1,
      2,0,0,0,2,
      3,0,0,0,3,
      4,0,0,0,4,
      1,2,3,4,5
    ]);
    expect(flushes).toEqual([
      '0:0:0:5:1','0:0:0:1:5',
      '0:0:4:5:1','0:4:0:1:5'
    ]);
  });

  it('preserves 0x47D4BE dither line dispatch and clipped commits',()=>{
    const destination=new Uint8Array(100);
    const calls:string[]=[];
    const state={
      currentSurface:0,strides:[10],
      originX:[2],originY:[3],
      clipRects:[{x:0,y:0,right:9,bottom:9}],
      drawModes:[7],drawValues:[0],drawParametersA:[1],
      drawParametersB:[2],dither:new Uint8Array(16)
    };
    const host={
      surfaceBytes:()=>destination,
      surfaceOffset:(_index:number,x:number,y:number)=>x+y*10,
      flush:(index:number,x:number,y:number,width:number,height:number)=>
        calls.push(`${index}:${x}:${y}:${width}:${height}`),
      readByte:(address:number)=>destination[address]??0,
      writeByte:(address:number,value:number)=>{
        destination[address]=value&0xff;
      }
    };
    const graphics={
      count:1,current:0,handles:['surface'],width:[10],height:[10],
      flip:[-1],bases:[0],baseAddress:0
    };
    const drawing={
      currentSurface:0,deferred:false,surfaceWidth:[10],surfaceHeight:[10],
      dirty:{x:[0],y:[0],width:[0],height:[0]},
      drawModes:[7],drawMasks:[0],drawValues:[0],
      drawParametersA:[1],drawParametersB:[2]
    };
    const bounds={left:[0],top:[0],right:[9],bottom:[9]};
    nativeDrawDitherSurfaceLine(
      state,graphics,drawing,bounds,0,1,0,2,0xffff,host
    );
    expect([destination[42],destination[52]]).toEqual([1,1]);
    expect(calls).toEqual(['0:2:4:1:2']);
    destination.fill(0);calls.length=0;
    nativeDrawDitherSurfaceLine(
      state,graphics,drawing,bounds,0,1,2,1,0xffff,host
    );
    expect([...destination.slice(42,45)]).toEqual([1,1,1]);
    expect(calls).toEqual(['0:2:4:3:1']);
    destination.fill(0);calls.length=0;
    nativeDrawDitherSurfaceLine(
      state,graphics,drawing,bounds,0,0,2,2,0xffff,host
    );
    expect([destination[32],destination[43],destination[54]]).toEqual([1,1,1]);
    expect(calls).toEqual(['0:2:3:3:3']);
  });

  it('preserves 0x453C17 frame capture, darkening and edge order',()=>{
    const view={bytes:new Uint8Array(0x48)};
    const viewData=new DataView(view.bytes.buffer);
    viewData.setInt32(0x3c,16,true);
    viewData.setInt32(0x40,16,true);
    const destination=new Uint8Array(200*200).fill(5);
    const buffer=new Uint8Array(0x6900);
    const palette=new Uint8Array(4096);
    palette.fill(15,15,18);
    const lookup=new Uint8Array(4096);
    lookup[3003]=7;
    const calls:string[]=[];
    const state={
      currentSurface:0,strides:[200],
      originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:199,bottom:199}],
      drawModes:[7],drawValues:[0],
      drawParametersA:[0],drawParametersB:[0],dither:new Uint8Array(16)
    };
    const drawing={
      currentSurface:0,deferred:false,surfaceWidth:[200],surfaceHeight:[200],
      dirty:{x:[0],y:[0],width:[0],height:[0]},
      drawModes:[7],drawMasks:[0],drawValues:[0],
      drawParametersA:[0],drawParametersB:[0]
    };
    const graphics={
      count:1,current:0,handles:['surface'],width:[200],height:[200],
      flip:[-1],bases:[0],baseAddress:0
    };
    const bounds={left:[0],top:[0],right:[199],bottom:[199]};
    nativePaintBattlefieldFrame(
      view,0,0,1,1,state,drawing,graphics,bounds,{depth:0},{
        beginLayer:()=>calls.push('begin'),
        endLayer:()=>calls.push('end'),
        resource:(offset)=>{
          calls.push(`resource:${offset}`);
          return buffer;
        },
        palette,lookup,
        surfaceBytes:()=>destination,
        surfaceOffset:(_index,x,y)=>x+y*200,
        flush:(index,x,y,width,height)=>
          calls.push(`flush:${index}:${x}:${y}:${width}:${height}`),
        readByte:(address)=>destination[address]??0,
        writeByte:(address,value)=>{destination[address]=value&0xff;}
      }
    );
    expect([...view.bytes.slice(0x44)]).toEqual([0,0,1,1]);
    expect(destination[20*200+20]).toBe(7);
    expect(calls.slice(0,5)).toEqual([
      'begin','resource:26880','resource:26880','resource:26880',
      'flush:0:16:16:48:48'
    ]);
    expect(calls.slice(-1)).toEqual(['end']);
    expect(calls.filter(call=>call.startsWith('flush:'))).toHaveLength(9);
  });

  it('preserves 0x473202 tile and border selection',()=>{
    const destination=new Uint8Array(120*120);
    const tile=new Uint8Array(0x900).fill(3);
    const calls:string[]=[];
    const state={
      currentSurface:1,strides:[120,120],
      originX:[0,0],originY:[0,0],
      clipRects:[
        {x:0,y:0,right:119,bottom:119},
        {x:0,y:0,right:119,bottom:119}
      ],
      drawModes:[7,7],drawValues:[0,0],
      drawParametersA:[0,0],drawParametersB:[0,0],
      dither:new Uint8Array(16)
    };
    const drawing={
      currentSurface:1,deferred:false,
      surfaceWidth:[120,120],surfaceHeight:[120,120],
      dirty:{x:[0,0],y:[0,0],width:[0,0],height:[0,0]},
      drawModes:[7,7],drawMasks:[0,0],drawValues:[0,0],
      drawParametersA:[0,0],drawParametersB:[0,0]
    };
    const graphics={
      count:2,current:1,handles:['base','panel'],
      width:[120,120],height:[120,120],flip:[-1,-1],bases:[0,0],
      baseAddress:0
    };
    const frame={depth:0};
    nativeDrawWindowPanel(
      10,10,48,48,0,1,state,drawing,graphics,
      {left:[0],top:[0],right:[119],bottom:[119]},
      frame,{
        lockSurface:index=>{
          calls.push(`lock:${index}`);return index;
        },
        beginLayer:()=>calls.push('begin'),
        endLayer:()=>calls.push('end'),
        resource:offset=>{
          calls.push(`resource:${offset.toString(16)}`);return tile;
        },
        surfaceBytes:()=>destination,
        surfaceOffset:(_index,x,y)=>x+y*120,
        flush:(index,x,y,width,height)=>
          calls.push(`flush:${index}:${x}:${y}:${width}:${height}`),
        readByte:address=>destination[address]??0,
        writeByte:(address,value)=>{destination[address]=value&0xff;}
      }
    );
    expect(calls.slice(0,5)).toEqual([
      'begin','lock:1','resource:18dc0','flush:1:10:10:48:48',
      'flush:1:10:58:49:1'
    ]);
    expect(calls.slice(-2)).toEqual(['lock:0','end']);
    expect(graphics.current).toBe(0);
    expect(frame.depth).toBe(0);
  });

  it('appends 0x47349C panel snapshots at the summed prior area',()=>{
    const destination=Uint8Array.from(
      {length:200*200},(_,index)=>index&0xff
    );
    const readState={
      currentSurface:0,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:199,bottom:199}],
      drawModes:[7],strides:[200]
    };
    const drawing={
      currentSurface:0,deferred:false,surfaceWidth:[200],surfaceHeight:[200],
      dirty:{x:[0],y:[0],width:[0],height:[0]},
      drawModes:[7],drawMasks:[0],drawValues:[0],
      drawParametersA:[0],drawParametersB:[0]
    };
    const panel={
      x:new Array(7).fill(0),y:new Array(7).fill(0),
      width:new Array(7).fill(0),height:new Array(7).fill(0),
      area:new Array(7).fill(0),count:0
    };
    const calls:string[]=[];
    nativeCapturePanelSnapshot(
      panel,10,20,20,30,{
        surfaceRead:()=>({
          state:readState,drawing,
          host:{
            surfaceBytes:()=>destination,
            surfaceOffset:(_index,x,y)=>y*200+x
          }
        }),
        captureBuffer:(offset,size)=>{
          calls.push(`buffer:${offset}:${size}`);
          return new Uint8Array(size);
        }
      }
    );
    expect(panel.count).toBe(1);
    expect([panel.x[0],panel.y[0],panel.width[0],panel.height[0],
      panel.area[0]]).toEqual([9,19,24,34,816]);
    expect(calls).toEqual(['buffer:0:816']);
    nativeCapturePanelSnapshot(
      panel,40,50,10,10,{
        surfaceRead:()=>({
          state:readState,drawing,
          host:{
            surfaceBytes:()=>destination,
            surfaceOffset:(_index,x,y)=>y*200+x
          }
        }),
        captureBuffer:(offset,size)=>{
          calls.push(`buffer:${offset}:${size}`);
          return new Uint8Array(size);
        }
      }
    );
    expect(panel.count).toBe(2);
    expect([panel.x[1],panel.y[1],panel.width[1],panel.height[1],
      panel.area[1]]).toEqual([39,49,14,14,196]);
    expect(calls).toEqual(['buffer:0:816','buffer:816:196']);
  });

  it('expands and blits 0x47E621/47E382 one-bit masks',()=>{
    expect([...nativeExpandMaskSurface(
      3,2,Uint8Array.from([0xa0,0x40]),5,7
    )]).toEqual([5,7,5,7,5,7]);
    const direct=new Uint8Array(8);
    nativeExpandMaskRows(
      3,2,4,5,7,Uint8Array.from([0xa0,0x40]),direct
    );
    expect([...direct]).toEqual([5,7,5,0,7,5,7,0]);
    const transparent=Uint8Array.from({length:8},()=>9);
    nativeExpandMaskTransparentRows(
      3,2,4,5,Uint8Array.from([0xa0,0x40]),transparent
    );
    expect([...transparent]).toEqual([5,9,5,9,9,5,9,9]);
  });

  it('preserves 0x47E382 fast and clipped masked surface branches',()=>{
    const state={
      currentSurface:0,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:4,bottom:3}],
      strides:[4],drawModes:[7],drawValues:[0],
      drawParametersA:[5],drawParametersB:[7]
    };
    const surface=new Uint8Array(16);
    const flushes:string[]=[];
    const host={
      surfaceBytes:()=>surface,
      surfaceOffset:(_index:number,x:number,y:number)=>x+y*4,
      flush:(index:number,x:number,y:number,width:number,height:number)=>
        flushes.push(`${index}:${x}:${y}:${width}:${height}`)
    };
    nativeBlitMaskedSurface(
      state,0,0,3,2,Uint8Array.from([0xa0,0x40]),host
    );
    expect([...surface]).toEqual([
      5,7,5,0,7,5,7,0,0,0,0,0,0,0,0,0
    ]);
    surface.fill(0);
    state.clipRects[0]={x:1,y:0,right:2,bottom:1};
    nativeBlitMaskedSurface(
      state,0,0,3,2,Uint8Array.from([0xa0,0x40]),host
    );
    expect([...surface.slice(0,8)]).toEqual([
      0,7,5,0,0,5,7,0
    ]);
    expect(flushes).toEqual([
      '0:0:0:3:2','0:1:0:2:2'
    ]);
  });

  it('preserves 0x47D281 clipping and 0x451913 layer order',()=>{
    const state={
      currentSurface:1,
      originX:[0,2],originY:[0,3],
      surfaceWidth:[20,10],surfaceHeight:[20,10],
      clipRects:[
        {x:0,y:0,right:19,bottom:19},
        {x:0,y:0,right:9,bottom:9}
      ],
      drawMode:7
    };
    nativeSetSurfaceClip(state,-1,-2,20,8);
    expect(state.clipRects[1]).toEqual({
      x:1,y:1,right:9,bottom:9
    });
    const calls:string[]=[];
    nativeBlitBattleLayer(
      state,4,5,6,7,Uint8Array.from([1,2,3]),0x21,
      {
        alternateView:()=>false,
        viewWidth:()=>320,
        viewHeight:()=>200,
        setInk:value=>calls.push(`ink:${value}`),
        blit:(x,y,width,height,source)=>
          calls.push(`blit:${x}:${y}:${width}:${height}:${source.length}`)
      }
    );
    expect(state.clipRects[1]).toEqual({
      x:2,y:43,right:9,bottom:9
    });
    expect(calls).toEqual(['ink:33','blit:4:5:6:7:3','ink:0']);
  });
});
