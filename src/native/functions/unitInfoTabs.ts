import {defineNativeFunction} from '../registry';

export interface NativeUnitInfoTabState {
  currentTab:number;
  tabs:unknown[];
}

export interface NativeUnitInfoTabHost {
  initialized:boolean;
  initializeController():void;
  dialogItem(parent:unknown,id:number):unknown;
  bindTabItem(controller:unknown,item:unknown):void;
  instance(parent:unknown):unknown;
  tabText(index:number):Uint8Array;
  insertTab(item:unknown,index:number,text:Uint8Array):void;
  tabResourceId(index:number):number;
  tabDialogProc(index:number):unknown;
  createTabDialog(
    instance:unknown,resource:number,parent:unknown,procedure:unknown
  ):unknown;
  selectTab(index:number):number;
  setSelectedTab(parent:unknown,index:number):void;
  updateUnitInfo(controller:unknown,parent:unknown):void;
}

/**
 * Original 0x478F7B unit-information tab initialization.
 */
export const nativeInitializeUnitInfoTabs478f7b=defineNativeFunction(
  {
    address:'0x00478F7B',
    name:'FUN_00478f7b',
    evidence:
      'docs/native-main/pseudocode/00478f7b.c; dialog creation, tab messages ' +
      'and window handles are explicit UI host sinks'
  },
  (
    controller:unknown,parent:unknown,
    state:NativeUnitInfoTabState,host:NativeUnitInfoTabHost
  ):void=>{
    if(!host.initialized){
      host.initialized=true;
      host.initializeController();
    }
    const tabItem=host.dialogItem(parent,0x405);
    host.bindTabItem(controller,tabItem);
    const instance=host.instance(parent);
    if(state.tabs.length<5){
      throw new RangeError('Native unit-info tab table is truncated');
    }
    for(let index=0;index<5;index++){
      const text=host.tabText(index);
      host.insertTab(tabItem,index,text);
      const resource=host.tabResourceId(index);
      const procedure=host.tabDialogProc(index);
      state.tabs[index]=host.createTabDialog(
        instance,resource,tabItem,procedure
      );
    }
    const selected=host.selectTab(state.currentTab);
    state.currentTab=selected;
    host.setSelectedTab(parent,selected);
    host.updateUnitInfo(controller,parent);
  }
);
