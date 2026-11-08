import {expect,it} from 'vitest';
import {
  nativeMainMenuDialogProc,nativeOpenStartupLoadMenu,
  nativeOpenStartupSaveMenu,type NativeMainMenuDialogHost,
  type NativeStartupSaveLoadHost,nativeCloseStartupDialogs,
  nativeOpenStartupLoadWithRuntimeState,nativeRunStartupController,
  nativeHideStartupMenuWindows
} from '../../src/native/functions/mainMenuDialog';
import {NativeMusicState} from '../../src/native/functions/sound';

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

it('hides the three 0x47C0E9 startup windows in native order',()=>{
  const calls:string[]=[];
  const visible=new Set([0x004b5fdc,0x004b5fd8,0x004b7508]);
  nativeHideStartupMenuWindows({
    isVisible:window=>visible.has(window),
    hide:window=>calls.push(`hide:${window.toString(16)}`),
    sendMessage:(window,message,wParam,lParam)=>
      calls.push(
        `send:${window.toString(16)}:${message}:${wParam}:${lParam}`
      )
  });
  expect(calls).toEqual([
    'hide:4b5fdc','send:4b5fd8:273:40125:0','hide:4b7508'
  ]);
  visible.delete(0x004b5fd8);
  calls.length=0;
  nativeHideStartupMenuWindows({
    isVisible:window=>visible.has(window),
    hide:window=>calls.push(`hide:${window.toString(16)}`),
    sendMessage:()=>{throw new Error('hidden window must not receive command');}
  });
  expect(calls).toEqual(['hide:4b5fdc','hide:4b7508']);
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

it('applies the 0x41A3F9 runtime branches after a successful load',()=>{
  const events:string[]=[];
  const base={
    initializeControlExtension:()=>{},
    setVtable:()=>{},
    releaseExtra:()=>{},
    destroyExtension:()=>{},
    remove:()=>{},
    setWindowProc:()=>0,
    releaseRegistry:()=>{},
    parentWindow:()=> 'parent',
    dialogBox:()=>2,
    toolbar:{send:(window:number,message:number,id:number,value:number):void=>{
      events.push(`toolbar:${window}:${message}:${id}:${value}`);
    }},
    menu:{
      setEnabled:(group:number,item:number,enabled:boolean)=>
        events.push(`menu:${group}:${item}:${enabled}`),
      refresh:()=>events.push('refresh')
    },
    restoreRuntimeModeTwoPresentation:()=>events.push('restore-runtime-two')
  };
  const menuState={bytes:new Uint8Array(0x80)};
  const runtimeMode={bytes:Uint8Array.of(2)};
  const configRecord={bytes:new Uint8Array(0x20)};
  configRecord.bytes[0x10]=0xff;
  const dialogHandles={bytes:new Uint8Array(0x20)};
  new DataView(dialogHandles.bytes.buffer).setUint32(0,0x11,true);
  new DataView(dialogHandles.bytes.buffer).setUint32(4,0x22,true);
  const host={
    ...base,runtimeMode,configRecord,dialogHandles,
    endDialog:(window:number,result:number)=>
      events.push(`end-dialog:${window}:${result}`)
  };
  expect(nativeOpenStartupLoadWithRuntimeState(menuState,host)).toBe(true);
  expect(events).toContain('restore-runtime-two');
  expect(events).toContain('end-dialog:17:0');
  expect(events).toContain('end-dialog:34:0');
  expect(configRecord.bytes[0x10]).toBe(0xff);
  expect(dialogHandles.bytes[0x10]).toBe(0x0f);
  expect([...dialogHandles.bytes.slice(0,0x10)])
    .toEqual(new Array(16).fill(0));

  runtimeMode.bytes[0]=3;events.length=0;
  expect(nativeOpenStartupLoadWithRuntimeState(menuState,host)).toBe(true);
  expect(configRecord.bytes[1]).toBe(5);
  expect(events).not.toContain('restore-runtime-two');

  const handles={bytes:new Uint8Array(0x10)};
  nativeCloseStartupDialogs(handles,{
    endDialog:(window,result)=>events.push(`zero-close:${window}:${result}`)
  });
  expect(events.at(-1)).toBe('zero-close:0:0');
});

it('runs the 0x41BF67 startup menu loop in native order',()=>{
  const events:string[]=[];const choices=[1,2,0];let index=0;
  const dataInitialization={
    scratchBuffer:new Uint8Array(0x4000),
    logoMode:{value:0},
    logoBuffer:{bytes:new Uint8Array(0x80)},
    load:()=>undefined,
    closeHandle:()=>true,
    characterRecord:()=>({bytes:new Uint8Array(0x48)}),
    itemRecord:()=>({bytes:new Uint8Array(0x19)}),
    classGrowthRecord:()=>({bytes:new Uint8Array(0x1b)}),
    equipmentRecord:()=>({bytes:new Uint8Array(0x3c)}),
    itemDescriptorRecord:()=>({bytes:new Uint8Array(0x28)}),
    effectRecord:()=>({bytes:new Uint8Array(0x46)}),
    loadDataEntry:()=>new Uint8Array(4760),
    loadSvcmn:()=>new Uint8Array(0x6c),
    writeSvcmn:()=>{}
  };
  const saveLoad={
    initializeControlExtension:()=>{},
    setVtable:()=>{},releaseExtra:()=>{},destroyExtension:()=>{},
    remove:()=>{},setWindowProc:()=>0,releaseRegistry:()=>{},
    parentWindow:()=> 'parent',
    dialogBox:()=>{events.push('load');return 3;}
  };
  const music=new NativeMusicState({
    available:()=>true,isPlaying:()=>false,
    stopMusic:()=>{},playTrack:(track,mode)=>{
      events.push(`music:${track}:${mode}`);return true;
    }
  },{bytes:Uint8Array.of(0,0x20,0,0,0xff)});
  const host={
    dataInitialization,
    commonRecord:{bytes:new Uint8Array(0x2a8)},
    slotHeaderBuffer:new Uint8Array(0x16),
    startupMenuState:{bytes:new Uint8Array(0x80)},
    music,saveLoad,
    settings:{openEnvironmentSettingsDialog:()=>events.push('settings')},
    startupResourceView:{limit:0x100,basePointer:0x123400,mode:4},
    startupResourcePointer:0,
    runStartupMenu:()=>events.push('menu'),
    menuSelection:()=>choices[index++]??3,
    checkStartupResult:()=>true,
    reportStartupFailure:()=>events.push('failure'),
    cleanupStartupWindows:()=>events.push('cleanup'),
    refreshStartupState:()=>events.push('refresh'),
    clearStartupSaveId:()=>events.push('clear')
  };
  expect(nativeRunStartupController(host as any)).toBe(0);
  expect(events).toEqual([
    'music:18:1','menu','load','menu','settings','menu','refresh','clear'
  ]);
  expect(host.startupResourcePointer).toBe(0x123400);
  expect(host.commonRecord.bytes[0]|(host.commonRecord.bytes[1]<<8)).toBe(0xf800);
  expect(host.slotHeaderBuffer.every(value=>value===0)).toBe(true);
});

it('preserves the 0x41BF67 cancel and failed-result exits',()=>{
  const events:string[]=[];
  const base={
    dataInitialization:{
      scratchBuffer:new Uint8Array(0x4000),logoMode:{value:0},
      logoBuffer:{bytes:new Uint8Array(0x80)},load:()=>undefined,
      closeHandle:()=>true,characterRecord:()=>({bytes:new Uint8Array(0x48)}),
      itemRecord:()=>({bytes:new Uint8Array(0x19)}),
      classGrowthRecord:()=>({bytes:new Uint8Array(0x1b)}),
      equipmentRecord:()=>({bytes:new Uint8Array(0x3c)}),
      itemDescriptorRecord:()=>({bytes:new Uint8Array(0x28)}),
      effectRecord:()=>({bytes:new Uint8Array(0x46)}),
      loadDataEntry:()=>new Uint8Array(4760),
      loadSvcmn:()=>new Uint8Array(0x6c),writeSvcmn:()=>{}
    },
    commonRecord:{bytes:new Uint8Array(0x2a8)},
    slotHeaderBuffer:new Uint8Array(0x16),
    startupMenuState:{bytes:new Uint8Array(0x80)},
    music:new NativeMusicState({
      available:()=>true,isPlaying:()=>false,stopMusic:()=>{},
      playTrack:()=>true
    },{bytes:Uint8Array.of(0,0x20,0,0,0xff)}),
    saveLoad:{} as NativeStartupSaveLoadHost,
    settings:{openEnvironmentSettingsDialog:()=>{}},
    startupResourceView:{limit:0x100,basePointer:0x200000,mode:1},
    startupResourcePointer:0,
    runStartupMenu:()=>events.push('menu'),
    checkStartupResult:()=>false,
    reportStartupFailure:()=>events.push('failure'),
    cleanupStartupWindows:()=>events.push('cleanup'),
    refreshStartupState:()=>events.push('refresh'),
    clearStartupSaveId:()=>events.push('clear')
  };
  expect(nativeRunStartupController({
    ...base,menuSelection:()=>3
  } as never)).toBe(-1);
  expect(events).toEqual(['menu']);

  events.length=0;
  expect(nativeRunStartupController({
    ...base,menuSelection:()=>0
  } as never)).toBe(-1);
  expect(events).toEqual(['menu','failure','cleanup']);
});
