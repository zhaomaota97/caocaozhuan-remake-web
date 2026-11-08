import {describe,expect,it} from 'vitest';
import {
  nativeAttachWindowController,nativeCallOriginalWindowProc,
  nativeBindChildWindowController,
  nativeBindWindowController,nativeDetachWindowController,
  nativeInsertWindowController,nativeRemoveWindowController,
  nativeFindWindowController,nativeFindWindowControllerOrZero,
  nativeWindowSubclassProc,
  type NativeWindowControllerRegistry,NativeWindowSubclassState
} from '../../src/native/functions/windowSubclass';

describe('native window subclass registry',()=>{
  it('preserves 0x46254D insertion and duplicate rejection',()=>{
    const registry:NativeWindowControllerRegistry={};
    const allocated:unknown[]=[];
    const host={
      allocateNode:(window:number,controller:unknown)=>{
        allocated.push(controller);
        return {window,controller};
      },
      releaseNode:()=>{}
    };
    expect(nativeInsertWindowController(registry,10,'a',host)).toBe(1);
    expect(nativeInsertWindowController(registry,20,'b',host)).toBe(1);
    expect(nativeInsertWindowController(registry,10,'duplicate',host)).toBe(0);
    expect(allocated).toEqual(['a','b']);
    expect(registry.head?.window).toBe(10);
    expect(registry.head?.next?.window).toBe(20);
  });

  it('preserves 0x462696 head and interior removal order',()=>{
    const released:number[]=[];
    const host={
      allocateNode:()=>undefined,
      releaseNode:(node:{window:number;next?:unknown})=>{
        expect(node.next).toBeUndefined();
        released.push(node.window);
      }
    };
    const registry:NativeWindowControllerRegistry={
      head:{window:10,controller:'a',next:{window:20,controller:'b'}}
    };
    expect(nativeRemoveWindowController(registry,20,host)).toBe(1);
    expect(registry.head?.next).toBeUndefined();
    expect(nativeRemoveWindowController(registry,10,host)).toBe(1);
    expect(()=>nativeRemoveWindowController(registry,10,host))
      .toThrow('Native window-controller registry is empty');
    expect(released).toEqual([20,10]);
  });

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
      allocateNode:(window,controller)=>{
        calls.push(`node:${window}:${controller===state.controller}`);
        return {window,controller};
      }
    });
    expect(calls).toEqual([
      'allocate','init:true','proc:77:4598068',
      'node:77:true'
    ]);
    expect(global.registry).toBe(registry);
    expect(registry.head?.controller).toBe(state.controller);
    expect(state.oldWindowProc).toBe(0x1234);
  });

  it('forwards 0x462934 destroy before 0x4628BE detach and field clear',()=>{
    const calls:string[]=[];
    const state:NativeWindowSubclassState={
      window:9,oldWindowProc:0x9876,controller:'backing'
    };
    const registry:NativeWindowControllerRegistry={
      head:{window:9,controller:'backing'}
    };
    expect(nativeWindowSubclassProc(
      registry,9,2,'wparam','lparam',{
        dispatch:(controller,message,wParam,lParam)=>{
          expect(controller).toBe('backing');
          calls.push(
            `dispatch:${message}:${String(wParam)}:${String(lParam)}`
          );
          return 42;
        },
        stateController:controller=>{
          expect(controller).toBe('backing');
          return state;
        },
        setWindowProc:(window,procedure)=>{
          calls.push(`restore:${window}:${procedure}`);
          return procedure;
        },
        releaseNode:node=>{
          expect(node.next).toBeUndefined();
          calls.push(`release:${node.window}`);
        }
      }
    )).toBe(42);
    expect(calls).toEqual([
      'dispatch:2:wparam:lparam',
      'release:9','restore:9:39030'
    ]);
    expect(state.window).toBe(0);
    expect(state.oldWindowProc).toBe(0);
  });

  it('restores 0x4628BE only when an old WndProc exists',()=>{
    const calls:string[]=[];
    const registry:NativeWindowControllerRegistry={};
    const state:NativeWindowSubclassState={
      window:5,oldWindowProc:0x9876,controller:{}
    };
    registry.head={window:5,controller:state};
    const host={
      setWindowProc:(window:number,procedure:number)=>{
        calls.push(`restore:${window}:${procedure}`);
        return procedure;
      },
      releaseNode:(node:{window:number})=>{
        calls.push(`release:${node.window}`);
      }
    };
    nativeDetachWindowController(registry,state,host);
    expect(state.oldWindowProc).toBe(0);
    nativeDetachWindowController(registry,state,host);
    expect(calls).toEqual(['release:5','restore:5:39030']);
  });

  it('routes 0x463636 through the native controller binding',()=>{
    const calls:string[]=[];
    const global:{registry?:NativeWindowControllerRegistry}={};
    const state:NativeWindowSubclassState={
      window:0,oldWindowProc:0,controller:'controller'
    };
    nativeAttachWindowController(global,state,12,{
      allocateRegistry:()=>({}),
      initializeRegistry:()=>calls.push('init'),
      setWindowProc:(_window,procedure)=>{
        calls.push(`proc:${procedure}`);return 0x1234;
      },
      allocateNode:(window,controller)=>{
        calls.push(`node:${window}:${controller===state.controller}`);
        return {window,controller};
      }
    });
    expect(calls).toEqual(['init','proc:4598068','node:12:true']);
    expect(global.registry).toBeDefined();
  });

  it('calls 0x4629DF with stored procedure and window fields',()=>{
    const calls:unknown[][]=[];
    nativeCallOriginalWindowProc({
      window:77,oldWindowProc:0x1234,controller:undefined
    },0x200,'wparam','lparam',{
      callWindowProc:(...args)=>{
        calls.push(args);return 91;
      }
    });
    expect(calls).toEqual([[0x1234,77,0x200,'wparam','lparam']]);
  });

  it('returns zero from 0x462904 when no controller is registered',()=>{
    const registry:NativeWindowControllerRegistry={
      head:{window:9,controller:'controller'}
    };
    expect(nativeFindWindowControllerOrZero(registry,9)).toBe('controller');
    expect(nativeFindWindowControllerOrZero(registry,10)).toBe(0);
  });

  it('binds the 0x464A44 child without accepting null or self',()=>{
    const global:{registry?:NativeWindowControllerRegistry}={};
    const controller:NativeWindowSubclassState={
      window:0,oldWindowProc:0,controller:'child-controller'
    };
    const host={
      childWindowFromPoint:(parent:unknown,x:number,y:number)=>{
        expect([parent,x,y]).toEqual(['parent',0,0]);
        return 44;
      },
      allocateRegistry:()=>({}),
      initializeRegistry:()=>{},
      setWindowProc:(_window:number,procedure:number)=>procedure,
      bind:()=>{}
    };
    nativeBindChildWindowController(
      {parentWindow:'parent',controller},global,host
    );
    expect(controller.window).toBe(44);
    nativeBindChildWindowController(
      {parentWindow:'parent',controller},global,{
        ...host,childWindowFromPoint:()=>0
      }
    );
    expect(controller.window).toBe(44);
  });
});
