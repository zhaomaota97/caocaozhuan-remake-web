import {expect,it} from 'vitest';
import {
  nativeDispatchMenuObjectMessage,nativeMenuDialogWindowProc,
  nativeOpenItemMenuDialog,nativeOpenMenuDialog,
  nativeOpenSaveLoadDialog,nativeOpenStrategyMenuDialog,
  nativePositionMenuPopup,
  type NativeMenuController,
  type NativeMenuObjectHost
} from '../../src/native/functions/menuDialog';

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
