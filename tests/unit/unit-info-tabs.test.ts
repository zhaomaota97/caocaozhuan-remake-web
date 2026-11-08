import {describe,expect,it} from 'vitest';
import {nativeInitializeUnitInfoTabs478f7b}
  from '../../src/native/functions/unitInfoTabs';

describe('native unit-info tab initialization',()=>{
  it('creates five tab items and child dialogs in native order',()=>{
    const events:string[]=[];
    const tabs=[undefined,undefined,undefined,undefined,undefined];
    const host={
      initialized:false,
      initializeController:()=>events.push('initialize'),
      dialogItem:()=> {
        events.push('dialog-item');
        return 'tab-control';
      },
      bindTabItem:()=>events.push('bind'),
      instance:()=>{events.push('instance');return 'instance';},
      tabText:(index:number)=>Uint8Array.of(0x41+index,0),
      insertTab:(_item:unknown,index:number)=>events.push(`insert:${index}`),
      tabResourceId:(index:number)=>100+index,
      tabDialogProc:(index:number)=>`proc:${index}`,
      createTabDialog:(
        _instance:unknown,resource:number,
        _parent:unknown,procedure:unknown
      )=>{
        events.push(`create:${resource}:${String(procedure)}`);
        return `dialog:${resource}`;
      },
      selectTab:(index:number)=>{
        events.push(`select:${index}`);
        return index<0?0:index;
      },
      setSelectedTab:(_parent:unknown,index:number)=>
        events.push(`set:${index}`),
      updateUnitInfo:()=>events.push('update')
    };
    const state={currentTab:-1,tabs};
    nativeInitializeUnitInfoTabs478f7b(
      'controller','parent',state,host
    );
    expect(events).toEqual([
      'initialize','dialog-item','bind','instance',
      'insert:0','create:100:proc:0',
      'insert:1','create:101:proc:1',
      'insert:2','create:102:proc:2',
      'insert:3','create:103:proc:3',
      'insert:4','create:104:proc:4',
      'select:-1','set:0','update'
    ]);
    expect([...tabs]).toEqual([
      'dialog:100','dialog:101','dialog:102','dialog:103','dialog:104'
    ]);
    expect(state.currentTab).toBe(0);
    expect(host.initialized).toBe(true);
  });
});
