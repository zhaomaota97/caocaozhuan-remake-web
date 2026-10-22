import {expect,it} from 'vitest';
import {
  nativeDispatchMenuObjectMessage,nativeMenuDialogWindowProc,
  nativeOpenItemMenuDialog,nativeOpenMenuDialog,
  nativeOpenSaveLoadDialog,nativeOpenStrategyMenuDialog,
  nativePositionMenuPopup,
  nativeCreateMenuDialog,nativeDestroyMenuFlashDialog,
  nativeInitializeMenuFlashDialog,nativeMenuFlashDialogProc,
  nativeReleaseMenuController,nativeRestoreMenuCompanion,
  nativeActivateMenuDialog,nativeCenterMenuDialog,
  nativeDispatchMenuButton,nativeLookupMenuController,
  nativeCloseMenuDialog,nativeFormatMenuItemQuantity,
  nativeInitializeMenuNumeric,nativeRenderMenuFormat,
  nativeRenderMenuLines,
  nativeDispatchMenuMainFlow,
  type NativeMenuController,
  type NativeMenuObjectHost
} from '../../src/native/functions/menuDialog';

it('preserves native menu flash dialog lifecycle calls',()=>{
  const controller:NativeMenuController={bytes:new Uint8Array(0x30)};
  const calls:string[]=[];
  const createHost={
    createDialog:(resource:number,parent:unknown,value:NativeMenuController)=>{
      calls.push(`create:${resource}:${String(parent)}:${value.bytes.length}`);
      return 'dialog';
    }
  };
  expect(nativeCreateMenuDialog(controller,'parent',createHost)).toBe('dialog');
  expect(nativeInitializeMenuFlashDialog(
    controller,'parent',0x1234,createHost
  )).toBe('dialog');
  expect(new DataView(controller.bytes.buffer).getUint32(0x24,true))
    .toBe(0x1234);
  expect(calls).toEqual([
    'create:345:parent:48','create:345:parent:48'
  ]);

  new DataView(controller.bytes.buffer).setUint32(4,0x5678,true);
  const state:{controller:unknown|undefined}={controller:undefined};
  const flashHost={
    attachController:(value:unknown)=>calls.push(`attach:${String(value)}`),
    close:(
      _controller:unknown,_window:unknown,message:number,
      wParam:number,lParam:number
    )=>
      calls.push(`close:${message}:${wParam}:${lParam}`),
    dispatch:()=>{calls.push('dispatch');return 9;}
  };
  expect(nativeMenuFlashDialogProc(
    state,'dialog',0x110,1,2,flashHost
  )).toBe(9);
  expect(nativeMenuFlashDialogProc(
    state,'dialog',2,3,4,flashHost
  )).toBe(0);
  expect(calls.slice(-4)).toEqual([
    'attach:dialog','dispatch','close:2:3:4','attach:undefined'
  ]);
});

it('preserves native menu dialog teardown and companion restoration',()=>{
  const controller:NativeMenuController={bytes:new Uint8Array(0x30)};
  new DataView(controller.bytes.buffer).setUint32(4,0x5678,true);
  const calls:string[]=[];
  const host={
    parentWindow:(window:unknown)=>{calls.push(`parent:${window}`);return 'main';},
    activateWindow:(window:unknown)=>calls.push(`active:${window}`),
    destroyWindow:(window:unknown)=>calls.push(`destroy:${window}`),
    destroyController:(_controller:NativeMenuController,value:number)=>
      calls.push(`controller:${value}`),
    hideWindow:(window:unknown)=>calls.push(`hide:${window}`),
    setParent:(window:unknown,parent:unknown)=>
      calls.push(`set-parent:${window}:${parent}`),
    finish:()=>calls.push('finish')
  };
  nativeDestroyMenuFlashDialog(controller,host);
  nativeReleaseMenuController(controller,host);
  nativeRestoreMenuCompanion(
    controller,'companion','main',host
  );
  expect(calls).toEqual([
    'parent:22136','active:main','destroy:22136',
    'controller:22136','hide:companion',
    'set-parent:companion:main','finish'
  ]);
  expect(new DataView(controller.bytes.buffer).getUint32(4,true)).toBe(0);
});

it('preserves native menu lookup, button dispatch and activation',()=>{
  const calls:string[]=[];
  expect(nativeLookupMenuController(false,7,{
    lookup:()=>99
  })).toBe(0);
  expect(nativeLookupMenuController(true,7,{
    lookup:window=>{calls.push(`lookup:${window}`);return 99;}
  })).toBe(99);
  nativeDispatchMenuButton(0x111,1,{
    invokePrimary:()=>calls.push('primary'),
    dispatchBase:()=>calls.push('base')
  });
  nativeDispatchMenuButton(0x111,2,{
    invokePrimary:()=>calls.push('unexpected'),
    dispatchBase:()=>calls.push('base2')
  });
  const controller:NativeMenuController={bytes:new Uint8Array(0x40)};
  nativeActivateMenuDialog(controller,{
    invokeMode10:()=>calls.push('mode10')
  });
  expect(calls).toEqual(['lookup:7','primary','base','base2','mode10']);
  expect(new DataView(controller.bytes.buffer).getUint32(0x38,true)).toBe(1);
});

it('centers 0x46DB60 menus and clamps below the native anchor',()=>{
  const controller:NativeMenuController={bytes:new Uint8Array(0x40)};
  new DataView(controller.bytes.buffer).setUint32(4,0x55,true);
  const calls:string[]=[];
  nativeCenterMenuDialog(controller,0x44,{
    windowRect:window=>window===0x44
      ?{left:0,top:0,right:100,bottom:80}
      :{left:0,top:0,right:20,bottom:10},
    menuAnchorRect:()=>({left:0,top:0,right:50,bottom:90}),
    setWindowPosition:(window,x,y,flags)=>
      calls.push(`${window}:${x}:${y}:${flags}`)
  });
  expect(calls).toEqual(['85:40:90:5']);
});

it('preserves numeric, close and format menu branches',()=>{
  const controller:NativeMenuController={bytes:new Uint8Array(0x50)};
  new DataView(controller.bytes.buffer).setUint32(4,0x55,true);
  const calls:string[]=[];
  nativeCloseMenuDialog(controller,{
    activateMode:mode=>calls.push(`mode:${mode}`),
    playSound:sound=>calls.push(`sound:${sound}`),
    endDialog:(window,result)=>calls.push(`end:${window}:${result}`)
  });
  expect(calls).toEqual(['mode:2','sound:10','end:85:1']);

  calls.length=0;
  nativeInitializeMenuNumeric(
    controller,0x55,7,30,0,{
      openNumericEditor:(_controller,resource,window,text,value)=>
        calls.push(`${resource}:${String(window)}:${String(text)}:${value}`)
    }
  );
  expect(calls).toEqual(['320:85:undefined:0']);
  expect(new DataView(controller.bytes.buffer).getUint32(0x48,true)).toBe(100);
  expect(controller.bytes[0x4c]).toBe(2);

  new DataView(controller.bytes.buffer).setUint32(0x44,12,true);
  new DataView(controller.bytes.buffer).setUint32(0x3c,1,true);
  calls.length=0;
  nativeFormatMenuItemQuantity(controller,{
    modifyItem:(id,mode)=>calls.push(`item:${id}:${mode}`),
    renderFormat:(address,args)=>calls.push(`format:${address.toString(16)}:${args.join(',')}`)
  });
  expect(calls).toEqual(['item:12:1','format:486d68:12']);
  calls.length=0;
  nativeRenderMenuFormat(0x1234,[5,6],{
    formatText:(address,args)=>`${address.toString(16)}:${args.join(',')}`,
    renderText:text=>calls.push(`text:${text}`)
  });
  expect(calls).toEqual(['text:1234:5,6']);
});

it('draws 0x46D43A menu lines at native 20-pixel intervals',()=>{
  const calls:string[]=[];
  nativeRenderMenuLines(
    Uint8Array.from([65,66,0,67,0]),500,{
      selectSurface:index=>calls.push(`surface:${index}`),
      beginDrawing:()=>calls.push('begin'),
      preparePanel:(surface,x,width,y,first,second)=>
        calls.push(`panel:${surface}:${x}:${width}:${y}:${first}:${second}`),
      setTextColor:color=>calls.push(`color:${color}`),
      drawLine:(y,text)=>{
        const end=text.indexOf(0);
        calls.push(`line:${y}:${String.fromCharCode(...text.subarray(0,end))}`);
        return end+1;
      },
      endDrawing:()=>calls.push('end')
    }
  );
  expect(calls).toEqual([
    'surface:20','begin','panel:113:27:352:64:0:18','color:31',
    'line:31:AB','line:51:C','end','surface:0'
  ]);
});

it('selects flash, numeric and legacy 0x46D9A4 menu flows',()=>{
  const controller:NativeMenuController={bytes:new Uint8Array(0x40)};
  const calls:string[]=[];
  const host={
    legacyDialogMode:()=>false,
    alternateDialogMode:()=>false,
    createController:()=>controller,
    createFlashDialog:(_controller:NativeMenuController,_parent:unknown,parameter:number)=>{
      calls.push(`create:${parameter}`);return 'flash';
    },
    renderLines:()=>calls.push('lines'),
    runFlash:()=>calls.push('run'),
    destroyFlash:()=>calls.push('destroy'),
    openNumeric:(resource:number,_parent:unknown,_text:Uint8Array,direction:number)=>{
      calls.push(`numeric:${resource}:${direction}`);return 7;
    },
    showText:(_parent:unknown,_text:Uint8Array,first:number,second:number)=>
      calls.push(`text:${first}:${second}`),
    showFormatted:(_parent:unknown,_text:Uint8Array,address:number,flag:number)=>{
      calls.push(`format:${address.toString(16)}:${flag}`);return true;
    }
  };
  const text=Uint8Array.from([65,0]);
  expect(nativeDispatchMenuMainFlow('parent',9,text,0,host)).toBe(0);
  expect(calls).toEqual(['create:9','lines','run','destroy']);
  calls.length=0;
  expect(nativeDispatchMenuMainFlow('parent',9,text,2,host)).toBe(7);
  expect(calls).toEqual(['numeric:346:0']);
  calls.length=0;
  expect(nativeDispatchMenuMainFlow('parent',9,text,0,{
    ...host,legacyDialogMode:()=>true
  })).toBe(0);
  expect(calls).toEqual(['text:0:1']);
  calls.length=0;
  expect(nativeDispatchMenuMainFlow('parent',9,text,2,{
    ...host,alternateDialogMode:()=>true
  })).toBe(1);
  expect(calls).toEqual(['format:486e80:1']);
});

it('places item and strategy popups at native client 0x10,0x38',()=>{
  const calls:number[][]=[];
  nativePositionMenuPopup(248,293,{
    clientToScreen:(x,y)=>{
      calls.push([x,y]);
      return {x:x+100,y:y+200};
    },
    setWindowPosition:(x,y,width,height,flags)=>{
      calls.push([x,y,width,height,flags]);
    }
  });
  expect(calls).toEqual([
    [16,56],[116,256,248,293,4]
  ]);
});

function objectHost(calls:string[]):NativeMenuObjectHost{
  return {
    initialize:()=>calls.push('initialize'),
    initializeSecondary:()=>calls.push('initializeSecondary'),
    destroy:()=>calls.push('destroy'),
    cancel:()=>calls.push('cancel'),
    updateBold:()=>calls.push('updateBold'),
    base:(_controller,message,wParam,lParam)=>{
      calls.push(`base:${message}:${wParam}:${lParam}`);return 91;
    },
    notify:()=>calls.push('notify'),
    paint:()=>calls.push('paint'),
    ownerDraw:()=>calls.push('ownerDraw'),
    reposition:window=>calls.push(`reposition:${String(window)}`),
    refresh:window=>calls.push(`refresh:${String(window)}`)
  };
}

it('opens strategy and item resources through 0x46D098',()=>{
  const opened:number[]=[];
  const host={dialogBox:(resource:number)=>{opened.push(resource);return 7;}};
  expect(nativeOpenStrategyMenuDialog('parent',host)).toBe(7);
  expect(nativeOpenItemMenuDialog('parent',host)).toBe(7);
  expect(nativeOpenMenuDialog(0x10011a,'parent',host)).toBe(7);
  expect(opened).toEqual([0x11a,0xf2,0x11a]);
});

it('selects 0x151/0x152 from the native save/load mode',()=>{
  const opened:number[]=[];
  const host={dialogBox:(resource:number)=>{opened.push(resource);return resource;}};
  const controller={bytes:new Uint8Array(0x27c)};
  expect(nativeOpenSaveLoadDialog(controller,0,'parent',host)).toBe(0x151);
  expect(new DataView(controller.bytes.buffer).getInt32(0x278,true)).toBe(0);
  expect(new DataView(controller.bytes.buffer).getUint32(0x44,true)).toBe(0);
  expect(nativeOpenSaveLoadDialog(controller,1,'parent',host)).toBe(0x152);
  expect(new DataView(controller.bytes.buffer).getInt32(0x278,true)).toBe(1);
  expect(new DataView(controller.bytes.buffer).getUint32(0x44,true))
    .toBe(0x100000d);
  expect(opened).toEqual([0x151,0x152]);
});

it('preserves 0x46D22E initial, cancel and base dispatch ordering',()=>{
  const calls:string[]=[];
  const controller={bytes:new Uint8Array(0x20)};
  controller.bytes[8]=1;
  new DataView(controller.bytes.buffer).setUint32(4,0x1234,true);
  const host=objectHost(calls);
  expect(nativeDispatchMenuObjectMessage(
    controller,0x110,0,0,host
  )).toBe(0);
  expect(nativeDispatchMenuObjectMessage(
    controller,0x111,2,0,host
  )).toBe(0);
  expect(nativeDispatchMenuObjectMessage(
    controller,0x111,0x507,0,host
  )).toBe(91);
  expect(calls).toEqual([
    'initialize','initializeSecondary',
    'updateBold','cancel',
    'reposition:4660','base:273:1287:0'
  ]);
});

it('routes native menu notification, paint, owner-draw and refresh',()=>{
  const calls:string[]=[];
  const controller={bytes:new Uint8Array(0x20)};
  new DataView(controller.bytes.buffer).setUint32(4,42,true);
  const host=objectHost(calls);
  nativeDispatchMenuObjectMessage(controller,0x135,1,2,host);
  nativeDispatchMenuObjectMessage(controller,0x136,3,4,host);
  nativeDispatchMenuObjectMessage(controller,0x138,5,6,host);
  nativeDispatchMenuObjectMessage(controller,0x311,0,0,host);
  expect(calls).toEqual(['notify','paint','ownerDraw','refresh:42']);
});

it('initializes 0x46D0F8 controller storage before local dispatch',()=>{
  const controller:NativeMenuController={bytes:new Uint8Array(0x20)};
  const calls:string[]=[];
  const host={
    ensureController:()=>controller,
    initializeController:(
      _controller:NativeMenuController,window:unknown,
      parameter:NativeMenuController
    )=>calls.push(`init:${String(window)}:${String(parameter)}`),
    controllerForWindow:()=>controller,
    dispatch:()=>{
      calls.push(`dispatch:${new DataView(controller.bytes.buffer).getUint32(4,true)}`);
      return 12;
    }
  };
  expect(nativeMenuDialogWindowProc(
    'dialog',0x110,0xabc,0x99,controller,host
  )).toBe(12);
  expect(calls).toEqual(['init:dialog:[object Object]','dispatch:2748']);
});
