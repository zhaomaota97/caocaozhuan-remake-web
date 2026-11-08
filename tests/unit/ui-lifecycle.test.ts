import {describe,expect,it} from 'vitest';
import {
  nativeConstructUiObject472f50,
  nativeConstructUiObject4730d0,
  nativeCreateApplicationWindow475264,
  nativeApplyMaximizedWindow47bb9f,
  nativeCreateGlobalToolbar4761d9,
  nativeCreateToolbar476063,
  nativeInitializeCommonControls476894,
  nativeStartApplication4755b4,
  nativeRecoverAlternateUi474ba7,
  nativeRecreateGlobalToolbar47645e
} from '../../src/native/functions/uiLifecycle';

function dword(bytes:Uint8Array,offset:number):number{
  return new DataView(
    bytes.buffer,bytes.byteOffset,bytes.byteLength
  ).getUint32(offset,true);
}

describe('native UI lifecycle',()=>{
  it('constructs both 0x472F50 vectors before writing object fields',()=>{
    const state={bytes:new Uint8Array(0x100)};
    const calls:unknown[][]=[];
    nativeConstructUiObject472f50(state,{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(calls[0]?.[0]).toBe('403380');
    expect(calls[1]?.[0]).toBe('481440');
    expect(dword(state.bytes,0)).toBe(0x00487278);
    expect(dword(state.bytes,0x20)).toBe(0);
    expect(dword(state.bytes,0x24)).toBe(0);
    expect(dword(state.bytes,0x2c)).toBe(0);
    expect(state.bytes[0x28]).toBe(3);
    calls.length=0;
    nativeConstructUiObject4730d0(state,{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(dword(state.bytes,0)).toBe(0x00487400);
    expect(calls.filter(([address])=>address==='403380')).toHaveLength(1);
    expect(calls.filter(([address])=>address==='481440')).toHaveLength(1);
  });

  it('creates the alternate UI only from a null global handle',()=>{
    const calls:string[]=[];
    const host={
      call:(address:string)=>{
        calls.push(address);
        return address==='474af0'?1:0;
      }
    };
    nativeRecoverAlternateUi474ba7({alternateWindow:0},host);
    expect(calls).toEqual(['474af0','47c0e9','42b7b7']);
    calls.length=0;
    nativeRecoverAlternateUi474ba7({alternateWindow:'window'},host);
    expect(calls).toEqual([]);
  });

  it('creates the 0x476063 toolbar and all three child controls',()=>{
    const state={
      parent:'parent',window:0 as unknown,
      childA:{id:'a'},childB:{id:'b'},childC:{id:'c'}
    };
    const calls:unknown[][]=[];
    nativeCreateToolbar476063(state,{
      moduleHandle:'module',
      isWindow:()=>false,
      showWindow:()=>{},
      destroyWindow:()=>{},
      initCommonControls:()=>{},
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='46359e')state.window='toolbar';
        return 0;
      }
    });
    expect(state.window).toBe('toolbar');
    expect(calls.map(([address])=>address)).toEqual([
      '46359e','46367b','462a32','462a32','462a32'
    ]);
    expect(calls[0]?.slice(2,7)).toEqual([
      'parent',0x50000100,0x71,0x0d,'module'
    ]);
  });

  it('preserves global toolbar create and recreate order',()=>{
    const calls:unknown[][]=[];
    const global={window:0 as unknown};
    const state={
      parent:null as unknown,window:'created' as unknown,
      childA:null,childB:null,childC:null
    };
    const host={
      moduleHandle:'module',
      isWindow:(window:unknown)=>window==='created',
      showWindow:(window:unknown,command:number)=>{
        calls.push(['show',window,command]);
      },
      destroyWindow:(window:unknown)=>{
        calls.push(['destroy',window]);
      },
      initCommonControls:()=>{},
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    };
    expect(nativeCreateGlobalToolbar4761d9(
      global,'main',state,host
    )).toBe(true);
    expect(global.window).toBe('created');
    calls.length=0;
    nativeRecreateGlobalToolbar47645e(
      global,'main',state,host
    );
    expect(calls[0]).toEqual(['show','created',0]);
    expect(calls[1]).toEqual(['destroy','created']);
    expect(calls).toContainEqual(['SendMessageA','created',5,0,0]);
    expect(calls.at(-1)).toEqual(['4759bc',0]);
  });

  it('initializes common controls before reporting toolbar success',()=>{
    const calls:string[]=[];
    expect(nativeInitializeCommonControls476894('parent',{
      initCommonControls:()=>calls.push('init'),
      createToolbar:(parent:unknown)=>{
        calls.push(`create:${String(parent)}`);
        return true;
      },
      call:(address:string)=>{calls.push(address);return 0;}
    })).toBe(0);
    expect(calls).toEqual(['init','create:parent','4759bc']);
    expect(nativeInitializeCommonControls476894('parent',{
      initCommonControls:()=>{},
      createToolbar:()=>false,
      call:()=>0
    })).toBe(-1);
  });

  it('applies the 0x47BB9F maximized size and title order',()=>{
    const calls:unknown[][]=[];
    nativeApplyMaximizedWindow47bb9f({
      mainWindow:'main',toolbarWindow:'toolbar'
    },{
      isIconic:()=>true,
      showWindow:(window:unknown,command:number)=>{
        calls.push(['show',window,command]);
      },
      setWindowPosition:(
        window:unknown,x:number,y:number,
        width:number,height:number,flags:number
      )=>{
        calls.push(['position',window,x,y,width,height,flags]);
      },
      sendMessage:(
        window:unknown,message:number,wParam:number,lParam:number
      )=>{
        calls.push(['send',window,message,wParam,lParam]);return 0;
      },
      setWindowTextBytes:(window:unknown,text:Uint8Array)=>{
        calls.push(['title',window,[...text]]);
      },
      updateWindow:(window:unknown)=>{
        calls.push(['update',window]);
      },
      maxTrackRect:()=>({left:1,top:2,right:641,bottom:482}),
      call:()=>0
    });
    expect(calls).toEqual([
      ['show','main',9],
      ['position','main',0,0,640,481,0x62],
      ['send','toolbar',5,0,640|(480*256)],
      ['title','main',[0xc8,0xfd,0xb9,0xfa,0xd6,0xbe,0xb2,0xdc,0xb2,0xd9,0]],
      ['update','main']
    ]);
  });

  it('preserves the 0x4755B4 startup sequence and captured return',()=>{
    const calls:unknown[][]=[];
    const host={
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return address==='475264'?1:0;
      }
    };
    expect(nativeStartApplication4755b4(
      'instance',2,{...host,capturedReturnValue:9}
    )).toBe(9);
    expect(calls.map(([address])=>address)).toEqual([
      '475264','47eaba','42b941','425fa8'
    ]);
    calls.length=0;
    expect(nativeStartApplication4755b4('instance',2,{
      ...host,capturedReturnValue:7
    })).toBe(7);
    calls.length=0;
    expect(nativeStartApplication4755b4('instance',2,{
      call:()=>0
    } as never)).toBe(0);
    expect(calls).toEqual([]);
  });

  it('creates the 0x475264 application window in native order',()=>{
    const calls:unknown[][]=[];
    const state={
      moduleHandle:null as unknown,
      mainWindow:null as unknown
    };
    const host={
      findExistingWindow:()=>0,
      sendMessage:()=>0,
      isIconic:()=>false,
      lastActivePopup:()=>0,
      bringWindowToTop:()=>{},
      showMessageDialog:(id:number)=>calls.push(['message',id]),
      setModuleHandle:(module:unknown)=>calls.push(['module',module]),
      acquireScreenDC:()=> 'dc',
      deviceBitsPerPixel:()=>8,
      releaseScreenDC:(dc:unknown)=>calls.push(['release-dc',dc]),
      registerWindowClass:(
        style:number,procedure:string,module:unknown,
        iconId:number,background:number,menuName:string,className:string
      )=>{
        calls.push([
          'class',style,procedure,module,iconId,background,menuName,className
        ]);
        return true;
      },
      workArea:()=>({left:0,top:0,right:1024,bottom:768}),
      setSourceExtent:(width:number,height:number)=>{
        calls.push(['source',width,height]);
      },
      createMainWindow:(module:unknown,style:number)=>{
        calls.push(['create',module,style]);return 'main-window';
      },
      systemMetrics:()=>({
        workLeft:0,workTop:0,workRight:1024,workBottom:768,
        left:0,top:0,right:1024,bottom:768
      }),
      setWindowRect:(
        window:unknown,x:number,y:number,
        width:number,height:number,reason:number
      )=>calls.push(['window',window,x,y,width,height,reason]),
      setScreenExtent:(width:number,height:number)=>{
        calls.push(['screen',width,height]);
      },
      setWorkspaceRect:(width:number,height:number)=>{
        calls.push(['workspace',width,height]);
      },
      adjustWindowRect:(width:number,height:number,enabled:boolean)=>{
        calls.push(['adjust',width,height,enabled]);
      },
      createCursors:()=>true,
      initializeInput:()=>true,
      initializeCommonControls:()=>true,
      setTimer:(window:unknown,id:number,milliseconds:number)=>{
        calls.push(['timer',window,id,milliseconds]);
      }
    };
    expect(nativeCreateApplicationWindow475264(
      state,'module',0,host
    )).toBe(1);
    expect(state.mainWindow).toBe('main-window');
    expect(calls).toContainEqual(['source',1040,784]);
    expect(calls).toContainEqual([
      'window','main-window',0,0,1040,784,1
    ]);
    expect(calls.at(-1)).toEqual([
      'timer','main-window',999,500
    ]);
  });

  it('takes each 0x475264 existing-window and failure return path',()=>{
    const calls:unknown[][]=[];
    const base={
      findExistingWindow:()=> 'existing',
      sendMessage:(
        window:unknown,message:number,wParam:number,lParam:number
      )=>{
        calls.push(['send',window,message,wParam,lParam]);return 0;
      },
      isIconic:()=>true,
      lastActivePopup:()=> 'popup',
      bringWindowToTop:(window:unknown)=>{
        calls.push(['top',window]);
      },
      showMessageDialog:(id:number)=>calls.push(['message',id])
    };
    expect(nativeCreateApplicationWindow475264(
      {moduleHandle:0,mainWindow:0},'module',0,base as never
    )).toBe(0);
    expect(calls).toEqual([
      ['send','existing',0x112,0xf120,0],
      ['top','existing'],['top','popup'],
      ['message',0x0048e958]
    ]);
  });

  it('preserves the 0x475264 color, work-area and creation failures',()=>{
    const lowColor:string[]=[];
    expect(nativeCreateApplicationWindow475264(
      {moduleHandle:0,mainWindow:0},'module',1,{
        findExistingWindow:()=>0,
        setModuleHandle:()=>{},
        acquireScreenDC:()=> 'dc',
        deviceBitsPerPixel:()=>4,
        releaseScreenDC:(dc:unknown)=>lowColor.push(String(dc)),
        showMessageDialog:(id:number)=>lowColor.push(id.toString(16))
      } as never
    )).toBe(0);
    expect(lowColor).toEqual(['dc','48e964']);

    const work:string[]=[];
    expect(nativeCreateApplicationWindow475264(
      {moduleHandle:0,mainWindow:0},'module',1,{
        findExistingWindow:()=>0,
        setModuleHandle:()=>{},
        acquireScreenDC:()=> 'dc',
        deviceBitsPerPixel:()=>8,
        releaseScreenDC:()=>{},
        workArea:()=>({left:0,top:0,right:639,bottom:391}),
        showMessageDialog:(id:number)=>work.push(id.toString(16))
      } as never
    )).toBe(0);
    expect(work).toEqual(['48e988']);

    const create:string[]=[];
    expect(nativeCreateApplicationWindow475264(
      {moduleHandle:0,mainWindow:0},'module',1,{
        findExistingWindow:()=>0,
        setModuleHandle:()=>{},
        acquireScreenDC:()=>0,
        workArea:()=>({left:0,top:0,right:1024,bottom:768}),
        setSourceExtent:(width:number,height:number)=>
          create.push(`source:${width}:${height}`),
        createMainWindow:()=>0
      } as never
    )).toBe(0);
    expect(create).toEqual(['source:1040:784']);
  });
});
