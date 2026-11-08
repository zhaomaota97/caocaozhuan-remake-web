import {expect,it} from 'vitest';
import {
  nativeAttachMenuOwnerWindow,nativeDestroyMenuOwner,
  nativeDestroyMenuOwnerChain,nativeDestroyMenuOwnerController,
  nativeDetachMenuOwnerWindow,nativeDispatchMenuOwnerMessage,
  nativeDragMenuOwner,nativeFindCancelDialogOwner,
  nativeForwardMenuModalMessage,
  nativeForwardMenuModalMessageAlternate,
  nativeInitializeMenuModal,nativeInitializeMenuModalAlternate,
  nativeIsModalMenuWindow,nativePaintMenuOwner,
  nativeProcessMenuOwnerWindow,nativeSelectMenuOwner,
  nativeReleaseMenuOwner,nativeRestoreMenuOwnerActivation,
  type NativeMenuOwnerNode
} from '../../src/native/functions/menuOwner';

function node(size=0x80):NativeMenuOwnerNode{
  return {bytes:new Uint8Array(size)};
}

function write(bytes:Uint8Array,offset:number,value:number):void{
  new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
    .setUint32(offset,value,true);
}

function read(bytes:Uint8Array,offset:number):number{
  return new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
    .getUint32(offset,true);
}

it('finds only RCANCEL dialog owners and live modal menu windows',()=>{
  const owner=node();
  const controller={bytes:new Uint8Array(8)};
  expect(nativeFindCancelDialogOwner(7,{
    ownerForWindow:()=>owner,ownerClassName:()=> 'RCANCEL_DLG_OWNER'
  } as any)===owner).toBe(true);
  expect(nativeFindCancelDialogOwner(7,{
    ownerForWindow:()=>owner,ownerClassName:()=> 'OTHER'
  } as any)).toBeUndefined();
  const host={
    isWindow:()=>true,lookupMenuController:()=>controller,
    isModalMenuController:(value:unknown)=>value===controller
  } as any;
  expect(nativeIsModalMenuWindow(7,host)).toBe(true);
  expect(nativeIsModalMenuWindow(8,{...host,isWindow:()=>false})).toBe(false);
});

it('binds and detaches 0x46E70C window controllers in native state order',()=>{
  const owner=node();
  const global:{registry?:any}={};
  const calls:string[]=[];
  const host={
    isWindowEnabled:()=>false,
    enableWindow:(window:number,enabled:boolean)=>
      calls.push(`enable:${window}:${enabled}`),
    allocateRegistry:()=>{
      calls.push('allocate');return {head:undefined};
    },
    initializeRegistry:()=>calls.push('initialize'),
    setWindowProc:(window:number,procedure:number)=>{
      calls.push(`proc:${window}:${procedure.toString(16)}`);return 0x1234;
    },
    allocateNode:(window:number,controller:unknown)=>{
      calls.push(`bind:${window}:${controller===owner}`);
      return {window,controller};
    },
    releaseNode:()=>calls.push('remove'),
    removeWindowController:()=>calls.push('remove')
  } as any;
  nativeAttachMenuOwnerWindow(owner,0x55,global,host);
  expect(calls).toEqual([
    'enable:85:true','allocate','initialize',
    'proc:85:462934','bind:85:true'
  ]);
  expect(read(owner.bytes,8)).toBe(0x55);
  expect(read(owner.bytes,4)).toBe(0x1234);
  expect(read(owner.bytes,0x14)).toBe(1);

  calls.length=0;
  nativeDetachMenuOwnerWindow(owner,global,host);
  expect(calls).toEqual(['enable:85:false','remove','proc:85:1234']);
  expect(read(owner.bytes,0x14)).toBe(0);
  expect(read(owner.bytes,4)).toBe(0);
});

it('enumerates 0x46E5FF child owners and links the allocated tail',()=>{
  const root=node();
  write(root.bytes,0x10,0x44);
  const child=node();
  const state={controller:root};
  const calls:string[]=[];
  const global={count:0};
  const host={
    windowStyle:()=>0x80010000,
    windowVisible:()=>true,
    ownerForWindow:()=>undefined,
    isWindow:()=>true,
    lookupMenuController:()=>undefined,
    isModalMenuController:()=>false,
    currentChild:()=>0x44,
    allocateOwnerNode:()=>{
      calls.push('allocate-owner');return {pointer:0x99,node:child};
    },
    ownerLifecycleGlobal:()=>global,
    scene:{},
    isWindowEnabled:()=>true,
    enableWindow:()=>undefined,
    allocateRegistry:()=>({head:undefined}),
    initializeRegistry:()=>calls.push('initialize-registry'),
    setWindowProc:()=>calls.push('set-proc'),
    allocateNode:(window:number,controller:unknown)=>{
      calls.push('bind');return {window,controller};
    },
    removeWindowController:()=>undefined
  } as any;
  expect(nativeProcessMenuOwnerWindow(0x31,state,host)).toBe(1);
  expect(calls).toEqual([
    'initialize-registry','set-proc','bind','allocate-owner'
  ]);
  expect(global.count).toBe(1);
  expect(read(root.bytes,0xc)).toBe(0x99);
  expect(read(child.bytes,0x10)).toBe(0x44);
  expect(state.controller).toBe(child);
  expect(nativeProcessMenuOwnerWindow(0x31,{controller:root},{
    ...host,windowVisible:()=>false
  })).toBe(1);
});

it('selects 0x46E523 owned and top-level parents in native order',()=>{
  const controller=node();
  const owner=node();
  write(owner.bytes,0x10,0x22);
  const calls:string[]=[];
  const host={
    ownerForWindow:(window:number)=>window===0x11?owner:undefined,
    ownerClassName:()=> 'RCANCEL_DLG_OWNER',
    ownerParent:(value:NativeMenuOwnerNode)=>read(value.bytes,0x10),
    isWindowEnabled:()=>true,
    enableWindow:()=>undefined,
    allocateRegistry:()=>({head:undefined}),
    initializeRegistry:()=>undefined,
    setWindowProc:()=>0,
    allocateNode:(window:number,controller:unknown)=>{
      calls.push(`bind:${window}`);return {window,controller};
    },
    removeWindowController:()=>undefined,
    scene:{}
  } as any;
  nativeSelectMenuOwner(controller,0x31,0x11,host);
  expect(calls).toEqual(['bind:34']);
  expect(read(controller.bytes,0x10)).toBe(0x31);

  calls.length=0;
  nativeSelectMenuOwner(controller,0x31,0x11,{
    ...host,
    ownerForWindow:()=>undefined,
    parentWindow:(window:number)=>window===0x11?0x55:0,
    threadWindows:()=>[],
    isWindow:()=>true,
    lookupMenuController:()=>undefined,
    isModalMenuController:()=>false
  });
  expect(calls).toEqual(['bind:85']);
});

it('recursively destroys child owners before releasing and clearing +0x0C',()=>{
  const root=node();
  const child=node();
  write(root.bytes,0xc,0x22);
  write(root.bytes,0x10,0x99);
  write(root.bytes,4,0x111);
  write(root.bytes,8,0x77);
  write(root.bytes,0x14,1);
  write(child.bytes,4,0x222);
  write(child.bytes,8,0x66);
  write(child.bytes,0x14,1);
  const calls:string[]=[];
  const registry={
    head:{
      window:0x66,controller:child,
      next:{window:0x77,controller:root}
    }
  };
  const host={
    resolveChild:(pointer:number)=>{
      calls.push(`resolve:${pointer}`);return child;
    },
    freeOwner:(pointer:NativeMenuOwnerNode)=>calls.push(`free:${pointer===child?'child':'other'}`),
    isWindowEnabled:()=>true,
    enableWindow:()=>undefined,
    releaseNode:()=>calls.push('detach-child'),
    setWindowProc:()=>0
  } as any;
  nativeDestroyMenuOwnerChain(root,{count:2,registry},host);
  expect(calls).toEqual([
    'resolve:34','detach-child','free:child','detach-child'
  ]);
  expect(read(root.bytes,0xc)).toBe(0);
  expect(read(root.bytes,0x10)).toBe(0);
});

it('preserves 0x46E377 and 0x473110 destructor/delete ordering',()=>{
  const owner=node();
  write(owner.bytes,4,0x1234);
  write(owner.bytes,8,0x55);
  const calls:string[]=[];
  const global={count:1,registry:{head:{window:0x55,controller:owner}}};
  const host={
    resolveChild:()=>undefined,
    isWindowEnabled:()=>true,
    enableWindow:()=>undefined,
    releaseNode:(record:{window:number})=>calls.push(`remove:${record.window}`),
    setWindowProc:(window:number,procedure:number)=>{
      calls.push(`proc:${window}:${procedure}`);return procedure;
    },
    releaseRegistry:()=>calls.push('registry'),
    freeOwner:()=>calls.push('free')
  } as any;
  nativeDestroyMenuOwner(owner,global,host);
  expect(read(owner.bytes,0)).toBe(0x486f00);
  expect(read(owner.bytes,4)).toBe(0);
  expect(read(owner.bytes,8)).toBe(0x55);
  expect(calls).toEqual(['remove:85','proc:85:4660','registry']);
  calls.length=0;
  global.count=1;
  nativeReleaseMenuOwner(owner,1,global,host);
  expect(calls).toEqual(['free']);
});

it('restores 0x46E982 activation and 0x46E9DB controller release',()=>{
  const owner=node();
  write(owner.bytes,4,0x55);
  const calls:string[]=[];
  nativeRestoreMenuOwnerActivation(owner,{},{
    parentWindow:(window:number)=>window===0x55?0x44:0,
    enableWindow:(window:number,enabled:boolean)=>
      calls.push(`enable:${window}:${enabled}`),
    ownerForWindow:()=>undefined,
    isWindow:(window:number)=>window===0x44,
    lookupMenuController:()=>undefined,
    isModalMenuController:()=>false,
    threadWindows:()=>[],
    allocateRegistry:()=>({head:undefined}),
    initializeRegistry:()=>calls.push('initialize-registry'),
    allocateNode:(window:number,controller:unknown)=>{
      calls.push(`bind:${window}:${controller!==undefined}`);
      return {window,controller};
    },
    cursor:(kind:number)=>`cursor:${kind}`,
    setCursor:(cursor:unknown)=>{
      calls.push(String(cursor));return undefined;
    },
    isWindowEnabled:()=>true,
    removeWindowController:()=>undefined,
    setWindowProc:(window:number,procedure:number)=>{
      calls.push(`proc:${window}:${procedure.toString(16)}`);return 0;
    }
  } as any);
  expect(calls).toEqual([
    'enable:68:true','initialize-registry',
    'proc:68:462934','bind:68:true','cursor:32512'
  ]);

  calls.length=0;
  nativeDestroyMenuOwnerController(owner,{count:0},{
    releaseChild:()=>undefined,
    isWindowEnabled:()=>true,
    enableWindow:()=>undefined,
    removeWindowController:()=>undefined,
    setWindowProc:()=>0,
    destroyController:(_controller:unknown,value:number)=>
      calls.push(`controller:${value}`)
  } as any);
  expect(calls).toEqual(['controller:85']);
  expect(read(owner.bytes,4)).toBe(0);
});

it('routes 0x46E3C8 child messages and owner activation branches',()=>{
  const owner=node();
  write(owner.bytes,0x10,0x33);
  const calls:string[]=[];
  const rootOwner=node();
  write(rootOwner.bytes,0x10,0x44);
  const host={
    childWindow:()=>0x33,
    ownerParent:(value:NativeMenuOwnerNode)=>read(value.bytes,0x10),
    ownerForWindow:(window:number)=>window===0x33?rootOwner:undefined,
    getActiveWindow:()=>0x55,
    setActiveWindow:(window:number)=>calls.push(`active:${window}`),
    sendMessage:(window:number,message:number,wParam:number,lParam:number)=>{
      calls.push(`send:${window}:${message}:${wParam}:${lParam}`);return 9;
    },
    base:(message:number)=>message
  } as any;
  expect(nativeDispatchMenuOwnerMessage(
    owner,0x20,0,0x2050000,host
  )).toBe(9);
  expect(nativeDispatchMenuOwnerMessage(
    owner,0x20,0,0x2020000,host
  )).toBe(0x20);
  expect(nativeDispatchMenuOwnerMessage(
    owner,0x21,0,0,host
  )).toBe(4);
  expect(nativeDispatchMenuOwnerMessage(
    owner,0xa5,1,2,host
  )).toBe(0xa5);
  expect(calls).toEqual([
    'send:51:273:2:0','active:68','send:51:165:1:2'
  ]);
});

it('dragging 0x46E81F applies capture offsets and right-up command',()=>{
  const owner=node();
  write(owner.bytes,4,0x55);
  const state={cursor:'original',offsetX:0,offsetY:0};
  const calls:string[]=[];
  let captured=0;
  const host={
    getCapture:()=>captured,
    setCapture:(window:number)=>{captured=window;calls.push(`capture:${window}`);},
    releaseCapture:()=>{captured=0;calls.push('release');},
    cursor:(kind:number)=>`cursor:${kind}`,
    setCursor:(cursor:unknown)=>{calls.push(`set:${String(cursor)}`);return 'old';},
    clientToScreen:(window:number,x:number,y:number)=>{
      calls.push(`client:${window}:${x}:${y}`);return {x:100+x,y:200+y};
    },
    setWindowPosition:(window:number,x:number,y:number,flags:number)=>
      calls.push(`position:${window}:${x}:${y}:${flags}`),
    sendCommand:(window:number,value:number)=>
      calls.push(`command:${window}:${value}`)
  };
  nativeDragMenuOwner(owner,0x201,0,10|(20<<16),state,host);
  nativeDragMenuOwner(owner,0x200,0,15|(25<<16),state,host);
  nativeDragMenuOwner(owner,0x202,0,0,state,host);
  nativeDragMenuOwner(owner,0x20,0,0x205<<16,state,host);
  expect(calls).toEqual([
    'capture:85','set:cursor:32646',
    'client:85:15:25','position:85:105:205:5',
    'set:old','release','command:85:2'
  ]);
  expect(state.offsetX).toBe(10);
  expect(state.offsetY).toBe(20);
});

it('forwards modal messages and control 0x110 initialization',()=>{
  const owner=node();
  write(owner.bytes,4,0x55);
  write(owner.bytes,0x24,0x77);
  const calls:string[]=[];
  const host={
    dispatchModal:(modal:number,window:number,message:number,wParam:number,lParam:number)=>{
      calls.push(`modal:${modal}:${window}:${message}:${wParam}:${lParam}`);
      return message===0x110?1:0;
    },
    base:(message:number)=>message,
    dialogItem:(window:number,control:number)=>{
      calls.push(`item:${window}:${control}`);return 0x88;
    }
  };
  expect(nativeForwardMenuModalMessage(owner,1,2,3,host)).toBe(1);
  expect(nativeForwardMenuModalMessageAlternate(owner,1,2,3,host)).toBe(1);
  nativeInitializeMenuModal(owner,host);
  nativeInitializeMenuModalAlternate(owner,host);
  expect(calls).toEqual([
    'modal:119:85:1:2:3','modal:119:85:1:2:3',
    'item:85:1313','modal:119:85:272:136:1313',
    'item:85:1313','modal:119:85:272:136:1313'
  ]);
});

it('paints 0x40E340 frame before the 0x4663F9 control body',()=>{
  const owner=node(0x100);
  write(owner.bytes,0x24,0x77);
  const calls:string[]=[];
  nativePaintMenuOwner(owner,'dc','window',{
    rootWindow:()=>'root',
    dialogItem:(_window:unknown,control:number)=>
      control===0x564?'window':0,
    clientRect:()=>({left:0,top:0,right:100,bottom:10}),
    progressRecord:()=>({bytes:new Uint8Array(0x20)}),
    systemColor:(index:number)=>index,
    drawBackground:()=>{},
    drawFrame:(
      _context:unknown,_window:unknown,background:number,
      foreground:number,mode:number
    )=>
      calls.push(`frame:${background}:${foreground}:${mode}`),
    drawFrameExtra:()=>{},
    drawPanel:()=>{},
    fillSolid:()=>calls.push('solid'),
    createClip:()=>0,
    selectClip:()=>{},
    resetClip:()=>{},
    deleteClip:()=>{},
    beginPattern:()=>{},
    selectPattern:()=>{},
    fillPattern:()=>calls.push('pattern'),
    endPattern:()=>{},
    resource:()=>Uint8Array.of(1),
    drawText:()=>calls.push('text')
  } as any);
  expect(calls[0]).toBe('frame:15:8:1');
  expect(calls).toContain('solid');
  expect(calls).toContain('text');
});
