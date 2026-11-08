import {describe,expect,it} from 'vitest';
import {
  nativeClearMenuChecks,nativeLoadApplicationMenu,
  nativeSetMainWindowChrome,nativeSetMainWindowMode,
  nativeSetApplicationMenuState,nativeSetToolbarMenuState,
  nativeSynchronizeTopMenu426b35
} from '../../src/native/functions/menu';

describe('native application menu state',()=>{
  it('preserves 0x47BC88 style bits and 0x449DE6 mode order',()=>{
    const calls:string[]=[];
    let style=0x40000;
    const host={
      mainWindow:()=>{calls.push('window');return 'main';},
      getWindowStyle:(window:unknown,index:number)=>{
        calls.push(`get:${String(window)}:${index}`);return style;
      },
      setWindowStyle:(window:unknown,index:number,value:number)=>{
        calls.push(`set:${String(window)}:${index}:${value.toString(16)}`);
        style=value;
      },
      isMinimized:()=>{calls.push('minimized');return false;},
      windowRect:()=>{
        calls.push('rect');return {left:1,top:2,right:3,bottom:4};
      },
      setWindowText:(window:unknown,value:Uint8Array)=>{
        calls.push(`text:${String(window)}:${new TextDecoder('gbk').decode(value)}`);
      },
      updateWindow:()=>calls.push('update'),
      send:()=>calls.push('toolbar'),
      setEnabled:()=>calls.push('enable'),
      refresh:()=>calls.push('refresh'),
      runtimeModeIsThree:()=>true
    };
    nativeSetMainWindowChrome(0,host);
    expect(style).toBe(0x40000);
    expect(calls).toEqual([
      'window','get:main:-16','set:main:-16:40000','minimized','rect',
      'text:main:三国志曹操传','update'
    ]);
    calls.length=0;
    const scene={bytes:new Uint8Array(0x524)};
    new DataView(scene.bytes.buffer).setUint32(0x520,2,true);
    nativeSetMainWindowMode(scene,1,host);
    expect(new DataView(scene.bytes.buffer).getUint32(4,true)).toBe(2);
    expect(calls).toContain('set:main:-16:70000');
    expect(calls.at(-1)).toBe('refresh');
  });

  it('synchronizes 0x426B35 only when the menu check differs',()=>{
    const calls:string[]=[];
    const config={bytes:new Uint8Array(0x12)};
    const host={
      menuChecked:()=>false,
      runtimeModeIsThree:()=>false,
      state:()=>({value:1}),
      configRecord:()=>config,
      send:()=>calls.push('toolbar'),
      setEnabled:()=>calls.push('enable'),
      refresh:()=>calls.push('refresh')
    };
    nativeSynchronizeTopMenu426b35(0,host);
    expect(calls).toContain('refresh');
    expect(config.bytes[0x10]&0xf).toBe(0xf);
    calls.length=0;
    config.bytes[0x10]=0xff;
    nativeSynchronizeTopMenu426b35(1,host);
    expect(calls).toEqual([]);
    expect(config.bytes[0x10]).toBe(0xff);
  });

  it('replaces 0x475967 APPMENU before destroying the old menu',()=>{
    const calls:string[]=[];
    nativeLoadApplicationMenu('main','instance',{
      getMenu:window=>{calls.push(`get:${String(window)}`);return 'old';},
      loadMenu:(instance,name)=>{
        calls.push(`load:${String(instance)}:${name}`);return 'new';
      },
      setMenu:(window,menu)=>
        calls.push(`set:${String(window)}:${String(menu)}`),
      drawMenuBar:window=>calls.push(`draw:${String(window)}`),
      destroyMenu:menu=>calls.push(`destroy:${String(menu)}`)
    });
    expect(calls).toEqual([
      'get:main','load:instance:APPMENU','set:main:new',
      'draw:main','destroy:old'
    ]);
  });

  it('clears 0x475CEA menu checks by position',()=>{
    const calls:string[]=[];
    nativeClearMenuChecks('menu',3,{
      checkMenuItem:(_menu,index,flags)=>calls.push(`${index}:${flags}`)
    });
    expect(calls).toEqual(['0:1024','1:1024','2:1024']);
  });

  it('preserves toolbar command order and mode-2 exceptions',()=>{
    const events:string[]=[];
    const toolbar={send:(_window:number,_message:number,id:number,lparam:number)=>{
      events.push(`toolbar:${id.toString(16)}:${lparam}`);
    }};
    nativeSetToolbarMenuState(1,()=>false,toolbar);
    expect(events).toEqual([
      'toolbar:65:1','toolbar:66:1','toolbar:6b:1','toolbar:69:1',
      'toolbar:9cd3:1','toolbar:9cd6:1','toolbar:9cd7:1','toolbar:6a:1',
      'toolbar:6c:1','toolbar:6d:1','toolbar:6e:1','toolbar:6f:1',
      'toolbar:6c:0','toolbar:6d:0','toolbar:6e:0','toolbar:6f:0'
    ]);
    events.length=0;
    nativeSetToolbarMenuState(0,()=>false,toolbar);
    expect(events).toHaveLength(12);
  });

  it('preserves group enable order and runtime-mode branches',()=>{
    const toolbarEvents:number[]=[];
    const toolbar={send:(_window:number,_message:number,id:number)=>toolbarEvents.push(id)};
    const menuEvents:string[]=[];
    const menu={
      setEnabled:(group:number,item:number,enabled:boolean)=>
        menuEvents.push(`${group}:${item.toString(16)}:${enabled?1:0}`),
      refresh:()=>menuEvents.push('refresh')
    };
    nativeSetApplicationMenuState(1,()=>false,toolbar,menu);
    expect(menuEvents).toEqual([
      '0:0:1','0:1:1','0:2:1','1:6b:1','1:6e:1','1:6d:1',
      '2:0:1','2:1:1','2:2:1','2:3:1','2:4:1','2:5:1',
      '2:6a:1','2:6c:1','refresh'
    ]);
    expect(toolbarEvents).toHaveLength(16);

    menuEvents.length=0;toolbarEvents.length=0;
    nativeSetApplicationMenuState(1,()=>true,toolbar,menu);
    expect(menuEvents).toContain('1:6e:1');
    expect(menuEvents).toContain('1:6d:1');
    expect(menuEvents).not.toContain('2:6a:1');
    expect(toolbarEvents).toHaveLength(12);
  });
});
