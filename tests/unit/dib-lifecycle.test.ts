import {expect,it} from 'vitest';
import {
  nativeBlitIndexedSurfaceToWindow,nativeCreateDibSurface,
  nativeDestroyDibSurface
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
