import {expect,it} from 'vitest';
import {
  nativeHitTestSettingsRows,nativePressSettingsRow,
  nativeReleaseSettingsRow,nativeUpdateSettingsHover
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
