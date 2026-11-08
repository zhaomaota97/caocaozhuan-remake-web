import {expect,it} from 'vitest';
import {
  nativeBlitIndexedSurfaceToWindow,nativeCreateDibSurface,
  nativeDestroyDibSurface,nativeInitializeGraphicsGlobals47cb16,
  type NativeGraphicsBootstrapHost
} from '../../src/native/functions/dibLifecycle';

it('creates and releases 0x47EE63/0x47EF1F DIB surfaces in native order',()=>{
  const calls:string[]=[];
  const state={flip:Array(2).fill(0),heights:Array(2).fill(0),
    surfaces:Array.from({length:2},()=>({}))};
  const gdi={
    setDibColorTable:()=>{},
    createDibSection:(
      _dc:unknown,_info:unknown,bits:{value:unknown;handle?:unknown}
    )=>{
      calls.push('dib');
      bits.value='pixels';bits.handle='bitmap';
    },
    getObjectDword:()=>0,
    bitBlt:()=>{},
    acquireScreenDC:()=>{
      calls.push('screen');return 'screen-dc';
    },
    createCompatibleDC:()=>{
      calls.push('compatible');return 'memory-dc';
    },
    setStretchBltMode:()=>calls.push('stretch'),
    releaseScreenDC:()=>calls.push('release-screen')
  };
  const format={
    acquireScreenDC:()=>{
      calls.push('format-screen');return 'screen-dc';
    },
    probeDeviceCaps:()=>calls.push('caps'),
    releaseScreenDC:()=>calls.push('format-release')
  };
  const host={
    gdi:()=>gdi,format:()=>format,
    selectObject:(_dc:unknown,obj:unknown)=>{
      calls.push(`select:${String(obj)}`);return 'previous';
    },
    deleteObject:(obj:unknown)=>calls.push(`delete:${String(obj)}`),
    deleteDC:(dc:unknown)=>calls.push(`delete-dc:${String(dc)}`)
  };
  expect(nativeCreateDibSurface(state,0,640,32,host)).toBe('memory-dc');
  expect(calls).toEqual([
    'format-screen','caps','format-release',
    'screen','compatible','stretch','release-screen',
    'dib','select:bitmap'
  ]);
  expect(state.flip[0]).toBe(1);
  expect(state.heights[0]).toBe(-640);
  calls.length=0;
  nativeDestroyDibSurface(state,0,host);
  expect(calls).toEqual([
    'select:previous','delete:bitmap','delete-dc:memory-dc'
  ]);
});

it('keeps 0x47EE63 direction state when compatible DC creation fails',()=>{
  const state={flip:[0],heights:[0],surfaces:[{}]};
  const host={
    gdi:()=>({
      setDibColorTable:()=>{},
      createDibSection:()=>{throw new Error('must not create');},
      getObjectDword:()=>0,bitBlt:()=>{},
      acquireScreenDC:()=> 'screen',createCompatibleDC:()=>0,
      setStretchBltMode:()=>{},releaseScreenDC:()=>{}
    }),
    format:()=>({
      acquireScreenDC:()=> 'screen',probeDeviceCaps:(index:number)=>{
        expect(index).toBe(0x0c);
      },releaseScreenDC:()=>{}
    }),
    selectObject:()=>undefined,
    deleteObject:()=>{},deleteDC:()=>{}
  };
  expect(nativeCreateDibSurface(state,0,10,2,host as any)).toBe(0);
  expect(state.flip[0]).toBe(1);
  expect(state.heights[0]).toBe(-10);
});

it('corrects palette bytes and clips 0x47C966 indexed blits',()=>{
  const calls:string[]=[];
  const entries=new Uint8Array(0x400);
  entries.set([10,20,30,40,50,60,70,80],0);
  const gdi={
    setDibColorTable:(
      dc:unknown,start:number,count:number,colors:Uint8Array
    )=>calls.push(`colors:${String(dc)}:${start}:${count}:${colors.slice(0,4).join(',')}`),
    createDibSection:()=>{},
    getObjectDword:()=>0,
    bitBlt:(
      dest:unknown,x:number,y:number,width:number,height:number,
      source:unknown
    )=>calls.push(`blit:${String(dest)}:${x}:${y}:${width}:${height}:${String(source)}`),
    acquireScreenDC:()=>undefined,createCompatibleDC:()=>undefined,
    setStretchBltMode:()=>{},releaseScreenDC:()=>{}
  };
  const state={
    enabled:true,paletteInitialized:false,palette:'palette',
    windows:['window'],contexts:['surface'],widths:[100],heights:[80],
    paletteEntries:new Uint8Array(0x400)
  };
  nativeBlitIndexedSurfaceToWindow(state,0,10,20,120,90,{
    gdi:()=>gdi,
    getPaletteEntries:(_palette,start,count,output)=>{
      calls.push(`entries:${start}:${count}`);output.set(entries);
    },
    getDC:(window)=>{calls.push(`dc:${String(window)}`);return 'window-dc';},
    releaseDC:(window,dc)=>calls.push(`release:${String(window)}:${String(dc)}`),
    selectPalette:()=>calls.push('select-palette'),
    realizePalette:()=>calls.push('realize')
  });
  expect(calls).toEqual([
    'entries:0:256',
    'colors:surface:0:256:30,20,10,0',
    'dc:window','select-palette','realize',
    'blit:window-dc:10:20:100:80:surface',
    'release:window:window-dc'
  ]);
});

it('initializes the 0x47CB16 graphics globals in native order',()=>{
  const calls:unknown[][]=[];
  const state={
    currentWindow:'main',
    dib:{flip:[0],heights:[0],surfaces:[{}]},
    resourceWidths:[640],
    resourceHeights:[32],
    surfaceBitmapHandles:[0xaa],
    surfaceOffsets:[9],
    surfaceContexts:[0] as unknown[],
    bitmapObject:0,
    paletteBytes:new Uint8Array(1024),
    font:0,
    uiGlobals:new Uint8Array(0x30),
    scratchBits:new Uint8Array(0x40).fill(9),
    bitmapDC:0,
    dibBitmap:0,
    oldBitmap:0,
    mapMode:0,
    oldFont:0,
    textMetrics:new Uint8Array(0x40),
    versionInfo:new Uint8Array(0x94),
    platformFlag:0,
    currentSurface:9
  };
  const gdi={
    setDibColorTable:(
      dc:unknown,start:number,count:number,colors:Uint8Array
    )=>calls.push(['palette',dc,start,count,colors]),
    createDibSection:(
      _dc:unknown,_info:unknown,bits:{value?:unknown;handle?:unknown}
    )=>{
      bits.value='bits';
      bits.handle=0xbb;
    },
    getObjectDword:(handle:unknown,size:number,offset:number)=>{
      calls.push(['object',handle,size,offset]);
      return 0x123;
    },
    bitBlt:()=>{},
    acquireScreenDC:()=> 'screen',
    createCompatibleDC:()=>{
      calls.push(['createDC']);
      return 'surface-dc';
    },
    setStretchBltMode:()=>{},
    releaseScreenDC:()=>{}
  };
  const host:NativeGraphicsBootstrapHost={
    gdi:()=>gdi,
    format:()=>({
      acquireScreenDC:()=> 'screen',
      probeDeviceCaps:()=>{},
      releaseScreenDC:()=>{}
    }),
    selectObject:(dc,object)=>{
      calls.push(['select',dc,object]);
      return 1;
    },
    deleteObject:()=>{},
    deleteDC:()=>{},
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      if(address==='CreateFontA')return 0x400;
      if(address==='GetDC')return 0x500;
      if(address==='CreateCompatibleDC')return 0x501;
      if(address==='CreateDIBitmap')return 0x502;
      if(address==='SelectObject')return 0x503;
      if(address==='SetMapMode')return 2;
      if(address==='GetTextMetricsA'){
        (args[1] as Uint8Array).fill(7,0,4);
      }
      return 0;
    },
    fillVersionInfo:info=>{
      new DataView(info.buffer).setUint32(0x10,1,true);
    }
  };
  expect(nativeInitializeGraphicsGlobals47cb16(state,host)).toBe(0);
  expect(state).toMatchObject({
    surfaceContexts:['surface-dc'],
    bitmapObject:0x123,
    font:0x400,
    bitmapDC:0x501,
    dibBitmap:0x502,
    oldBitmap:0x503,
    mapMode:2,
    oldFont:0x503,
    platformFlag:1,
    currentSurface:0
  });
  expect([...state.textMetrics.slice(0,4)]).toEqual([7,7,7,7]);
  expect(state.scratchBits.every(value=>value===0)).toBe(true);
  expect([...state.uiGlobals.slice(0x2c,0x2f)]).toEqual([0xff,0xff,0xff]);
  const header=new DataView(state.uiGlobals.buffer);
  expect([
    header.getUint32(0,true),header.getUint32(4,true),
    header.getUint32(8,true),header.getUint16(0x0c,true),
    header.getUint16(0x0e,true)
  ]).toEqual([0x28,0x20,0x10,1,1]);
  expect(calls.filter(([kind])=>kind==='object')).toEqual([
    ['object',0xaa,0x18,20]
  ]);
  expect(calls.filter(([kind])=>kind==='palette')).toEqual([
    ['palette','surface-dc',0,0x100,state.paletteBytes]
  ]);
  expect(calls.slice(-5).map(([address])=>address)).toEqual([
    'SelectObject','SetMapMode','SelectObject','GetTextMetricsA','ReleaseDC'
  ]);
});
