import {expect,it} from 'vitest';
import {
  nativeInitializeCdAudioOpen,nativeOpenSelectionAndCloseSmallMap,
  nativeWindowHasNoCancelOwner
} from '../../src/native/functions/windowLifecycle';

it('walks 0x47774E child windows before checking the cancel owner',()=>{
  const calls:string[]=[];
  expect(nativeWindowHasNoCancelOwner('window',{
    windowStyle:(window)=>window==='window'?0x40000000:0x80000000,
    parentWindow:()=> 'root',
    cancelDialogOwner:(window)=>{
      calls.push(String(window));return undefined;
    }
  })).toBe(true);
  expect(calls).toEqual(['root']);
});

it('opens the 0x479BBD selection window then closes small-map slots',()=>{
  const calls:string[]=[];
  const state={
    selection:{selectedSlot:4},
    smallMap:{windows:Array(0x15).fill('slot'),commandWindow:'command'}
  };
  const host={
    isWindow:(window:unknown)=>window!==undefined,
    createDialog:()=> 'selection',
    showSelectionWindow:(window:unknown,command:number)=>
      calls.push(`show:${String(window)}:${command}`),
    showSmallMapWindow:()=>{},
    sendCommand:(window:unknown,message:number,wParam:number)=>
      calls.push(`command:${String(window)}:${message}:${wParam}`),
    refresh:()=>calls.push('redraw')
  };
  expect(nativeOpenSelectionAndCloseSmallMap(state,host)).toBe(true);
  expect(calls[0]).toBe('show:selection:0');
  expect(calls).toContain('command:command:273:40125');
  expect(calls.at(-1)).toBe('redraw');
});

it('retries 0x4743E1 CD open and returns the first valid handle',()=>{
  const calls:string[]=[];
  const state={drives:0,handle:-2};
  let attempts=0;
  const host={
    initialize:()=>true,
    driveCount:()=>2,
    open:(label:string)=>{
      calls.push(`open:${label}`);
      return ++attempts===2?7:-1;
    },
    bytesAt:()=>Uint8Array.of(1),
    mainWindow:()=> 'main',
    titleAt:()=> 'title',
    showMessageBox:()=>4
  };
  expect(nativeInitializeCdAudioOpen(state,host)).toBe(1);
  expect(state).toEqual({drives:2,handle:7});
  expect(calls).toEqual(['open:SOUSOU','open:SOUSOU']);
});
