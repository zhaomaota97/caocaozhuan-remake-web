import {describe,expect,it} from 'vitest';
import {
  nativeBattleMouseActivate474e57,
  nativeButaiSlctWindowProc,nativeGoButaiSlctWindowProc,
  nativeDispatchBattleCommand,
  nativeDestroyEmbeddedWindow,
  nativeEndTurnCommand,
  nativeHexMapNameWindowProc,nativeMainBattleWindowProc,
  nativeMouseActionState,nativeMouseHitState,nativeRefreshBattleMousePosition,
  nativeRefreshMousePosition,
  nativeNextUnexecutedUnitCommand,nativeOpenSmallMapCommand,
  nativeOpenVictoryConditions,
  nativeSmallMapWindowProc,nativeUpdatePointerInput,
  type NativeBattleCommandHost,
  type NativeMainBattleWindowProcHost,
  type NativePointerInputState,
  type NativeVictoryConditionsHost,
  type NativeSmallMapWindowProcHost,
  type NativeUnitSelectorWindowProcHost,
  type NativeWindowProcHost
} from '../../src/native/functions/battleWindowProcedures';

function baseHost(calls:string[]):NativeWindowProcHost{
  return {
    defWindowProc:(_window,message,wParam,lParam)=>{
      calls.push(`def:${message}:${String(wParam)}:${lParam}`);return 77;
    },
    dispatch:(_window,message,wParam,lParam)=>{
      calls.push(`dispatch:${message}:${String(wParam)}:${lParam}`);return 88;
    }
  };
}

describe('native battle window procedures',()=>{
  it('preserves 0x4261DD/4263C5/425C0D mouse state order',()=>{
    const state={bytes:new Uint8Array(0x40),window:'window' as unknown};
    const calls:string[]=[];
    const host={
      pumpOne:()=>calls.push('pump'),
      activeWindow:()=>{calls.push('active');return 'window';},
      mainWindow:()=>{calls.push('main');return 'window';},
      cursorPosition:()=>{calls.push('cursor');return {x:12,y:20};},
      screenToClient:()=>{calls.push('client');return {x:3,y:4};},
      clientRect:()=>({left:0,top:0,right:10,bottom:10})
    };
    expect(nativeRefreshMousePosition(state,'window',host)).toBe(0x18);
    const view=new DataView(state.bytes.buffer);
    expect([view.getInt32(0x10,true),view.getInt32(0x14,true)]).toEqual([12,20]);
    expect([view.getInt32(0x18,true),view.getInt32(0x1c,true)]).toEqual([3,4]);
    view.setInt32(0x28,5,true);
    expect(nativeMouseHitState(state,'window',host)).toBe(5);
    expect(nativeMouseActionState(state,host)).toBe(1);
    view.setInt32(0x28,0,true);
    view.setInt32(0x30,2,true);
    expect(nativeMouseActionState(state,host)).toBe(2);
    expect(calls).toContain('pump');

    calls.length=0;
    nativeRefreshBattleMousePosition(state,host);
    expect(calls).toEqual(['pump','main','active','cursor','client']);
  });

  it('preserves small-map, end-turn and next-unit command order',()=>{
    const calls:string[]=[];
    let runtime=true,visible=false;
    const smallMapHost={
      runtimeModeThree:()=>runtime,
      isVisible:()=>visible,
      loadSmallMap:()=>calls.push('load-map'),
      showSmallMap:()=>{
        visible=true;
        calls.push('show-map');
      },
      bringSmallMapToTop:()=>calls.push('bring-map')
    };
    nativeOpenSmallMapCommand(smallMapHost);
    nativeOpenSmallMapCommand(smallMapHost);
    const commandState={bytes:new Uint8Array(0x20)};
    const view={bytes:new Uint8Array(0x54)};
    new DataView(view.bytes.buffer).setUint32(0x50,1,true);
    view.bytes[0x44]=1;
    view.bytes[0x45]=2;
    view.bytes[0x46]=3;
    view.bytes[0x47]=4;
    const refreshHost={
      beginDrawing:()=>calls.push('begin-draw'),
      clearBattlefield:(mode:number)=>calls.push(`clear:${mode}`),
      drawBattlefield:()=>calls.push('draw-field'),
      endDrawing:()=>calls.push('end-draw')
    };
    nativeEndTurnCommand(commandState,view,refreshHost,{
      runtimeModeThree:()=>runtime,
      advanceTurn:()=>calls.push('advance')
    });
    nativeNextUnexecutedUnitCommand(commandState,{
      runtimeModeThree:()=>runtime,
      focusNextUnit:()=>calls.push('focus')
    });
    runtime=false;
    nativeOpenSmallMapCommand({...smallMapHost,isVisible:()=>false});
    nativeNextUnexecutedUnitCommand(commandState,{
      runtimeModeThree:()=>runtime,focusNextUnit:()=>calls.push('bad-focus')
    });
    expect(calls).toEqual([
      'load-map','show-map','load-map','bring-map',
      'begin-draw','clear:0','draw-field','end-draw','advance',
      'focus'
    ]);
    expect([commandState.bytes[1],view.bytes[0x50]]).toEqual([7,0]);
  });

  it('preserves the 0x449CEC victory-condition guards and order',()=>{
    const calls:string[]=[];
    let runtime=true,index=0,text='';
    const host:NativeVictoryConditionsHost={
      runtimeModeThree:()=>runtime,
      scenarioIndex:()=>index,
      beginPresentationSuspension:()=>calls.push('begin'),
      scenarioText:()=>text,
      textBytes:value=>value.length,
      fallbackText:()=>'\u73b0\u5728\u65e0\u6cd5\u663e\u793a',
      title:()=>'\u80dc\u5229\u6761\u4ef6',
      showTextDialog:(title,message)=>calls.push(`show:${title}:${message}`),
      waitForPresentationDepth:()=>calls.push('wait'),
      centerScenarioCamera:value=>calls.push(`center:${value}`),
      endPresentationSuspension:()=>calls.push('end')
    };
    nativeOpenVictoryConditions(host);
    runtime=false;
    nativeOpenVictoryConditions(host);
    runtime=true;
    index=0x3a;
    nativeOpenVictoryConditions(host);
    index=0;
    text='x'.repeat(250);
    nativeOpenVictoryConditions(host);
    expect(calls).toEqual([
      'begin',
      'show:\u80dc\u5229\u6761\u4ef6:\u73b0\u5728\u65e0\u6cd5\u663e\u793a',
      'wait','center:0','end',
      'begin',
      'show:\u80dc\u5229\u6761\u4ef6:\u73b0\u5728\u65e0\u6cd5\u663e\u793a',
      'wait','center:0','end'
    ]);
  });

  it('preserves 0x4260B2 pointer press/release fields',()=>{
    const state:NativePointerInputState={
      window:undefined,cursorX:0,cursorY:0,x:0,y:0,
      leftPrevious:0,leftCurrent:0,rightPrevious:0,rightCurrent:0
    };
    const host={cursorPosition:()=>({x:700,y:500})};
    nativeUpdatePointerInput(state,'window',0x201,0x30004,host);
    nativeUpdatePointerInput(state,'window',0x202,0x50006,host);
    nativeUpdatePointerInput(state,'window',0x204,0x70008,host);
    nativeUpdatePointerInput(state,'window',0x205,0x9000a,host);
    nativeUpdatePointerInput(state,'window',0x200,0xb000c,host);
    expect(state).toEqual({
      window:'window',cursorX:700,cursorY:500,x:12,y:11,
      leftPrevious:1,leftCurrent:3,
      rightPrevious:4,rightCurrent:0
    });
  });

  it('preserves main battle-window message branch order',()=>{
    const calls:string[]=[];
    const host:NativeMainBattleWindowProcHost={
      defWindowProc:(_window,message)=> {
        calls.push(`default:${message}`);return 91;
      },
      windowSize:()=>calls.push('size'),
      runtimeActive:()=>true,
      pointerY:()=>57,
      windowPositionChanged:()=>calls.push('position'),
      minMaxInfo:()=>calls.push('minmax'),
      windowStyle:()=>0x20000,
      setTooltip:(command,text)=>calls.push(`tooltip:${command}:${text}`),
      dispatchCommand:(_window,command)=>{
        calls.push(`command:${command}`);return 73;
      },
      minimize:()=>calls.push('minimize'),
      isSmallMapVisible:()=>true,
      setSmallMapSuppressed:value=>calls.push(`suppress:${value}`),
      isSmallMapSuppressed:()=>true,
      showSmallMap:visible=>calls.push(`show-map:${visible}`),
      maximize:()=>calls.push('maximize'),
      restore:()=>calls.push('restore'),
      endMenuLoop:()=>calls.push('menu-end'),
      pointerInput:(_window,message)=>calls.push(`pointer:${message}`),
      refresh:()=>calls.push('refresh'),
      dialogHook:()=>calls.push('dialog-hook'),
      forwardToWindow:()=>calls.push('forward')
    };
    expect(nativeMainBattleWindowProc(
      'window',5,'size',0x40003,undefined,host
    )).toBe(91);
    expect(nativeMainBattleWindowProc(
      'window',0x21,0,0,undefined,host
    )).toBe(2);
    expect(nativeMainBattleWindowProc(
      'window',0x14,0,0,undefined,host
    )).toBe(0);
    expect(nativeMainBattleWindowProc(
      'window',0x24,0,0,undefined,host
    )).toBe(0);
    expect(nativeMainBattleWindowProc(
      'window',0xa3,2,0,undefined,host
    )).toBe(0);
    expect(nativeMainBattleWindowProc(
      'window',0x4e,0,0,{hwndFrom:'toolbar',idFrom:0x65,code:-0x208},host
    )).toBe(91);
    expect(nativeMainBattleWindowProc(
      'window',0x111,0x65,0,undefined,host
    )).toBe(73);
    expect(nativeMainBattleWindowProc(
      'window',0x112,0xf020,0,undefined,host
    )).toBe(91);
    expect(nativeMainBattleWindowProc(
      'window',0x112,0xf120,0,undefined,host
    )).toBe(91);
    expect(nativeMainBattleWindowProc(
      'window',0x113,0,0,undefined,host
    )).toBe(91);
    expect(nativeMainBattleWindowProc(
      'window',0x200,0,0x50006,undefined,host
    )).toBe(91);
    nativeMainBattleWindowProc('window',0x311,0,0,undefined,host);
    nativeMainBattleWindowProc('window',0x3b9,0,0,undefined,host);
    nativeMainBattleWindowProc('window',0x401,0,0,undefined,host);
    expect(calls).toEqual([
      'size','default:5',
      'minmax',
      'tooltip:101:\u4fdd\u5b58','default:78',
      'command:101',
      'minimize','suppress:true','show-map:false','default:274',
      'restore','suppress:false','show-map:true','default:274',
      'menu-end','default:275',
      'pointer:512','default:512',
      'refresh','default:785',
      'dialog-hook','default:953',
      'forward','default:1025'
    ]);
  });

  it('maps WM_MOUSEACTIVATE y gates to MA_ACTIVATEANCHOR',()=>{
    expect(nativeBattleMouseActivate474e57(false,100)).toBe(0);
    expect(nativeBattleMouseActivate474e57(true,56)).toBe(0);
    expect(nativeBattleMouseActivate474e57(true,57)).toBe(2);
  });

  it('preserves the native 0x474C59 command table',()=>{
    const calls:string[]=[];
    const host:NativeBattleCommandHost={
      save:()=>calls.push('save'),
      load:()=>calls.push('load'),
      versionInfo:()=>calls.push('version'),
      close:()=>calls.push('close'),
      roster:()=>calls.push('roster'),
      victory:()=>calls.push('victory'),
      settings:()=>calls.push('settings'),
      smallMap:()=>calls.push('small-map'),
      endTurn:()=>calls.push('end-turn'),
      nextUnexecutedUnit:()=>calls.push('next-unit'),
      itemOverview:()=>calls.push('items'),
      terrainOverview:()=>calls.push('terrain'),
      treasureCatalog:()=>calls.push('treasure')
    };
    for(const command of [
      0x65,0x66,0x68,0x69,0x6a,0x6b,0x6c,0x6d,0x6e,
      0x9c89,0x9cd3,0x9cd6,0x9cd7,0x14,0x67
    ]){
      expect(nativeDispatchBattleCommand(command,host)).toBe(0);
    }
    expect(calls).toEqual([
      'save','load','close','roster','victory','settings',
      'small-map','end-turn','next-unit','version',
      'items','terrain','treasure'
    ]);
  });

  it('preserves the common 0x111/default message split',()=>{
    const calls:string[]=[],host=baseHost(calls);
    expect(nativeHexMapNameWindowProc('window',0x111,'command',12,host)).toBe(77);
    expect(nativeHexMapNameWindowProc('window',0x200,'button',34,host)).toBe(88);
    expect(calls).toEqual([
      'def:273:command:12','dispatch:512:button:34'
    ]);
  });

  it('preserves the 0x4603C1 SmallMap message branches',()=>{
    const calls:string[]=[];
    const host:NativeSmallMapWindowProcHost={
      ...baseHost(calls),
      showWindow:(window,visible)=>calls.push(`show:${String(window)}:${visible}`),
      canHandleSmallMapInput:()=>true,
      canAcceptBattleMapInput:()=>true,
      mouseMove:(_window,lParam)=>calls.push(`move:${lParam}`),
      leftButtonDown:(_window,lParam)=>calls.push(`down:${lParam}`),
      leftButtonUp:()=>calls.push('up'),
      refresh:()=>calls.push('refresh')
    };
    expect(nativeSmallMapWindowProc('map',0x10,0,0,host)).toBe(0);
    expect(nativeSmallMapWindowProc('map',0x111,0x9cbd,0,host)).toBe(77);
    expect(nativeSmallMapWindowProc('map',0x200,1,0x20003,host)).toBe(88);
    expect(nativeSmallMapWindowProc('map',0x201,0,0x20003,host)).toBe(88);
    nativeSmallMapWindowProc('map',0x202,0,0,host);
    nativeSmallMapWindowProc('map',0x311,0,0,host);
    expect(calls).toEqual([
      'show:map:false',
      'show:map:false','def:273:40125:0',
      'move:131075','dispatch:512:1:131075',
      'down:131075','dispatch:513:0:131075',
      'up','dispatch:514:0:0',
      'refresh','dispatch:785:0:0'
    ]);
  });

  it('preserves 0x45F201 ButaiSlct capture and selection branches',()=>{
    const calls:string[]=[];
    let captured:unknown='other';
    const host:NativeUnitSelectorWindowProcHost={
      ...baseHost(calls),
      session:{id:'session'},
      capturedWindow:()=>captured,
      dragMove:(_session,x,y)=>calls.push(`drag:${x}:${y}`),
      hover:(_session,x,y)=>{calls.push(`hover:${x}:${y}`);return 3;},
      select:(_session,index)=>calls.push(`select:${index}`),
      leftButtonDown:(session,x,y)=>calls.push(`down:${session===undefined}:${x}:${y}`),
      release:(_session,x,y)=>calls.push(`release:${x}:${y}`),
      cancel:()=>calls.push('cancel'),
      currentSelection:()=>4,
      commit:(_session,index)=>calls.push(`commit:${index}`),
      hoverLost:()=>calls.push('hoverLost'),
      leftButtonUp:()=>calls.push('up')
    };
    nativeButaiSlctWindowProc('select',0x200,1,0x20003,host);
    captured='select';
    nativeButaiSlctWindowProc('select',0x200,1,0x40005,host);
    nativeButaiSlctWindowProc('select',0x201,0,0x60007,host);
    captured='other';
    nativeButaiSlctWindowProc('select',0x202,0,0,host);
    nativeButaiSlctWindowProc('select',0x205,0,0,host);
    nativeButaiSlctWindowProc('select',0x215,0,0,host);
    expect(calls).toEqual([
      'hover:3:2','select:3','dispatch:512:1:131075',
      'drag:5:4','dispatch:512:1:262149',
      'down:false:7:6','dispatch:513:0:393223',
      'cancel','commit:4','dispatch:514:0:0',
      'hoverLost','dispatch:517:0:0',
      'release:65535:65535','dispatch:533:0:0'
    ]);
  });

  it('preserves 0x45F427 GoButaiSlct hover and commit behavior',()=>{
    const calls:string[]=[];
    const host:NativeUnitSelectorWindowProcHost={
      ...baseHost(calls),
      session:{id:'session'},
      capturedWindow:()=>undefined,
      dragMove:()=>{},
      hover:(_session,x,y)=>{calls.push(`hover:${x}:${y}`);return 6;},
      select:(_session,index)=>calls.push(`select:${index}`),
      leftButtonDown:()=>{},
      release:()=>{},
      cancel:()=>calls.push('cancel'),
      currentSelection:()=>0xff,
      commit:()=>{throw new Error('0xFF must not commit');},
      hoverLost:()=>calls.push('hoverLost'),
      leftButtonUp:()=>{}
    };
    nativeGoButaiSlctWindowProc('go',0x200,0,0x20003,host);
    nativeGoButaiSlctWindowProc('go',0x202,0,0,host);
    nativeGoButaiSlctWindowProc('go',0x205,0,0,host);
    expect(calls).toEqual([
      'hover:3:2','select:6','dispatch:512:0:131075',
      'cancel','dispatch:514:0:0',
      'hoverLost','dispatch:517:0:0'
    ]);
  });

  it('destroys 0x46364F window before clearing embedded fields',()=>{
    const calls:string[]=[];
    const state={window:'window',field0c:'a',field10:'b'};
    nativeDestroyEmbeddedWindow(state,{
      destroyWindow:(window)=>{
        calls.push(`destroy:${String(window)}`);
        expect(state.field0c).toBe('a');
        expect(state.field10).toBe('b');
      }
    });
    expect(calls).toEqual(['destroy:window']);
    expect(state).toEqual({window:'window',field0c:0,field10:0});
  });
});
