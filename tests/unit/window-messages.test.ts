import {describe,expect,it} from 'vitest';
import {
  nativeCleanupWindowGraphics,nativeEnqueueWindowCommand,
  nativeDrainWindowMessages,nativeEnqueueWindowKey,
  nativePumpWindowMessages,nativeReadWindowInput,
  nativeRefreshChildList,nativeRootWindowProc,nativeSetWindowPaintHook,
  nativeSetMessageWaitTarget,
  nativeDrainKeyboardMessages,nativeDrainMouseMessages,
  nativeTranslateWindowKey,
  nativeWindowInputPending,
  type NativeKeyQueue,type NativeRootWindowProcHost,
  type NativeRootWindowProcState
} from '../../src/native/functions/windowMessages';

function queue():NativeKeyQueue{
  return {buffer:new Uint16Array(16),writeIndex:0,count:0};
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

  it('preserves 0x47EABA paint-hook assignment',()=>{
    const state:{paintHook:((visible:boolean)=>void)|undefined}={paintHook:undefined};
    const hook=(visible:boolean)=>void visible;
    nativeSetWindowPaintHook(state,hook);
    expect(state.paintHook).toBe(hook);
    nativeSetWindowPaintHook(state,undefined);
    expect(state.paintHook).toBeUndefined();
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
