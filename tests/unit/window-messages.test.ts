import {describe,expect,it} from 'vitest';
import {
  nativeCleanupWindowGraphics,nativeEnqueueWindowCommand,
  nativeDrainWindowMessages,nativeEnqueueWindowKey,
  nativePumpWindowMessages,nativeReadWindowInput,
  nativeRefreshChildList,nativeRootWindowProc,nativeSetWindowPaintHook,
  nativeSetMessageWaitTarget,
  nativeDrainKeyboardMessages,nativeDrainMouseMessages,
  nativeApplyCursorMode,nativePaceAnimatedFrames,
  nativeRefreshCursorMode42b81b,nativeRestoreCursorVisibility,
  nativeRunLowPixelCursorLoop42c733,
  nativeSetCursorMode,nativeTranslateWindowKey,
  nativeWindowOverlapsCursor,
  nativeWindowInputPending,nativeWaitForScriptQueue,
  nativeDismissPopupPanel,nativeSetPopupPanelState,
  nativeUpdateThreePopupPanels,nativeUpdateFivePopupPanels,
  nativeTeardownPresentationWindow,
  nativeSuspendListPanel462d7c,nativeResumeListPanel462dc9,
  nativeSuspendListPanelImage462bde,nativeSuspendListPanelImage462e1a,
  nativeRestoreListPanelImage462cf4,
  nativeSetListPanelVisibility462b2c,nativeRedrawImageControl463183,
  nativeInitializePopupToolbar475d21,nativeQueryPopupToolbar476203,
  nativeCreateImageControl462f79,
  nativeSuspendImageControl46308d,nativeResumeImageControl463111,
  nativeSuspendPopupOwnerControls475efa,
  nativeResumePopupOwnerControls475f45,
  type NativeImageControlHost,type NativeListResumeHost,
  type NativeImageRedrawHost,type NativeListSuspendHost,
  type NativePopupOwnerControlState,type NativePopupToolbarHost,
  type NativePopupToolbarState,
  type NativePanelDepthControlState,type NativeImageControlState,
  type NativeKeyQueue,type NativeRootWindowProcHost,
  type NativeRootWindowProcState
} from '../../src/native/functions/windowMessages';

function queue():NativeKeyQueue{
  return {buffer:new Uint16Array(16),writeIndex:0,count:0};
}

function tile(){
  return {bytes:new Uint8Array(0x24)};
}

function sizedTile(){
  const bytes=new Uint8Array(0x24);
  const info=new Uint8Array(0x28);
  new DataView(bytes.buffer).setUint32(0,1,true);
  new DataView(info.buffer).setUint32(4,0x20,true);
  new DataView(info.buffer).setInt32(8,0x10,true);
  return {bytes,info};
}

function tileCleanupHost(){
  return {releasePointer:()=>{},deleteObject:()=>{}};
}

function popupOwner(){
  return{
    window:'window' as unknown,
    lists:[
      {window:'l0',childWindow:'c0',depth:0,color:0,tile:tile()},
      {window:'l1',childWindow:'c1',depth:0,color:0,tile:tile()},
      {window:'l2',childWindow:'c2',depth:0,color:0,tile:tile()}
    ] as [
      NativePanelDepthControlState,NativePanelDepthControlState,
      NativePanelDepthControlState
    ],
    images:[
      {window:'i0',depth:0,tile:tile()},
      {window:'i1',depth:0,tile:tile()}
    ] as [NativeImageControlState,NativeImageControlState]
  };
}

describe('native root window messages',()=>{
  it('preserves 0x47C4A5 wait pumping until +0x14 completes',()=>{
    const state={bytes:new Uint8Array(0x20)};
    const view=new DataView(state.bytes.buffer);
    view.setInt32(8,1,true);
    let pumps=0;
    nativeSetMessageWaitTarget(state,0x55,{
      dispatchMessage:()=>{
        pumps++;
        if(pumps===3)view.setInt32(0x14,1,true);
      }
    });
    expect(view.getInt32(0x10,true)).toBe(0x55);
    expect(pumps).toBe(3);
    pumps=0;
    nativeSetMessageWaitTarget(state,0,{dispatchMessage:()=>pumps++});
    expect(pumps).toBe(0);
  });

  it('runs 0x42C557/42C89C drain then pump tails',()=>{
    const queue={buffer:new Uint16Array(16),writeIndex:0,count:0};
    const mouse={flags:0};
    const calls:string[]=[];
    let pending:boolean=true;
    const host={
      pumpOne:()=>calls.push('pump'),
      peekMessage:()=>{
        if(!pending)return undefined;
        pending=false;
        return {message:0x201,wParam:0,lParam:0};
      },
      translateMessage:(message:{message:number})=>
        calls.push(`translate:${message.message}`),
      dispatchMessage:(message:{message:number})=>
        calls.push(`dispatch:${message.message}`)
    };
    nativeDrainMouseMessages(queue,mouse,host);
    expect(mouse.flags).toBe(1);
    expect(calls).toEqual([
      'translate:0','dispatch:0','pump'
    ]);
    calls.length=0;
    nativeDrainKeyboardMessages(queue,mouse,host);
    expect(calls).toEqual(['pump','pump']);
  });

  it('preserves the 0x47EAC4/0x47EA6A/0x47EA7B pump loop',()=>{
    const keys=queue();
    const calls:string[]=[];
    let pumped=0;
    const host={pumpOne:()=>{
      pumped++;
      nativeEnqueueWindowKey(keys,0x4cff+pumped);
    }};
    expect(nativeWindowInputPending(keys,host)).toBe(true);
    expect(pumped).toBe(1);
    expect(nativeReadWindowInput(keys,0,host)).toEqual({value:0x4d00,prefix:0});
    expect(keys.count).toBe(0);
    expect(nativeReadWindowInput(keys,1,host)).toEqual({value:0x4d01,prefix:0});
    expect(pumped).toBe(2);
    nativePumpWindowMessages({pumpOne:()=>calls.push('pump')});
    expect(calls).toEqual(['pump']);
  });

  it('preserves the 0x44C601 queue count and early scene stop',()=>{
    const state={bytes:new Uint8Array(0x28)};
    const view=new DataView(state.bytes.buffer);
    view.setUint32(0x24,3,true);
    view.setUint32(8,1,true);
    const calls:string[]=[];
    let advances=0;
    const host={
      pumpOne:()=>calls.push('pump'),
      call:(address:string,..._args:unknown[])=>{
        calls.push(address);
        if(address==='4180c1'&&++advances===2)view.setUint32(8,0,true);
        return 0;
      }
    };
    nativeWaitForScriptQueue(state,host);
    expect(calls).toEqual([
      '4180c1','pump','4180c1','pump'
    ]);
  });

  it('routes the 0x475FC7/0x476029 popup panel offsets',()=>{
    const calls:string[]=[];
    const owner=popupOwner();
    for(const panel of owner.lists)panel.depth=1;
    const suffix={
      isWindowVisible:(window:unknown)=>{
        calls.push(`visible:${String(window)}`);return false;
      },
      getDC:()=> 'dc',
      releaseDC:()=>{},
      createCompatibleDC:()=> 'compatible',
      deleteDC:()=>{},
      selectObject:()=>0,
      invalidateRect:()=>{},
      updateWindow:()=>{}
    };
    const host={
      isWindow:()=>true,
      isWindowVisible:()=>true,
      clientRect:(window:unknown)=>{
        calls.push(`rect:${String(window)}`);
        return{left:0,top:0,right:1,bottom:1};
      },
      swapHeapState:(value:unknown)=>value,
      allocate:()=>undefined,
      getDC:()=> 'dc',
      releaseDC:()=>{},
      sendMessage:()=>0,
      showWindow:()=>{},
      call:()=>0,
      tileCleanupHost:()=>tileCleanupHost()
    };
    nativeDismissPopupPanel(owner,0,host);
    nativeDismissPopupPanel(owner,1,host);
    nativeDismissPopupPanel(owner,2,host);
    nativeDismissPopupPanel(owner,3,host);
    nativeSetPopupPanelState(owner,0,1,{
      ...suffix,call:()=>0
    } as never);
    nativeSetPopupPanelState(owner,1,2,{
      ...suffix,call:()=>0
    } as never);
    expect(calls).toEqual([
      'rect:l0','rect:l1','rect:l2','visible:i0','visible:i1'
    ]);

    calls.length=0;
    nativeDismissPopupPanel(
      owner,0,{...host,isWindow:()=>false} as never
    );
    expect(calls).toEqual([]);
  });

  it('updates and tears down popup/presentation windows in native order',()=>{
    const state={
      ...popupOwner(),
      bytes:new Uint8Array(0x110),field10c:0,window:'panel'
    };
    const calls:string[]=[];
    const locks:unknown[]=[];
    const host={
      isWindow:()=>true,
      isWindowVisible:()=>false,
      clientRect:()=>({left:0,top:0,right:1,bottom:1}),
      swapHeapState:(value:unknown)=>value,
      allocate:()=>undefined,
      getDC:()=> 'dc',
      releaseDC:()=>{},
      sendMessage:()=>0,
      showWindow:(window:unknown,command:number)=>
        calls.push(`${String(window)}:${command}`),
      setWindowPos:()=>{},
      lockWindowUpdate:(window:unknown)=>locks.push(window),
      call:()=>0
    };
    nativeUpdateThreePopupPanels(state,1,host as never);
    expect(calls).toEqual(['c0:5','c1:5','c2:5']);
    expect(locks).toEqual(['panel',undefined]);

    calls.length=0;locks.length=0;
    nativeUpdateFivePopupPanels(state,2,host as never);
    expect(calls).toEqual([
      'c0:5','c1:5','c2:5','i0:5','i1:5'
    ]);
    expect(state.field10c).toBe(2);

    const teardownCalls:unknown[][]=[];
    nativeTeardownPresentationWindow({
      helperWindow:'helper',
      mainWindow:'main',
      call:(address:string,...args:unknown[])=>{
        teardownCalls.push([address,...args]);
        return 0;
      }
    });
    expect(teardownCalls).toEqual([
      ['ShowWindow','helper',0],
      ['46364f',0x004b6bc0],
      ['476203','main'],
      ['SendMessageA','helper',5,0,0],
      ['ShowWindow','helper',5],
      ['4759bc',0]
    ]);
  });

  it('initializes 0x475D21 toolbar controls with the native fixed layout',()=>{
    const calls:unknown[][]=[];
    const state:NativePopupToolbarState={
      window:0,
      lists:[
        {window:0,childWindow:'list-child-0',depth:0,color:0,tile:tile()},
        {window:0,childWindow:'list-child-1',depth:0,color:0,tile:tile()},
        {window:0,childWindow:'list-child-2',depth:0,color:0,tile:tile()}
      ],
      images:[
        {window:0,depth:0,tile:tile()},
        {window:0,depth:0,tile:tile()}
      ],
      updateValue:9
    };
    const host:NativePopupToolbarHost={
      isWindow:window=>
        (typeof window==='string'&&window.length>0)
        ||(typeof window==='number'&&window!==0),
      mainWidth:()=>640,
      mainHeight:()=>480,
      auxiliaryWidth:()=>320,
      auxiliaryHeight:()=>240,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='CreateToolbarEx')return 0x1111;
        if(address==='CreateWindowExA'){
          return 0x2000+calls.filter(([name])=>name==='CreateWindowExA').length;
        }
        if(address==='409c11'||address==='409bf2')return 0x16;
        return 0;
      }
    };
    expect(nativeQueryPopupToolbar476203(state,'main',host)).toBe(true);
    expect(state.window).toBe(0x1111);
    expect(state.updateValue).toBe(0);
    expect(calls.map(([address])=>address)).toEqual([
      'CreateToolbarEx','46280a',
      'CreateWindowExA','46280a','SetParent','MoveWindow','462b2c',
      'CreateWindowExA','46280a','SetParent','MoveWindow','462b2c',
      'CreateWindowExA','46280a','SetParent','MoveWindow','462b2c',
      '40971d','409c11','409bf2','CreateWindowExA','46280a','40a51c',
      '46305a',
      '40971d','409c11','409bf2','CreateWindowExA','46280a','40a51c',
      '46305a'
    ]);
    expect(calls[0]).toEqual([
      'CreateToolbarEx','main',0x50000100,0x71,0x0d,0x004b6a60,
      0x6a,0x0048e9b0,10,0x18,0x1c,0,0,0x14
    ]);
    const listCreates=calls.filter(([address])=>address==='CreateWindowExA')
      .map(call=>call.slice(1,14));
    expect(listCreates).toEqual([
      [0,0x0048e6b4,0x004b6908,0x5000100e,
        0x10e,2,642,482,0x1111,0,0x004b6a60,0],
      [0,0x0048e6b4,0x004b6908,0x5000100e,
        0x1bf,2,322,242,0x1111,0,0x004b6a60,0],
      [0,0x0048e6b4,0x004b6908,0x5000100e,
        0x156,0x19,202,10,0x1111,0,0x004b6a60,0],
      [0,0x0048e6bc,0x004b690c,0x4000000e,
        0x142,0x16,22,22,0x1111,0,0x004b6a60,0],
      [0,0x0048e6bc,0x004b690c,0x4000000e,
        0x222,0x16,22,22,0x1111,0,0x004b6a60,0]
    ]);
    expect(state.lists[0].window).toBe(0x2001);
    expect(state.images[1].window).toBe(0x2005);

    calls.length=0;
    expect(nativeQueryPopupToolbar476203(state,'main',host)).toBe(true);
    expect(calls).toEqual([]);
  });

  it('uses the 0x462F79 DC branch when an image control starts at depth one',()=>{
    const calls:unknown[][]=[];
    const state={window:0,depth:1,tile:tile()};
    nativeCreateImageControl462f79(
      state,'toolbar',0x15e,10,20,1,{
        isWindow:window=>window!==0,
        call:(address:string,...args:unknown[])=>{
          calls.push([address,...args]);
          if(address==='409c11')return 0x18;
          if(address==='409bf2')return 0x20;
          if(address==='CreateWindowExA')return 0x3333;
          if(address==='GetDC')return 0x4444;
          return 0;
        }
      }
    );
    expect(state.window).toBe(0x3333);
    expect(calls.map(([address])=>address)).toEqual([
      '40971d','409c11','409bf2','CreateWindowExA','46280a',
      'GetDC','409b08','ReleaseDC','46305a'
    ]);
    expect(calls[0]).toEqual(['40971d',state.tile,0x004b6a60,0x15e]);
    expect(calls[3]).toEqual([
      'CreateWindowExA',0,0x0048e6bc,0x004b690c,0x4000000e,
      10,20,0x20,0x18,'toolbar',0,0x004b6a60,0
    ]);
    expect(calls.slice(5)).toEqual([
      ['GetDC',0x3333],
      ['409b08',state.tile,0x4444],
      ['ReleaseDC',0x3333,0x4444],
      ['46305a',state,1]
    ]);
  });

  it('tracks popup list and image control depth with native restore calls',()=>{
    const calls:unknown[][]=[];
    const listState={
      window:'list',childWindow:'image',depth:0,color:7,tile:tile()
    };
    let windowValid=true;
    let childVisible=false;
    const listHost:NativeListSuspendHost={
      isWindow:()=>windowValid,
      isWindowVisible:()=>childVisible,
      clientRect:()=>({left:0,top:0,right:2,bottom:2}),
      swapHeapState:(value:unknown)=>value,
      allocate:()=>undefined,
      getDC:()=> 'dc',
      releaseDC:()=>{},
      sendMessage:()=>0,
      showWindow:()=>{},
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return 0;
      },
      tileCleanupHost:()=>tileCleanupHost()
    };
    nativeSuspendListPanel462d7c(listState,listHost);
    expect(listState.depth).toBe(1);
    expect(calls).toEqual([]);

    listState.depth=0;
    childVisible=true;
    nativeSuspendListPanel462d7c(listState,listHost);
    expect(listState.depth).toBe(1);
    expect(calls).toEqual([]);

    calls.length=0;
    const listResumeHost:NativeListResumeHost={
      isWindow:()=>windowValid,
      sendMessage:()=>0,
      showWindow:()=>{},
      setWindowPos:()=>{},
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return 0;
      },
      tileCleanupHost:()=>tileCleanupHost()
    };
    nativeResumeListPanel462dc9(listState,listResumeHost);
    expect(listState.depth).toBe(0);
    expect(calls).toEqual([]);
    calls.length=0;
    nativeResumeListPanel462dc9(listState,listResumeHost);
    expect(listState.depth).toBe(0);
    expect(calls).toEqual([]);

    const tileBytes=new Uint8Array(0x24);
    new DataView(tileBytes.buffer).setUint32(0,1,true);
    new DataView(tileBytes.buffer).setUint32(4,1,true);
    const tileInfo=new Uint8Array(0x28);
    new DataView(tileInfo.buffer).setUint16(0x0e,16,true);
    const imageState={
      window:'image',depth:0,
      tile:{bytes:tileBytes,info:tileInfo,pixels:new Uint8Array(16)}
    };
    const imageCalls:string[]=[];
    const tileDibHost={
      createDibBitmap:(dc:unknown)=>{
        imageCalls.push(`dib:${String(dc)}`);return 0x1234;
      },
      deleteObject:()=>{}
    };
    const tileColorHost={
      createDisplayDC:()=>{
        imageCalls.push('displayDC');return 'display';
      },
      deviceCaps:()=>8,
      deleteDC:()=>imageCalls.push('deleteDisplayDC'),
      createDibBitmap:(dc:unknown)=>{
        imageCalls.push(`colorDib:${String(dc)}`);return 0x5678;
      },
      deleteObject:()=>{},
      createBitmap:()=>0,
      allocate:()=>({handle:0,bytes:new Uint8Array(1)}),
      free:()=>{},
      showError:()=>{}
    };
    const imageHost:NativeImageControlHost={
      isWindow:()=>windowValid,
      getDC:()=>{
        imageCalls.push('getDC');
        return 'dc';
      },
      releaseDC:()=>imageCalls.push('releaseDC'),
      invalidateRect:()=>imageCalls.push('invalidate'),
      updateWindow:()=>imageCalls.push('update'),
      tileDibHost:()=>tileDibHost,
      tileColorHost:()=>tileColorHost
    };
    nativeSuspendImageControl46308d(imageState,imageHost);
    expect(imageState.depth).toBe(1);
    expect(imageCalls).toEqual([
      'getDC','dib:dc','releaseDC','invalidate','update'
    ]);
    imageCalls.length=0;
    nativeResumeImageControl463111(imageState,imageHost);
    expect(imageState.depth).toBe(0);
    expect(imageCalls).toEqual([
      'displayDC','colorDib:display','deleteDisplayDC','invalidate','update'
    ]);
  });

  it('runs the 0x462BDE/0x462CF4 list image transaction in native order',()=>{
    const calls:unknown[][]=[];
    const swaps:unknown[]=[];
    const messages:unknown[][]=[];
    const buffer=new Uint8Array(4);
    const state={
      window:'list',childWindow:'image',depth:0,color:9,tile:sizedTile()
    };
    const suspendHost:NativeListSuspendHost={
      isWindow:()=>true,
      isWindowVisible:()=>true,
      clientRect:()=>({left:10,top:20,right:12,bottom:22}),
      swapHeapState:(value:unknown)=>{
        swaps.push(value);
        return 'previous';
      },
      allocate:size=>{
        expect(size).toBe(4);
        return buffer;
      },
      getDC:()=> 'dc',
      releaseDC:()=>calls.push(['releaseDC']),
      sendMessage:(_window,message,wParam,lParam)=>{
        messages.push(['sent',message,wParam,lParam]);
        return 1;
      },
      showWindow:(_window,command)=>calls.push(['show',command]),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return address==='409b08'?0x1234:0;
      },
      tileCleanupHost:()=>tileCleanupHost()
    };
    nativeSuspendListPanelImage462bde(state,suspendHost);
    expect(swaps).toEqual([0,'previous']);
    expect(messages).toEqual([['sent',0x172,0,0x1234]]);
    expect(calls).toEqual([
      ['47cae3',9],
      ['47e251',0,0,2,2,buffer],
      ['40979d',state.tile,buffer,2,2],
      ['409b08',state.tile,'dc'],
      ['releaseDC'],
      ['show',0],
      ['47cae3',0],
      ['481020',buffer]
    ]);

    const resize:unknown[]=[];
    const resumeHost:NativeListResumeHost={
      isWindow:()=>true,
      sendMessage:(_window,message,wParam,lParam)=>{
        messages.push(['restore',message,wParam,lParam]);
        return message===0x173?1:0;
      },
      showWindow:(_window,command)=>resize.push(['show',command]),
      setWindowPos:(_window,_after,x,y,width,height,flags)=>
        resize.push([x,y,width,height,flags]),
      call:(address:string)=>address==='409c11'
        ?0x10
        :address==='409bf2'?0x20:resize.push([address]),
      tileCleanupHost:()=>tileCleanupHost()
    };
    nativeRestoreListPanelImage462cf4(state,resumeHost);
    expect(messages.slice(-2)).toEqual([
      ['restore',0x173,0,0],['restore',0x172,0,0]
    ]);
    expect(resize).toEqual([
      ['show',5],[0,0,0x22,0x12,0x26]
    ]);
  });

  it('guards 0x462E1A by positive depth and uses the alternate tile initializer',()=>{
    const calls:unknown[][]=[];
    const buffer=new Uint8Array(6);
    const state={
      window:'panel',childWindow:'child',depth:0,color:4,tile:tile()
    };
    const host={
      isWindow:()=>true,
      isWindowVisible:()=>true,
      clientRect:()=>({left:0,top:0,right:3,bottom:2}),
      swapHeapState:(value:unknown)=>value,
      allocate:()=>buffer,
      getDC:()=> 'dc',
      releaseDC:()=>calls.push(['releaseDC']),
      sendMessage:(_window:unknown,message:number,wParam:number,lParam:unknown)=>
        calls.push(['message',message,wParam,lParam]),
      showWindow:(_window:unknown,command:number)=>
        calls.push(['show',command]),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return address==='409b08'?0x7777:0;
      },
      tileCleanupHost:()=>tileCleanupHost()
    };
    nativeSuspendListPanelImage462e1a(state,host);
    expect(calls).toEqual([]);
    state.depth=1;
    nativeSuspendListPanelImage462e1a(state,host);
    expect(calls).toEqual([
      ['47cae3',4],
      ['47e251',0,0,3,2,buffer],
      ['40995f',state.tile,buffer,3,2],
      ['409b08',state.tile,'dc'],
      ['message',0x172,0,0x7777],
      ['releaseDC'],
      ['show',0],
      ['47cae3',0],
      ['481020',buffer]
    ]);
  });

  it('dispatches 0x462B2C visibility and repaints through 0x463183',()=>{
    const calls:unknown[][]=[];
    const state={
      window:'list',childWindow:'child',depth:0,color:3,tile:tile()
    };
    const listHost={
      isWindow:()=>true,
      isWindowVisible:()=>true,
      clientRect:()=>({left:0,top:0,right:1,bottom:1}),
      swapHeapState:(value:unknown)=>value,
      allocate:()=>undefined,
      getDC:()=> 'dc',
      releaseDC:()=>{},
      sendMessage:(_window:unknown,message:number)=>message===0x173?1:0,
      showWindow:(_window:unknown,command:number)=>
        calls.push(['show',command]),
      setWindowPos:(_window:unknown,_after:unknown,x:number,y:number,
        width:number,height:number,flags:number)=>
        calls.push(['position',x,y,width,height,flags]),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        const value=address==='409c11'?0x10:address==='409bf2'?0x20:0;
        return value;
      },
      tileCleanupHost:()=>tileCleanupHost()
    };
    nativeSetListPanelVisibility462b2c(state,1,listHost);
    expect(calls).toEqual([['show',5]]);

    calls.length=0;
    state.depth=1;
    nativeSetListPanelVisibility462b2c(state,0,listHost);
    expect(calls).toEqual([
      ['show',0],['409c11',state.tile],['409bf2',state.tile],
      ['position',0,0,0x22,0x12,0x26]
    ]);

    const imageCalls:unknown[][]=[];
    const imageState={window:'image',tile:tile()};
    let visible=true;
    const imageHost:NativeImageRedrawHost={
      isWindowVisible:()=>visible,
      getDC:()=> 'dc',
      releaseDC:()=>imageCalls.push(['releaseDC']),
      createCompatibleDC:()=> 'compatible',
      deleteDC:()=>imageCalls.push(['deleteDC']),
      selectObject:(dc,object)=>imageCalls.push(['select',dc,object]),
      call:(address:string,...args:unknown[])=>{
        imageCalls.push([address,...args]);
        if(address==='409c11')return 0x10;
        if(address==='409bf2')return 0x20;
        if(address==='472840')return 0x2222;
        return 0;
      }
    };
    nativeRedrawImageControl463183(imageState,1,imageHost);
    expect(imageCalls.slice(0,2)).toEqual([
      ['472840',imageState.tile],['select','compatible',0x2222]
    ]);
    expect(imageCalls.filter(([name])=>name==='BitBlt')).toEqual([
      ['BitBlt','dc',0,0,0x20,0x10,'compatible',0,0,0x550009],
      ['BitBlt','dc',0,0,0x20,0x10,'compatible',0,0,0x8800c6],
      ['BitBlt','dc',0,0,0x20,0x10,'compatible',0,0,0x550009]
    ]);
    expect(imageCalls.slice(-2)).toEqual([['deleteDC'],['releaseDC']]);

    imageCalls.length=0;
    nativeRedrawImageControl463183(imageState,0,imageHost);
    expect(imageCalls).toEqual([
      ['40a1c2',imageState.tile,'dc',0,0,0,1],['releaseDC']
    ]);
    visible=false;
    imageCalls.length=0;
    nativeRedrawImageControl463183(imageState,1,imageHost);
    expect(imageCalls).toEqual([]);
  });

  it('suspends and resumes the 0x475EFA five-control owner in order',()=>{
    const calls:string[]=[];
    const locks:unknown[]=[];
    const state:NativePopupOwnerControlState={
      window:'owner',
      lists:[
        {window:'l0',childWindow:'c0',depth:1,color:0,tile:tile()},
        {window:'l1',childWindow:'c1',depth:1,color:0,tile:tile()},
        {window:'l2',childWindow:'c2',depth:1,color:0,tile:tile()}
      ],
      images:[
        {window:'i0',depth:1,tile:tile()},
        {window:'i1',depth:1,tile:tile()}
      ]
    };
    let valid=true;
    const host={
      isWindow:()=>valid,
      isWindowVisible:()=>false,
      clientRect:()=>({left:0,top:0,right:1,bottom:1}),
      swapHeapState:(value:unknown)=>value,
      allocate:()=>undefined,
      getDC:()=> 'dc',
      releaseDC:()=>{},
      sendMessage:()=>0,
      showWindow:()=>{},
      setWindowPos:()=>{},
      invalidateRect:()=>{},
      updateWindow:()=>{},
      lockWindowUpdate:(window:unknown)=>locks.push(window),
      call:(address:string)=>calls.push(address),
      tileCleanupHost:()=>tileCleanupHost(),
      tileDibHost:()=>({
        createDibBitmap:()=>0,deleteObject:()=>{}
      }),
      tileColorHost:()=>({
        createDisplayDC:()=>0,deviceCaps:()=>0,deleteDC:()=>{},
        createDibBitmap:()=>0,deleteObject:()=>{},createBitmap:()=>0,
        allocate:()=>({handle:0,bytes:new Uint8Array(1)}),
        free:()=>{},showError:()=>{}
      })
    };
    nativeSuspendPopupOwnerControls475efa(state,host);
    expect(state.lists.map(({depth})=>depth)).toEqual([2,2,2]);
    expect(state.images.map(({depth})=>depth)).toEqual([2,2]);

    nativeResumePopupOwnerControls475f45(state,host);
    expect(state.lists.map(({depth})=>depth)).toEqual([1,1,1]);
    expect(state.images.map(({depth})=>depth)).toEqual([1,1]);
    expect(locks).toEqual(['owner',undefined]);
    expect(calls).toEqual([]);

    locks.length=0;
    nativeResumePopupOwnerControls475f45(state,host);
    expect(state.lists.map(({depth})=>depth)).toEqual([0,0,0]);
    expect(state.images.map(({depth})=>depth)).toEqual([0,0]);
    expect(locks).toEqual(['owner',undefined]);
    expect(calls).toEqual([]);

    valid=false;
    locks.length=0;
    nativeResumePopupOwnerControls475f45(state,host);
    expect(locks).toEqual([]);
  });

  it('preserves 0x47EABA paint-hook assignment',()=>{
    const state:{paintHook:((visible:boolean)=>void)|undefined}={paintHook:undefined};
    const hook=(visible:boolean)=>void visible;
    nativeSetWindowPaintHook(state,hook);
    expect(state.paintHook).toBe(hook);
    nativeSetWindowPaintHook(state,undefined);
    expect(state.paintHook).toBeUndefined();
  });

  it('clamps 0x4262A2 cursor modes and applies them only to the active window',()=>{
    const state={window:undefined as unknown,mode:0};
    nativeSetCursorMode(state,'window',0x17);
    expect(state).toEqual({window:'window',mode:0x17});
    nativeSetCursorMode(state,'other',0x18);
    expect(state).toEqual({window:'other',mode:0x0c});
    const cursors:number[]=[];
    nativeApplyCursorMode(state,{
      activeWindow:()=> 'window',
      setCursor:index=>cursors.push(index)
    });
    expect(cursors).toEqual([]);
    nativeApplyCursorMode(state,{
      activeWindow:()=> 'other',
      setCursor:index=>cursors.push(index)
    });
    expect(cursors).toEqual([0x0c]);
  });

  it('restores 0x426066 cursor visibility only once',()=>{
    const state={visible:0};
    const commands:number[]=[];
    nativeRestoreCursorVisibility(state,{
      showCursor:command=>commands.push(command)
    });
    nativeRestoreCursorVisibility(state,{
      showCursor:command=>commands.push(command)
    });
    expect(commands).toEqual([1]);
    expect(state.visible).toBe(1);
  });

  it('tests main, tooltip and roster rectangles in 0x47C156 order',()=>{
    const events:string[]=[];
    const host={
      refreshCursor:(state:{cursorX:number;cursorY:number},_window:unknown)=>{
        state.cursorX=20;state.cursorY=30;events.push('refresh');
      },
      clientToScreen:(_window:unknown,point:{x:number;y:number})=>{
        events.push('screen');return{x:point.x+100,y:point.y+200};
      },
      windowRect:(window:unknown)=>{
        events.push(`rect:${String(window)}`);
        return window==='main'
          ?{left:100,top:200,right:300,bottom:400}
          :window==='tooltip'
            ?{left:110,top:220,right:130,bottom:240}
            :{left:0,top:0,right:1,bottom:1};
      },
      isWindowVisible:(window:unknown)=>{
        events.push(`visible:${String(window)}`);
        return window==='tooltip';
      }
    };
    expect(nativeWindowOverlapsCursor(
      {cursorX:0,cursorY:0},'main','tooltip','roster',host
    )).toBe(1);
    expect(events).toEqual([
      'refresh','screen','rect:main','visible:tooltip','rect:tooltip'
    ]);
    events.length=0;
    expect(nativeWindowOverlapsCursor(
      {cursorX:0,cursorY:0},'main','tooltip','roster',{
        ...host,
        refreshCursor:state=>{state.cursorX=0;state.cursorY=0;},
        clientToScreen:(_window,point)=>({x:point.x,y:point.y})
      }
    )).toBe(0);
    expect(events).toEqual(['rect:main']);
  });

  it('selects 0x42B81B cursor modes from overlap and runtime height',()=>{
    const apply=()=>{};
    const base={
      pumpOne:()=>{},
      activeWindow:()=> 'main',
      mainWindow:'main',
      tooltipWindow:'tooltip',
      rosterWindow:'roster',
      runtimeMode:{bytes:Uint8Array.of(0)},
      cursorX:10,
      cursorY:10,
      clientRect:()=>({left:0,top:0,right:100,bottom:100}),
      cursorMode:{window:undefined as unknown,mode:-1},
      applyCursor:apply,
      refreshCursor:(state:{cursorX:number;cursorY:number})=>{
        state.cursorX=base.cursorX;state.cursorY=base.cursorY;
      },
      clientToScreen:(_window:unknown,point:{x:number;y:number})=>point,
      windowRect:()=>({left:0,top:0,right:100,bottom:100}),
      isWindowVisible:()=>false
    };
    nativeRefreshCursorMode42b81b(1,base);
    expect(base.cursorMode.mode).toBe(1);
    base.cursorY=50;
    nativeRefreshCursorMode42b81b(1,base);
    expect(base.cursorMode.mode).toBe(0x0c);
  });

  it('runs the 0x42C733 threshold and bottom-panel toggle loop',()=>{
    const calls:unknown[][]=[];
    let actions=0;
    const state={
      window:'main',
      cursorMode:{window:undefined as unknown,mode:0}
    };
    nativeRunLowPixelCursorLoop42c733(state,{
      clientRect:()=>({left:0,top:0,right:200,bottom:100}),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='42c56b')return ++actions===2?1:0;
        if(address==='425c26')return 100;
        if(address==='425c37')return 50;
        if(address==='40b922')return 0;
        if(address==='42f7f0')return 1;
        return 0;
      }
    });
    expect(calls).toEqual([
      ['SendMessageA','main',0x202,0,0],
      ['42b81b',10],['42c600'],['42c4cb',3],
      ['42c56b'],['47eac4'],['425c26',0x00497fb0],
      ['425c37',0x00497fb0],['40b922'],['42f7f0',0x004b1b18],
      ['42b81b',11],['42c4cb',3],['42c56b'],
      ['42c600'],['42b81b',0]
    ]);
  });

  it('paces 0x42C646 with the timer, gate, cursor and pump order',()=>{
    const calls:string[]=[];
    let now=0;
    const cursorRecord={bytes:new Uint8Array(0x20)};
    new DataView(cursorRecord.bytes.buffer).setInt32(0x18,10,true);
    new DataView(cursorRecord.bytes.buffer).setInt32(0x1c,50,true);
    const cursorMode={window:undefined as unknown,mode:-1};
    nativePaceAnimatedFrames(1,{
      drainMouse:()=>calls.push('drain-mouse'),
      drainKeyboard:()=>calls.push('drain-keyboard'),
      timer:{value:0},
      gate:()=>{calls.push('gate');return 0;},
      pumpOne:()=>{calls.push('pump');now+=100;},
      cursorRecord,
      mainWindow:'main',
      runtimeMode:{bytes:Uint8Array.of(3)},
      clientRect:()=>({left:0,top:0,right:100,bottom:100}),
      cursorMode,
      applyCursor:()=>{
        calls.push(`cursor:${cursorMode.mode}`);
        nativeApplyCursorMode(cursorMode,{
          activeWindow:()=> 'main',
          setCursor:index=>calls.push(`set-cursor:${index}`)
        });
      },
      nowMs:()=>now
    });
    expect(calls).toEqual([
      'drain-mouse','drain-keyboard','gate','pump',
      'cursor:12','set-cursor:12'
    ]);
  });

  it('sends 0x102A to the embedded 0x46403F list control',()=>{
    const calls:unknown[][]=[];
    nativeRefreshChildList({control:'list'},{
      sendMessage:(control,message,wParam,lParam)=>{
        calls.push([control,message,wParam,lParam]);
      }
    });
    expect(calls).toEqual([['list',0x102a,0,0]]);
  });

  it('drains both 0x47EAF5 message-pump modes',()=>{
    const keys=queue();
    let pumped=0;
    nativeDrainWindowMessages(1,keys,{flags:0},{
      pumpOne:()=>{
        pumped++;
        if(pumped<=2)nativeEnqueueWindowKey(keys,0x4c00+pumped);
      },
      peekMessage:()=>undefined,
      translateMessage:()=>{},
      dispatchMessage:()=>{}
    });
    expect(pumped).toBe(3);
    expect(keys.count).toBe(0);

    const messages=[
      {message:0x201,wParam:1,lParam:2},
      {message:0x100,wParam:65,lParam:3},
      {message:0x204,wParam:2,lParam:4}
    ];
    const calls:string[]=[];
    const mouse={flags:0};
    nativeDrainWindowMessages(2,keys,mouse,{
      pumpOne:()=>{},
      peekMessage:()=>messages.shift(),
      translateMessage:message=>calls.push(`translate:${message.message}`),
      dispatchMessage:message=>calls.push(`dispatch:${message.message}`)
    });
    expect(mouse.flags).toBe(3);
    expect(calls).toEqual([
      'translate:0','dispatch:0','translate:256','dispatch:256',
      'translate:0','dispatch:0'
    ]);
  });

  it('preserves the 0x47F220 bounded queue and wrapping',()=>{
    const keys=queue();
    for(let value=0;value<20;value++)nativeEnqueueWindowKey(keys,value);
    expect(keys.count).toBe(16);
    expect(keys.writeIndex).toBe(0);
    expect([...keys.buffer]).toEqual(Array.from({length:16},(_,index)=>index));
  });

  it('preserves 0x47F210/0x47F24B key translation',()=>{
    const calls:number[]=[];
    const host={enqueue:(value:number)=>calls.push(value)};
    nativeEnqueueWindowCommand(0x1234,host);
    for(const key of [0x21,0x22,0x23,0x24,0x25,0x26,0x27,0x28,0x2d,0x2e,
      0x70,0x75,0x79,0x41,0x46,0x20]){
      nativeTranslateWindowKey(key,host);
    }
    expect(calls).toEqual([
      0x34,0x4900,0x5100,0x4f00,0x4700,0x4b00,0x4800,0x4d00,0x5000,
      0x5200,0x5300,0x3b00,0x3b05,0x3b09
    ]);
  });

  it('preserves 0x47D107 graphics cleanup order',()=>{
    const calls:string[]=[];
    const state={surfaces:[1,2],palette:{id:1} as unknown};
    nativeCleanupWindowGraphics(state,{
      releaseSurface:(index)=>calls.push(`release:${index}`),
      clearSurface:(index)=>calls.push(`clear:${index}`),
      restoreMapMode:()=>calls.push('map'),
      restoreObject:(kind)=>calls.push(`restore:${kind}`),
      deleteObject:(kind)=>calls.push(`delete:${kind}`),
      deleteDeviceContext:()=>calls.push('dc')
    });
    expect(calls).toEqual([
      'release:0','clear:0','release:1','clear:1','map',
      'restore:a','restore:b','delete:surface','dc','delete:backing',
      'delete:palette'
    ]);
    expect(state.palette).toBeUndefined();
  });

  it('preserves 0x47EF5F message branches and returns',()=>{
    const calls:string[]=[];
    const state:NativeRootWindowProcState={
      keyboard:queue(),quitCode:9,menuActive:false,mouseFlags:0,
      paintHook:(visible)=>calls.push(`paintHook:${visible}`),
      palette:{id:1},paletteSyncEnabled:true,surfaces:[1,2]
    };
    const host:NativeRootWindowProcHost={
      defWindowProc:(_window,message)=>calls.push(`default:${message}`) as never,
      cleanupGraphics:()=>calls.push('cleanup'),
      postQuit:(code)=>calls.push(`quit:${code}`),
      beginPaint:()=>{calls.push('begin');return 'dc';},
      selectPalette:()=>calls.push('selectPalette'),
      realizePalette:()=>{calls.push('realize');return 5;},
      endPaint:()=>calls.push('end'),
      findSurface:()=>{calls.push('find');return 1;},
      blitSurface:(index,x,y,width,height)=>
        calls.push(`blit:${index}:${x}:${y}:${width}:${height}`),
      surfaceWidth:(index)=>{calls.push(`width:${index}`);return 400;},
      surfaceHeight:(index)=>{calls.push(`height:${index}`);return 300;},
      invalidate:()=>calls.push('invalidate'),
      restoreMenuResources:()=>calls.push('restoreMenu'),
      rebuildPalette:()=>calls.push('rebuildPalette'),
      applyPalette:(index)=>calls.push(`palette:${index}`),
      getContext:()=>{calls.push('getDC');return 'dc2';},
      releaseContext:()=>calls.push('releaseDC')
    };
    const window={id:'window'};

    nativeRootWindowProc(state,window,2,0,0,host);
    nativeRootWindowProc(state,window,7,0,0,host);
    nativeRootWindowProc(state,window,6,1,0,host);
    nativeRootWindowProc(state,window,0x0f,0,0,host);
    nativeRootWindowProc(state,window,0x100,0x21,0,host);
    nativeRootWindowProc(state,window,0x102,0x1122,0,host);
    nativeRootWindowProc(state,window,0x201,0,0,host);
    nativeRootWindowProc(state,window,0x204,0,0,host);
    nativeRootWindowProc(state,window,0x202,0,0,host);
    nativeRootWindowProc(state,window,0x205,0,0,host);
    nativeRootWindowProc(state,window,5,1,0,host);
    nativeRootWindowProc(state,window,5,0,0,host);
    nativeRootWindowProc(state,window,0x311,window,0,host);
    expect(nativeRootWindowProc(state,window,0x311,{},0,host)).toBe(5);

    expect(state.mouseFlags).toBe(0);
    expect([...state.keyboard.buffer.slice(0,2)]).toEqual([0x4900,0x22]);
    expect(calls).toEqual([
      'cleanup','quit:9',
      'invalidate',
      'paintHook:true','default:6',
      'begin','selectPalette','realize','find','width:1','height:1',
      'blit:1:0:0:400:300','end',
      'default:513','default:516','default:514','default:517',
      'default:5',
      'restoreMenu','default:5',
      'default:785',
      'palette:0','palette:1','getDC','selectPalette','realize',
      'releaseDC','invalidate'
    ]);
  });
});
