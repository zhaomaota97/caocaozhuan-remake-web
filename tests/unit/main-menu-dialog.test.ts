import {expect,it} from 'vitest';
import {
  nativeMainMenuDialogProc,nativeOpenStartupLoadMenu,
  nativeOpenStartupSaveMenu,type NativeMainMenuDialogHost,
  type NativeStartupSaveLoadHost
} from '../../src/native/functions/mainMenuDialog';

function fixture(){
  const calls:string[]=[];
  const host:NativeMainMenuDialogHost={
    drawing:{
      systemColor:index=>index,
      drawBackground:()=>calls.push('background'),
      drawFrame:()=>calls.push('frame'),
      drawFrameExtra:()=>calls.push('frame-extra'),
      drawPanel:()=>calls.push('panel')
    },
    temporary:{
      setParent:(window,parent)=>calls.push(`parent:${window}:${parent}`),
      selectSurface:index=>calls.push(`surface:${index}`),
      setMode:mode=>calls.push(`mode:${mode}`),
      drawPanel:(x,y)=>calls.push(`temporary:${x}:${y}`)
    },
    getControl:()=> 'control',
    sendMessage:()=>0,
    endDialog:(window,result)=>calls.push(`end:${window}:${result}`),
    mainWindow:()=> 'main',
    mapNameWindow:()=> 'map',
    turnNameWindow:()=> 'turn',
    smallMapWindow:()=> 'small',
    invalidate:window=>calls.push(`invalidate:${window}`),
    update:window=>calls.push(`update:${window}`)
  };
  return{calls,host,selection:{value:0xff}};
}

it('maps the four 0x41C069 menu commands in native order',()=>{
  for(const [command,value,result] of [
    [0x403,0,0],[0x404,1,0],[0x422,2,0],[0x423,3,1]
  ] as const){
    const {host,selection}=fixture();
    expect(nativeMainMenuDialogProc(
      'dialog',0x111,command,0,selection,host
    )).toBe(result);
    expect(selection.value).toBe(value);
  }
});

it('dispatches 0x41C069 paint and redraw messages once',()=>{
  const {calls,host,selection}=fixture();
  expect(nativeMainMenuDialogProc(
    'dialog',0x110,0,0,selection,host
  )).toBe(1);
  nativeMainMenuDialogProc('dialog',0x2b,0,'draw',selection,host);
  nativeMainMenuDialogProc('dialog',0x135,1,'window',selection,host);
  nativeMainMenuDialogProc('dialog',0x136,1,'window',selection,host);
  nativeMainMenuDialogProc('dialog',0x138,1,'window',selection,host);
  nativeMainMenuDialogProc('dialog',0x30f,0,0,selection,host);
  nativeMainMenuDialogProc('dialog',0x311,0,0,selection,host);
  expect(calls).toEqual([
    'panel','frame-extra','background','frame',
    'parent:temporary:dialog','surface:21','mode:7','temporary:0:0',
    'parent:temporary:main','surface:0',
    'invalidate:dialog','update:dialog'
  ]);
});

it('opens the 0x41A347/41A466 save-load menus and tears down the object',()=>{
  const calls:string[]=[];
  const host:NativeStartupSaveLoadHost={
    initializeControlExtension:()=>calls.push('extension'),
    setVtable:(_state,address)=>calls.push(`vtable:${address.toString(16)}`),
    releaseExtra:()=>calls.push('extra'),
    destroyExtension:()=>calls.push('destroy-extension'),
    remove:()=>calls.push('remove'),
    setWindowProc:()=>calls.push('proc'),
    releaseRegistry:()=>calls.push('registry'),
    parentWindow:()=> 'parent',
    dialogBox:(resource,parent)=>{
      calls.push(`dialog:${resource}:${parent}`);return 3;
    }
  };
  const state={bytes:new Uint8Array(0x80)};
  expect(nativeOpenStartupLoadMenu(state,host)).toBe(true);
  expect(nativeOpenStartupSaveMenu(state,host)).toBe(true);
  expect(calls.filter(value=>value.startsWith('dialog:'))).toEqual([
    'dialog:337:parent','dialog:338:parent'
  ]);
  expect(calls).toContain('vtable:486f20');

  state.bytes[0x78]=1;calls.length=0;
  expect(nativeOpenStartupLoadMenu(state,host)).toBe(false);
  expect(calls).toEqual([]);
});
