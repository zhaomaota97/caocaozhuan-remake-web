import {describe,expect,it} from 'vitest';
import {
  nativeSetApplicationMenuState,nativeSetToolbarMenuState
} from '../../src/native/functions/menu';

describe('native application menu state',()=>{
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
