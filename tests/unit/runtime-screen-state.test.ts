import {expect,it} from 'vitest';
import {
  nativeOpenDescriptorDialog40bef7,
  nativeOpenMainDescriptorDialog40bed8,
  nativeSetRuntimeScreenMode40bbd0
} from '../../src/native/functions/runtimeScreenState';

it('stores 0x40BBD0 runtime bytes and refreshes the flag word',()=>{
  const state={
    runtimeMode:{bytes:new Uint8Array(2)},
    flags:{value:0x10}
  };
  nativeSetRuntimeScreenMode40bbd0(state,1,5);
  expect([...state.runtimeMode.bytes]).toEqual([1,5]);
  expect(state.flags.value).toBe(0x12);
  state.runtimeMode.bytes[0]=3;
  nativeSetRuntimeScreenMode40bbd0(state,3,9);
  expect([...state.runtimeMode.bytes]).toEqual([3,0xff]);
  expect(state.flags.value).toBe(0x12);
});

it('constructs, opens and destroys the 0x40BEF7 descriptor in order',()=>{
  const events:string[]=[];
  const host={
    mainWindow:()=> 'main-window',
    initializeBase:(record:{bytes:Uint8Array})=>{
      events.push('initialize-base');
      expect(record.bytes).toHaveLength(0x40);
    },
    initializeImage:(record:{bytes:Uint8Array})=>
      events.push(`initialize-image:${record.bytes.length}`),
    destroyImage:(record:{bytes:Uint8Array})=>
      events.push(`destroy-image:${record.bytes.length}`),
    destroyBase:(record:{bytes:Uint8Array})=>
      events.push(`destroy-base:${record.bytes.length}`),
    dialogBox:(resource:number,parent:unknown)=>{
      events.push(`dialog:${resource}:${String(parent)}`);
      return 1;
    }
  };
  nativeOpenDescriptorDialog40bef7(
    'parent',7,4,5,host
  );
  expect(events).toEqual([
    'initialize-base','initialize-image:20','dialog:167:parent',
    'destroy-image:20','destroy-base:64'
  ]);
});

it('routes 0x40BED8 through the fixed main window',()=>{
  const events:string[]=[];
  const host={
    mainWindow:()=>{
      events.push('main-window');return 'main';
    },
    initializeBase:()=>events.push('initialize-base'),
    initializeImage:()=>events.push('initialize-image'),
    destroyImage:()=>events.push('destroy-image'),
    destroyBase:()=>events.push('destroy-base'),
    dialogBox:(resource:number,parent:unknown)=>
      events.push(`dialog:${resource}:${String(parent)}`)
  };
  nativeOpenMainDescriptorDialog40bed8(9,1,2,host);
  expect(events).toEqual([
    'main-window','initialize-base','initialize-image',
    'dialog:167:main','destroy-image','destroy-base'
  ]);
});

it('builds no dialog when the 0x4700C4 index is out of range',()=>{
  const events:string[]=[];
  nativeOpenDescriptorDialog40bef7(
    'parent',0x68,1,2,{
      mainWindow:()=>0,
      initializeBase:()=>events.push('initialize-base'),
      initializeImage:()=>events.push('initialize-image'),
      destroyImage:()=>events.push('destroy-image'),
      destroyBase:()=>events.push('destroy-base'),
      dialogBox:(resource:number)=>
        events.push(`unexpected:${resource}`)
    }
  );
  expect(events).toEqual([
    'initialize-base','initialize-image','destroy-image','destroy-base'
  ]);
});
