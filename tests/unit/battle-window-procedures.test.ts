import {describe,expect,it} from 'vitest';
import {
  nativeButaiSlctWindowProc,nativeGoButaiSlctWindowProc,
  nativeHexMapNameWindowProc,nativeSmallMapWindowProc,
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
});
