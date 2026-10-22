import {expect,it} from 'vitest';
import {
  nativeHitTestSettingsRows,nativePressSettingsRow,
  nativeReleaseSettingsRow,nativeRenderSettingsPage,
  nativeRenderSettingsRow,nativeUpdateSettingsHover
} from '../../src/native/functions/settingsMouse';

const rows=[
  {left:10,top:10,right:30,bottom:20},
  {left:10,top:20,right:30,bottom:30}
];

it('hit-tests the two 0x45DF3C settings rows',()=>{
  expect(nativeHitTestSettingsRows({x:10,y:10},rows)).toBe(0);
  expect(nativeHitTestSettingsRows({x:29,y:29},rows)).toBe(1);
  expect(nativeHitTestSettingsRows({x:30,y:20},rows)).toBe(0xff);
});

it('captures 0x45DFA6 pressed settings rows',()=>{
  const record={bytes:new Uint8Array(0x108)};
  const calls:string[]=[];
  const host={
    getCapture:()=>undefined,
    settingsWindow:()=> 'settings',
    setCapture:(window:unknown)=>calls.push(`capture:${String(window)}`),
    releaseCapture:()=>{},
    updateBold:()=>calls.push('bold'),
    render:()=>calls.push('render')
  };
  expect(nativePressSettingsRow(record,{x:20,y:25},rows,host)).toBe(1);
  expect(record.bytes[0x104]).toBe(1);
  expect(calls).toEqual(['capture:settings','bold','render']);
  calls.length=0;
  expect(nativePressSettingsRow(record,{x:40,y:25},rows,host)).toBe(0xff);
  expect(calls).toEqual([]);
});

it('updates 0x45E002 hover only while the settings window is captured',()=>{
  const record={bytes:new Uint8Array(0x108)};
  record.bytes[0x104]=1;
  const calls:string[]=[];
  const host={
    getCapture:()=> 'settings',
    settingsWindow:()=> 'settings',
    setCapture:()=>{},
    releaseCapture:()=>{},
    updateBold:()=>{},
    render:()=>calls.push('render')
  };
  expect(nativeUpdateSettingsHover(record,{x:20,y:15},rows,host)).toBe(0);
  expect(record.bytes[0x104]).toBe(0);
  expect(calls).toEqual(['render']);
  host.getCapture=()=> 'other';
  expect(nativeUpdateSettingsHover(record,{x:20,y:15},rows,host)).toBe(0xff);
  expect(calls).toEqual(['render','render']);
});

it('releases 0x45E063 selection with native speed-cycle order',()=>{
  const record={bytes:new Uint8Array(0x108)};
  record.bytes[0x104]=1;
  const calls:string[]=[];
  const host={
    getCapture:()=> 'settings',
    settingsWindow:()=> 'settings',
    setCapture:()=>{},
    releaseCapture:()=>calls.push('release'),
    updateBold:()=>{},
    render:()=>calls.push('render'),
    currentSpeed:()=>3,
    setCurrentSpeed:(value:number)=>calls.push(`current:${value}`),
    setSecondarySpeed:(value:number)=>calls.push(`secondary:${value}`),
    speedValue:(row:number)=>row===1?7:5,
    applySpeed:(value:number)=>calls.push(`apply:${value}`),
    refreshList:()=>calls.push('refresh')
  };
  expect(nativeReleaseSettingsRow(record,{x:20,y:25},rows,host)).toBe(1);
  expect(record.bytes[0x104]).toBe(0xff);
  expect(calls).toEqual([
    'release','current:4','secondary:4',
    'current:7','apply:7','refresh','render'
  ]);
});

it('renders one 0x45E158 speed row with swapped 0x58x10 buffers',()=>{
  const calls:string[]=[];
  nativeRenderSettingsRow(0,Uint8Array.from([65,0]),0x12,true,{
    rowRect:()=>({left:8,top:10,right:96,bottom:26}),
    lockGraphics:()=>{
      calls.push('lock');return 'lock';
    },
    restoreGraphicsLock:()=>calls.push('restore'),
    allocateBuffer:(width:number,height:number)=>{
      calls.push(`alloc:${width}:${height}`);return calls.length;
    },
    releaseBuffer:buffer=>calls.push(`free:${String(buffer)}`),
    renderPattern:(_row:number,x:number,y:number,destination:unknown)=>
      calls.push(`pattern:${x}:${y}:${String(destination)}`),
    blit:(_destination:unknown,x:number,y:number,width:number,height:number,source:unknown)=>
      calls.push(`blit:${x}:${y}:${width}:${height}:${String(source)}`),
    setDrawingParameters:(value:number,first:number,second:number)=>
      calls.push(`params:${value}:${first}:${second}`),
    setInk:ink=>calls.push(`ink:${ink}`),
    moveText:(x,y)=>calls.push(`move:${x}:${y}`),
    drawText:text=>calls.push(`text:${String.fromCharCode(text[0]!)}`)
  });
  expect(calls).toEqual([
    'lock','alloc:88:16','alloc:88:16','restore',
    'pattern:0:0:2','pattern:2:4:3','blit:8:10:88:16:3',
    'params:0:31:0','ink:18','move:1:10','text:A','ink:18',
    'pattern:0:0:3','blit:8:10:88:16:2','blit:10:14:88:16:3',
    'free:2','free:3'
  ]);
});

it('renders 0x45E3F9 page rows in current/non-current order',()=>{
  const calls:string[]=[];
  const record={bytes:new Uint8Array(0x108)};
  record.bytes[0x104]=1;
  nativeRenderSettingsPage(record,{
    rowRect:(row:number)=>({left:8,top:10+row*20,right:96,bottom:26+row*20}),
    lockGraphics:()=> 'lock',
    restoreGraphicsLock:()=>{},
    allocateBuffer:()=>1,
    releaseBuffer:()=>{},
    renderPattern:()=>{},
    blit:()=>{},
    setDrawingParameters:()=>{},
    setInk:(ink:number)=>calls.push(`ink:${ink}`),
    moveText:()=>{},
    drawText:()=>{},
    selectSurface:(index:number)=>calls.push(`surface:${index}`),
    beginDrawing:()=>calls.push('begin'),
    endDrawing:()=>calls.push('end'),
    blitPage:(_destination:unknown,x:number,y:number,width:number,height:number)=>
      calls.push(`page:${x}:${y}:${width}:${height}`),
    currentSpeed:()=>4,
    rowSpeedValue:(row:number)=>row===0?2:4,
    rowText:(row:number)=>Uint8Array.from([65+row,0])
  });
  expect(calls).toEqual([
    'surface:7','begin','page:300:244:90:42','page:300:244:90:42',
    'ink:31','ink:18','ink:24','ink:18','ink:18','ink:18',
    'end','surface:0'
  ]);
});
