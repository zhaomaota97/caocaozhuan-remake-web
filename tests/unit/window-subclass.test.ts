import {describe,expect,it} from 'vitest';
import {
  nativeBindWindowController,nativeDetachWindowController,
  nativeFindWindowController,nativeWindowSubclassProc,
  type NativeWindowControllerRegistry,NativeWindowSubclassState
} from '../../src/native/functions/windowSubclass';

describe('native window subclass registry',()=>{
  it('walks the 0x462650 controller list in link order',()=>{
    const registry:NativeWindowControllerRegistry={
      head:{window:10,controller:'first',next:{window:20,controller:'second'}}
    };
    expect(nativeFindWindowController(registry,10)).toBe('first');
    expect(nativeFindWindowController(registry,20)).toBe('second');
    expect(nativeFindWindowController(registry,30)).toBeUndefined();
  });

  it('creates, initializes and binds the 0x46280A registry',()=>{
    const calls:string[]=[];
    const global:{registry?:NativeWindowControllerRegistry}={};
    const state:NativeWindowSubclassState={
      window:0,oldWindowProc:0,controller:'controller'
    };
    const registry:NativeWindowControllerRegistry={};
    nativeBindWindowController(global,state,77,{
      allocateRegistry:()=>{calls.push('allocate');return registry;},
      initializeRegistry:value=>calls.push(`init:${value===registry}`),
      setWindowProc:(window,procedure)=>{
        calls.push(`proc:${window}:${procedure}`);
        return 0x1234;
      },
      bind:(target,window,controller)=>
        calls.push(`bind:${target===registry}:${window}:${String(controller)}`)
    });
    expect(calls).toEqual([
      'allocate','init:true','proc:77:4598068',
      'bind:true:77:controller'
    ]);
    expect(global.registry).toBe(registry);
    expect(state.oldWindowProc).toBe(0x1234);
  });

  it('forwards 0x462934 destroy before detach and field clear',()=>{
    const calls:string[]=[];
    const registry:NativeWindowControllerRegistry={
      head:{window:9,controller:'controller'}
    };
    expect(nativeWindowSubclassProc(
      registry,9,2,'wparam','lparam',{
        dispatch:(controller,message,wParam,lParam)=>{
          calls.push(
            `dispatch:${String(controller)}:${message}:${String(wParam)}:${String(lParam)}`
          );
          return 42;
        },
        detach:controller=>calls.push(`detach:${String(controller)}`),
        clearControllerWindow:controller=>
          calls.push(`clear:${String(controller)}`)
      }
    )).toBe(42);
    expect(calls).toEqual([
      'dispatch:controller:2:wparam:lparam',
      'detach:controller','clear:controller'
    ]);
  });

  it('restores 0x4628BE only when an old WndProc exists',()=>{
    const calls:string[]=[];
    const registry:NativeWindowControllerRegistry={};
    const state:NativeWindowSubclassState={
      window:5,oldWindowProc:0x9876,controller:{}
    };
    const host={
      remove:(_registry:NativeWindowControllerRegistry,window:number)=>
        calls.push(`remove:${window}`),
      setWindowProc:(window:number,procedure:number)=>{
        calls.push(`restore:${window}:${procedure}`);
        return procedure;
      }
    };
    nativeDetachWindowController(registry,state,host);
    expect(state.oldWindowProc).toBe(0);
    nativeDetachWindowController(registry,state,host);
    expect(calls).toEqual(['remove:5','restore:5:39030']);
  });
});
