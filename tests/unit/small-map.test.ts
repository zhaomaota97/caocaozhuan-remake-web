import {describe,expect,it} from 'vitest';
import {
  nativeBeginSmallMapDrag,
  nativeEndSmallMapDrag,
  nativeHideSmallMapWindows,
  nativeInitializeSmallMapDrag,
  nativeInitializeSmallMapWindow,
  nativeMoveSmallMapDrag,
  nativePaintSmallMapUnits,nativeUpdateSmallMapViewport,
  nativeRenderSmallMap,nativeResetSmallMapDrag,nativeWorkAreaClientSize,
  type NativeSmallMapViewportState
} from '../../src/native/functions/smallMap';

describe('native battle small map',()=>{
  it('resets 0x460D59 bounds, origin cell and viewport extents',()=>{
    const configuration={bytes:new Uint8Array(0x51c)};
    const view={bytes:new Uint8Array(0x3c)};
    const state:{bytes:Uint8Array}={bytes:new Uint8Array(0x50)};
    const setDword=(bytes:Uint8Array,offset:number,value:number)=>
      new DataView(bytes.buffer).setUint32(offset,value,true);
    setDword(configuration.bytes,0x508,5);
    setDword(configuration.bytes,0x50c,10);
    setDword(configuration.bytes,0x510,100);
    setDword(configuration.bytes,0x514,80);
    setDword(view.bytes,0x34,480);
    setDword(view.bytes,0x38,240);
    setDword(state.bytes,0,1);
    setDword(state.bytes,0x10,99);
    nativeResetSmallMapDrag(state,configuration,{bytes:view.bytes});
    const read=(offset:number)=>
      new DataView(state.bytes.buffer).getUint32(offset,true);
    expect([0,8,0xc,0x10,0x14].map(read)).toEqual([0,0,0,0,0]);
    expect([0x28,0x2c,0x30,0x34].map(read)).toEqual([5,10,100,80]);
    expect([0x38,0x3c,0x40,0x44].map(read)).toEqual([10,100,80,0]);
    expect([0x48,0x4c,0x18,0x1c,0x20,0x24].map(read))
      .toEqual([95,70,5,0,64,29]);
  });

  it('constructs 0x461C20 with mode one before reset',()=>{
    const configuration={bytes:new Uint8Array(0x51c)};
    const view={bytes:new Uint8Array(0x3c)};
    const state={bytes:new Uint8Array(0x50)};
    const returned=nativeInitializeSmallMapDrag(state,configuration,view);
    const data=new DataView(state.bytes.buffer);
    expect(returned).toBe(state);
    expect(data.getUint32(4,true)).toBe(1);
    expect(data.getUint32(0,true)).toBe(0);
    expect(data.getUint32(0x20,true)).toBe(0xffffffff);
    expect(data.getUint32(0x24,true)).toBe(0xffffffff);
  });

  it('starts 0x460CB1 only inside the native drag bounds',()=>{
    const configuration={bytes:new Uint8Array(0x51c)};
    const view={bytes:new Uint8Array(0x3c)};
    const state={bytes:new Uint8Array(0x50)};
    const viewData=new DataView(view.bytes.buffer);
    viewData.setUint32(0x34,480,true);
    viewData.setUint32(0x38,240,true);
    const configurationData=new DataView(configuration.bytes.buffer);
    configurationData.setUint32(0x508,5,true);
    configurationData.setUint32(0x50c,10,true);
    configurationData.setUint32(0x510,100,true);
    configurationData.setUint32(0x514,80,true);
    const calls:string[]=[];
    nativeBeginSmallMapDrag(
      state,configuration,view,'map',(12<<16)|20,
      {setCapture:window=>calls.push(`capture:${String(window)}`)}
    );
    const data=new DataView(state.bytes.buffer);
    expect(calls).toEqual(['capture:map']);
    expect(data.getUint32(0,true)).toBe(1);
    expect(data.getUint32(8,true)).toBe(20);
    expect(data.getUint32(0xc,true)).toBe(12);
    nativeBeginSmallMapDrag(
      state,configuration,view,'map',(12<<16)|200,
      {setCapture:()=>calls.push('bad-capture')}
    );
    expect(calls).toEqual(['capture:map']);
    expect(data.getUint32(0,true)).toBe(0);
    expect(data.getUint32(0x10,true)).toBe(0);
  });

  it('moves 0x460EC2 frames and resets after leaving the bounds',()=>{
    const configuration={bytes:new Uint8Array(0x51c)};
    const view={bytes:new Uint8Array(0x3c)};
    const state={bytes:new Uint8Array(0x50)};
    const viewData=new DataView(view.bytes.buffer);
    viewData.setUint32(0x34,480,true);
    viewData.setUint32(0x38,240,true);
    const configData=new DataView(configuration.bytes.buffer);
    configData.setUint32(0x508,5,true);
    configData.setUint32(0x50c,10,true);
    configData.setUint32(0x510,100,true);
    configData.setUint32(0x514,80,true);
    nativeBeginSmallMapDrag(
      state,configuration,view,'map',(12<<16)|20,{setCapture:()=>{}}
    );
    const dragData=new DataView(state.bytes.buffer);
    expect([
      0,8,0xc,0x10,0x14,0x18,0x1c,0x20,0x24,0x28,0x2c,0x30,0x34,0x48,0x4c
    ].map(offset=>dragData.getUint32(offset,true))).toEqual([
      1,20,12,20,12,5,0,64,29,5,10,100,80,95,70
    ]);
    const calls:string[]=[];
    const host={
      releaseCapture:(window:unknown)=>calls.push(`release:${String(window)}`),
      eraseSelectionFrame:(left:number,top:number,right:number,bottom:number)=>
        calls.push(`erase:${left}:${top}:${right}:${bottom}`),
      drawSelectionFrame:(left:number,top:number,right:number,bottom:number)=>
        calls.push(`draw:${left}:${top}:${right}:${bottom}`),
      refresh:(mode:number)=>calls.push(`refresh:${mode}`)
    };
    nativeMoveSmallMapDrag(
      state,configuration,view,'map',(24<<16)|32,host
    );
    expect(calls).toEqual([
      'refresh:3','erase:10:100:80:0','draw:-31:-41:64:29','refresh:0'
    ]);
    expect(new DataView(state.bytes.buffer).getUint32(0,true)).toBe(1);
    calls.length=0;
    nativeMoveSmallMapDrag(
      state,configuration,view,'map',(24<<16)|200,host
    );
    expect(calls).toEqual([
      'refresh:3','erase:-31:-41:64:29',
      'draw:-31:-41:64:29','erase:-31:-41:64:29',
      'draw:10:100:80:0','release:map','refresh:0'
    ]);
    expect(new DataView(state.bytes.buffer).getUint32(0,true)).toBe(0);
  });

  it('commits 0x461157 pane bounds, view origin and release order',()=>{
    const configuration={bytes:new Uint8Array(0x51c)};
    const view={bytes:new Uint8Array(0x70)};
    const state={bytes:new Uint8Array(0x50)};
    const viewData=new DataView(view.bytes.buffer);
    viewData.setUint32(0x34,480,true);
    viewData.setUint32(0x38,240,true);
    const configData=new DataView(configuration.bytes.buffer);
    configData.setUint32(0x508,5,true);
    configData.setUint32(0x50c,10,true);
    configData.setUint32(0x510,100,true);
    configData.setUint32(0x514,80,true);
    nativeBeginSmallMapDrag(
      state,configuration,view,'map',(12<<16)|20,{setCapture:()=>{}}
    );
    const calls:string[]=[];
    nativeEndSmallMapDrag(state,configuration,view,'map',{
      setCapture:()=>{},
      releaseCapture:(window)=>calls.push(`release:${String(window)}`),
      refresh:(mode)=>calls.push(`refresh:${mode}`)
    });
    expect(calls).toEqual(['release:map','refresh:0']);
    expect(configData.getUint32(0x50c,true)).toBe(10);
    expect(configData.getUint32(0x510,true)).toBe(100);
    expect(configData.getUint32(0x514,true)).toBe(80);
    expect(configData.getUint32(0x518,true)).toBe(0);
    expect(viewData.getUint32(4,true)).toBe(40);
    expect(viewData.getUint32(8,true)).toBe(800);
    expect([...view.bytes.slice(0x54,0x56)]).toEqual([0xff,0xff]);
    expect(new DataView(state.bytes.buffer).getUint32(0,true)).toBe(0);
  });

  it('closes 0x4607FF slots through 0x14 and sends the slot-2 command',()=>{
    const windows=Array.from({length:0x15},(_,index)=>`window-${index}`);
    const calls:string[]=[];
    nativeHideSmallMapWindows({windows,commandWindow:'map-command'},{
      showWindow:(window,visible)=>
        calls.push(`show:${String(window)}:${visible}`),
      sendCommand:(window,message,wParam,lParam)=>
        calls.push(
          `send:${String(window)}:${message}:${wParam}:${lParam}`
        ),
      refresh:()=>calls.push('refresh')
    });
    expect(calls).toHaveLength(0x16);
    expect(calls[0]).toBe('show:window-0:false');
    expect(calls[1]).toBe('show:window-1:false');
    expect(calls[2]).toBe('send:map-command:273:40125:0');
    expect(calls[3]).toBe('show:window-3:false');
    expect(calls.at(-1)).toBe('refresh');
  });

  it('derives work-area client size with native menu and caption removal',()=>{
    const host={
      workArea:()=>({left:10,top:20,right:1546,bottom:920}),
      systemMetric:(index:number)=>index===0x0f?20:index===4?30:0
    };
    expect(nativeWorkAreaClientSize(host)).toEqual({
      width:1536,height:850
    });
    expect(nativeWorkAreaClientSize({
      workArea:()=>undefined,
      systemMetric:index=>index===0?1536:index===1?960:
        index===0x0f?20:index===4?30:0
    })).toEqual({width:1536,height:910});
  });

  it('initializes the docked small-map window and its resource',()=>{
    const bytes=new Uint8Array(0x3c);
    const data=new DataView(bytes.buffer);
    data.setUint32(0x14,960,true);
    data.setUint32(0x34,960,true);
    data.setUint32(0x38,1920,true);
    const state={x:7,y:8};
    const calls:string[]=[];
    const host={
      workArea:()=>({left:0,top:0,right:1000,bottom:900}),
      systemMetric:(index:number)=>index===0x0f?20:index===4?30:0,
      clientToScreen:(point:{x:number;y:number})=>{
        calls.push(`screen:${point.x}:${point.y}`);
        return {x:point.x+100,y:point.y+40};
      },
      smallMapStyle:()=>0x80000000,
      adjustWindowRect:(rect:{left:number;top:number;right:number;bottom:number})=>{
        calls.push(`adjust:${rect.right}:${rect.bottom}`);
        return {
          left:rect.left-3,top:rect.top-3,
          right:rect.right+3,bottom:rect.bottom+3
        };
      },
      moveWindow:(x:number,y:number,width:number,height:number)=>
        calls.push(`move:${x}:${y}:${width}:${height}`),
      smallMapClientHeight:()=>120,
      textMetricsHeight:()=>18,
      loadSmallMap:(index:number)=>calls.push(`load:${index}`)
    };
    expect(nativeInitializeSmallMapWindow(
      {bytes},7,state,host
    )).toEqual({left:874,top:40,right:1000,bottom:304});
    expect(state).toEqual({x:0,y:0});
    expect(calls).toEqual([
      'screen:960:0','adjust:119:239',
      'move:874:40:126:246',
      'move:874:40:126:264',
      'load:7'
    ]);
  });

  it('preserves the complete 0x44A88A render transaction order',()=>{
    const bytes=new Uint8Array(0x3c);
    const data=new DataView(bytes.buffer);
    data.setUint32(0x14,96,true);
    data.setUint32(0x18,48,true);
    data.setUint32(0x34,48,true);
    data.setUint32(0x38,144,true);
    const viewport:NativeSmallMapViewportState={
      visible:true,left:1,top:2,right:3,bottom:4
    };
    const calls:string[]=[];
    nativeRenderSmallMap({bytes},3,4,[],viewport,{
      selectSurface:index=>calls.push(`surface:${index}`),
      setRenderMode:mode=>calls.push(`mode:${mode}`),
      setInk:(mode,color,secondary)=>
        calls.push(`ink:${mode}:${color}:${secondary}`),
      beginLayer:()=>calls.push('begin'),
      drawMap:(x,y,width,height)=>
        calls.push(`map:${x}:${y}:${width}:${height}`),
      drawRectangle:()=>{},
      drawBorder:(left,top,right,bottom,operation)=>
        calls.push(`border:${left}:${top}:${right}:${bottom}:${operation}`),
      endLayer:()=>calls.push('end'),
      activateMainWindow:()=>calls.push('activate')
    });
    expect(calls).toEqual([
      'surface:3','mode:7','ink:0:18:0','begin',
      'map:3:4:6:18',
      'surface:3','mode:7','ink:4:31:0','surface:0',
      'surface:3','mode:7',
      'border:3:4:14:9:0',
      'surface:0',
      'surface:3','end','surface:0','ink:4:18:0','activate'
    ]);
    expect(viewport).toEqual({
      visible:true,left:3,top:4,right:14,bottom:9
    });
  });

  it('uses native palette indexes and inclusive 5x5/3x3 rectangles',()=>{
    const calls:string[]=[];
    nativePaintSmallMapUnits([
      {x:1,y:2,affiliation:0,flags:6,active:true},
      {x:3,y:4,affiliation:1,flags:0,active:true},
      {x:5,y:6,affiliation:2,flags:0,active:true},
      {x:7,y:8,affiliation:0,flags:6,active:false}
    ],10,20,{
      selectSurface:(index:number)=>calls.push(`surface:${index}`),
      setRenderMode:(mode:number)=>calls.push(`mode:${mode}`),
      setInk:(mode,color,secondary)=>
        calls.push(`ink:${mode}:${color}:${secondary}`),
      drawRectangle:(left,top,right,bottom,operation)=>
        calls.push(`rect:${left}:${top}:${right}:${bottom}:${operation}`)
    });
    expect(calls).toEqual([
      'surface:3','mode:7',
      'ink:4:42:0','rect:16:32:20:36:0',
      'ink:4:46:0','rect:17:33:19:35:0',
      'ink:4:173:0','rect:28:44:32:48:0',
      'ink:4:172:0','rect:40:56:44:60:0',
      'ink:4:31:0','surface:0'
    ]);
  });

  it('updates the viewport from camera and client dimensions',()=>{
    const bytes=new Uint8Array(0x1c);
    const data=new DataView(bytes.buffer);
    data.setUint32(0x04,96,true);
    data.setUint32(0x08,48,true);
    data.setUint32(0x14,960,true);
    data.setUint32(0x18,480,true);
    const state:NativeSmallMapViewportState={
      visible:false,left:0,top:0,right:0,bottom:0
    };
    const calls:string[]=[];
    const host={
      selectSurface:(index:number)=>calls.push(`surface:${index}`),
      setRenderMode:(mode:number)=>calls.push(`mode:${mode}`),
      drawBorder:(left:number,top:number,right:number,bottom:number,operation:number)=>{
        calls.push(`border:${left}:${top}:${right}:${bottom}:${operation}`);
      }
    };
    nativeUpdateSmallMapViewport({bytes},3,3,state,host);
    expect(state).toEqual({
      visible:true,left:15,top:9,right:134,bottom:68
    });
    data.setUint32(0x04,0,true);
    data.setUint32(0x08,0,true);
    nativeUpdateSmallMapViewport({bytes},3,3,state,host);
    expect(calls).toEqual([
      'surface:3','mode:7',
      'border:15:9:134:68:0',
      'surface:0',
      'surface:3','mode:7',
      'border:15:9:134:68:1',
      'border:3:3:122:62:0',
      'surface:0'
    ]);
  });
});
