import {defineNativeFunction} from '../registry';
import type {NativeRecord} from './recordFields';

export interface NativeUnitInfoWindowState {
  mainWindow:unknown;
  firstWindow:unknown;
  secondWindow:unknown;
  saveState:unknown;
  selectedActor():NativeRecord|undefined;
}

export interface NativeUnitInfoWindowHost {
  dialogControlId(window:unknown):number;
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  showWindow(window:unknown,command:number):void;
  setParent(window:unknown,parent:unknown):void;
  attributeValue(actor:NativeRecord,attribute:number):number;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x476ADF unit-information window procedure.
 */
export const nativeUnitInfoWindowProc476adf=defineNativeFunction(
  {
    address:'0x00476ADF',name:'FUN_00476adf',
    evidence:
      'docs/native-main/pseudocode/00476adf.c; painting, control colors and ' +
      'unit-record presentation remain host adapters'
  },
  (
    state:NativeUnitInfoWindowState,window:unknown,message:number,
    dc:unknown,control:unknown,host:NativeUnitInfoWindowHost
  ):0=>{
    const actor=state.selectedActor();
    if(!actor)throw new RangeError('Native unit-information actor is missing');
    if(message===0x110){
      host.call('476987',actor,window);
    }else if(message===0x136){
      host.call('47128b',dc,control,1,0);
    }else if(message===0x138){
      host.call('47158b',dc,control,1,0);
      host.call('476b85',dc,control,actor);
    }
    return 0;
  }
);

/**
 * Original 0x476B85 unit-information gauge cell paint.
 */
export const nativeDrawUnitInfoGauge476b85=defineNativeFunction(
  {
    address:'0x00476B85',name:'FUN_00476b85',
    evidence:
      'docs/native-main/pseudocode/00476b85.c; actor getters, controls and gauge ' +
      'painting remain host adapters'
  },
  (
    dc:unknown,control:unknown,actor:NativeRecord,
    host:NativeUnitInfoWindowHost
  ):void=>{
    const ids=[0x566,0x567,0x568,0x569,0x56a];
    const valueTypes=[3,3,3,3,3];
    const maximums=[
      host.attributeValue(actor,0),host.attributeValue(actor,2),
      host.attributeValue(actor,1),host.attributeValue(actor,3),
      host.attributeValue(actor,4)
    ];
    const slot=host.call('477adc',actor)&0xff;
    const values=[0,0,0,0,0];
    if(slot!==0xff){
      valueTypes[0]=host.call('41df90',actor)&0xff;
      valueTypes[1]=host.call('41dfd0',actor)&0xff;
      valueTypes[2]=host.call('41dfb0',actor)&0xff;
      valueTypes[3]=host.call('41dff0',actor)&0xff;
      valueTypes[4]=host.call('41e010',actor)&0xff;
      values[0]=host.call('43f4fe',actor);
      values[1]=host.call('43f5e3',actor);
      values[2]=host.call('43f595',actor);
      values[3]=host.call('43f631',actor);
      values[4]=host.call('43f67f',actor);
    }
    const controlId=host.dialogControlId(control);
    let cell=-1;
    for(let index=0;index<ids.length;index++){
      if(ids[index]===controlId){cell=index;break;}
    }
    if(cell<0)return;
    let color:number;
    if(valueTypes[cell]!<4){
      if(valueTypes[cell]!<3){
        const old=values[cell]!;
        values[cell]=maximums[cell]!;
        maximums[cell]=old;
        color=7;
      }else{
        // 0x476B85's mode-3 branch writes zero through
        // local_40[local_40[10] + 5], i.e. the second 0x461448 dword. The
        // current-value dword in local_58 is left intact. Writing
        // values[cell] here inverted the native "163" single-value row into
        // a synthetic "0/163" numerator/denominator row.
        maximums[cell]=0;
        color=6;
      }
    }else{
      color=8;
    }
    const gauge=new Uint8Array(0x30);
    host.call('4613f3',gauge,0,0,0,0x26);
    host.call(
      '461448',gauge,values[cell],maximums[cell],400
    );
    host.call(
      '46146f',gauge,dc,host.clientRect(control),0,color
    );
  }
);

/** Original 0x4782E6 unit-info pane procedure. */
export const nativeUnitInfoPaneProc4782e6=defineNativeFunction(
  {
    address:'0x004782E6',name:'FUN_004782e6',
    evidence:'docs/native-main/pseudocode/004782e6.c'
  },
  (
    state:NativeUnitInfoWindowState,window:unknown,message:number,
    dc:unknown,control:unknown,host:NativeUnitInfoWindowHost
  ):0=>{
    const actor=state.selectedActor();
    if(!actor)throw new RangeError('Native unit-information actor is missing');
    if(message===0x110){
      host.call('477b62',actor,window);
    }else if(message===2){
      host.showWindow(state.firstWindow,0);
      host.showWindow(state.secondWindow,0);
      host.setParent(state.firstWindow,state.mainWindow);
      host.setParent(state.secondWindow,state.mainWindow);
    }else if(message===0x136){
      host.call('47128b',dc,control,1,0);
    }else if(message===0x138){
      host.call('47158b',dc,control,1,0);
    }
    return 0;
  }
);

/** Original 0x478553 unit-info auxiliary procedure. */
export const nativeUnitInfoPaneProc478553=defineNativeFunction(
  {
    address:'0x00478553',name:'FUN_00478553',
    evidence:'docs/native-main/pseudocode/00478553.c'
  },
  (
    state:NativeUnitInfoWindowState,window:unknown,message:number,
    dc:unknown,control:unknown,host:NativeUnitInfoWindowHost
  ):0|1=>{
    const actor=state.selectedActor();
    if(!actor)throw new RangeError('Native unit-information actor is missing');
    if(message===0x110){
      host.call('4783c1',actor,window);
      return 1;
    }
    if(message===0x136){
      host.call('47128b',dc,control,1,0);
      return 1;
    }
    if(message===0x138){
      host.call('47158b',dc,control,1,0);
      return 1;
    }
    return 0;
  }
);

/** Original 0x478641 save-list wrapper procedure. */
export const nativeSavePaneProc478641=defineNativeFunction(
  {
    address:'0x00478641',name:'FUN_00478641',
    evidence:'docs/native-main/pseudocode/00478641.c'
  },
  (
    state:NativeUnitInfoWindowState,window:unknown,message:number,
    dc:unknown,control:unknown,host:NativeUnitInfoWindowHost
  ):void=>{
    if(message===0x110){
      host.call(
        '464a97',state.saveState,window,0x110,dc,0x521
      );
    }else{
      host.call(
        '464a97',state.saveState,window,message,dc,control
      );
    }
  }
);

export interface NativeUnitInfoGaugeState {
  selectedActor():NativeRecord|undefined;
}

export interface NativeUnitInfoGaugeHost
  extends NativeUnitInfoWindowHost {
  parentWindow(window:unknown):unknown;
  systemColor(index:number):number;
}

/** Original 0x47753D selected battle-item click dispatch. */
export const nativeDispatchUnitInfoItem47753d=defineNativeFunction(
  {
    address:'0x0047753D',name:'FUN_0047753d',
    evidence:'docs/native-main/pseudocode/0047753d.c'
  },
  (
    state:NativeUnitInfoGaugeState,window:unknown,itemSlot:number,
    host:NativeUnitInfoGaugeHost
  ):void=>{
    if(itemSlot>=3)return;
    const actor=state.selectedActor();
    if(!actor)throw new RangeError('Native unit-information actor is missing');
    const first=host.call('409680',actor,itemSlot);
    const second=host.call('4095e0',actor,itemSlot);
    const value=host.call('4065f0',actor,itemSlot)&0xff;
    host.call(
      '40bef7',host.parentWindow(window),
      value,second&0xff,first&0xff
    );
  }
);

/** Original 0x4775C6 unit-info gauge color dispatch. */
export const nativePaintUnitInfoItemGauge4775c6=defineNativeFunction(
  {
    address:'0x004775C6',name:'FUN_004775c6',
    evidence:'docs/native-main/pseudocode/004775c6.c'
  },
  (
    state:NativeUnitInfoGaugeState,dc:unknown,control:unknown,
    selectedIndex:number,host:NativeUnitInfoGaugeHost
  ):void=>{
    const actor=state.selectedActor();
    if(!actor)throw new RangeError('Native unit-information actor is missing');
    const controlId=host.dialogControlId(control);
    const controls=[0x560,0x564,0x565];
    let index=controls.indexOf(controlId);
    if(index<0)index=0xff;
    if(index<3&&selectedIndex===index){
      host.call(
        '4715ba',dc,control,host.systemColor(13),
        host.systemColor(14),0,0
      );
    }else{
      host.call('47158b',dc,control,1,0);
      host.call('477697',dc,control,actor);
    }
  }
);

/** Original 0x477697 two-cell unit-info item gauge. */
export const nativePaintUnitInfoItemValues477697=defineNativeFunction(
  {
    address:'0x00477697',name:'FUN_00477697',
    evidence:'docs/native-main/pseudocode/00477697.c'
  },
  (
    actor:NativeRecord,dc:unknown,control:unknown,
    host:NativeUnitInfoWindowHost
  ):void=>{
    const values=[
      host.call('409680',actor,0)&0xff,
      host.call('409680',actor,1)&0xff
    ];
    const controlId=host.dialogControlId(control);
    const controls=[0x58e,0x58f];
    let index=controls.indexOf(controlId);
    if(index<0)return;
    const gauge=new Uint8Array(0x30);
    host.call('4613f3',gauge,0,0,0,0x26);
    host.call('461448',gauge,values[index],100,100);
    host.call(
      '46146f',gauge,dc,host.clientRect(control),0,5
    );
  }
);

export interface NativeUnitInfoItemsState {
  dragFlag:number;
  selection:{value:number};
  imageLists:unknown[];
  selectedActor():NativeRecord|undefined;
}

export interface NativeUnitInfoItemsHost {
  dialogItem(window:unknown,controlId:number):unknown;
  getCapture():unknown;
  setCapture(window:unknown):void;
  releaseCapture():void;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x477794 unit-information item page procedure.
 */
export const nativeUnitInfoItemsProc477794=defineNativeFunction(
  {
    address:'0x00477794',name:'FUN_00477794',
    evidence:
      'docs/native-main/pseudocode/00477794.c; capture, image-list controls and ' +
      'item drag helpers remain host adapters'
  },
  (
    state:NativeUnitInfoItemsState,window:unknown,message:number,
    dc:unknown,control:unknown,host:NativeUnitInfoItemsHost
  ):number=>{
    const actor=state.selectedActor();
    if(!actor)throw new RangeError('Native unit-information actor is missing');
    if(message===0x20){
      if(
        state.dragFlag===0
        &&host.call('47774e',window)!==0
      ){
        return host.call('477442',window,control);
      }
    }else if(message===2){
      state.dragFlag=0;
    }else if(message===0x110){
      for(let index=0;index<3;index++){
        const child=host.dialogItem(window,0x582+index);
        const imageList=state.imageLists[index];
        if(imageList===undefined)throw new RangeError(
          'Native unit-info image list is missing'
        );
        host.call('46280a',imageList,child);
        host.call(
          '46337d',imageList,
          host.call('45f670',0x00492e14)
        );
      }
      host.call('476eab',actor,window);
    }else if(message===0x136){
      host.call('47128b',dc,control,1,0);
    }else if(message===0x138){
      host.call(
        '4775c6',state,dc,control,state.selection.value
      );
    }else if(message===0x200){
      if(
        host.getCapture()===window
        &&state.dragFlag===0
        &&host.call('47774e',window)!==0
      ){
        host.call('47748b',window,state.selection);
      }
    }else if(message===0x202||message===0x205){
      if(
        state.dragFlag===0
        &&host.call('47774e',window)!==0
      ){
        state.dragFlag++;
        if(host.getCapture()===window)host.releaseCapture();
        host.call(
          '47753d',actor,window,state.selection.value
        );
        host.call('47748b',window,state.selection);
        state.dragFlag--;
      }
    }
    return 0;
  }
);

export interface NativeCharacterGaugeHost {
  dialogControlId(control:unknown):number;
  maximumHp(actor:NativeRecord):number;
  maximumMp(actor:NativeRecord):number;
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x4794A2 character HP/MP/status gauge paint.
 */
export const nativePaintCharacterGauge4794a2=defineNativeFunction(
  {
    address:'0x004794A2',name:'FUN_004794a2',
    evidence:
      'docs/native-main/pseudocode/004794a2.c; character getters, controls and ' +
      'gauge drawing remain host adapters'
  },
  (
    dc:unknown,control:unknown,actor:NativeRecord,
    host:NativeCharacterGaugeHost
  ):void=>{
    const controls=[0x560,0x564,0x565];
    const colors=[1,3,5];
    const maximums=[
      host.maximumHp(actor),host.maximumMp(actor),
      host.call('406650',actor)
    ];
    const current=[
      host.maximumHp(actor),host.maximumMp(actor),100
    ];
    const slot=host.call('477adc',actor)&0xff;
    if(slot!==0xff){
      if(host.call('4066e0',actor,0x10)!==0)colors[0]=2;
      if(host.call('4066e0',actor,4)!==0)colors[1]=4;
      maximums[0]=host.call('472c90',actor);
      maximums[1]=host.call('472840',actor);
    }
    const controlId=host.dialogControlId(control);
    const index=controls.indexOf(controlId);
    if(index<0)return;
    const gauge=new Uint8Array(0x30);
    host.call('4613f3',gauge,0,0,0,0x26);
    host.call(
      '461448',gauge,maximums[index],current[index],current[index]
    );
    host.call(
      '46146f',gauge,dc,host.clientRect(control),0,colors[index]
    );
  }
);

export interface NativeUnitInfoPageState {
  currentIndex:number;
  ids:Uint16Array;
  actors:readonly NativeRecord[];
  firstWindow:unknown;
  mainWindow:unknown;
  selectedActor():NativeRecord|undefined;
}

export interface NativeUnitInfoPageHost {
  showWindow(window:unknown,command:number):void;
  setParent(window:unknown,parent:unknown):void;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:number
  ):number;
  notificationCode(lParam:unknown):number;
  notificationWindow(lParam:unknown):unknown;
  currentDialogWindow():unknown;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x479164 unit-information page window procedure.
 */
export const nativeUnitInfoPageProc479164=defineNativeFunction(
  {
    address:'0x00479164',name:'FUN_00479164',
    evidence:
      'docs/native-main/pseudocode/00479164.c; page navigation, controls and ' +
      'window state remain host adapters'
  },
  (
    state:NativeUnitInfoPageState,window:unknown,message:number,
    dc:unknown,control:unknown,host:NativeUnitInfoPageHost
  ):number=>{
    const actor=state.selectedActor()??state.actors[
      state.ids[state.currentIndex]??0xffff
    ];
    if(message===0x2b){
      host.call('471fde',control,1,0);
    }else if(message===2){
      host.showWindow(host.currentDialogWindow(),0);
      host.setParent(host.currentDialogWindow(),0);
    }else if(message===0x110){
      if(actor)host.call('478f7b',actor,window);
    }else if(message===0x4e){
      if(host.notificationCode(control)===-0x227){
        host.call(
          '4790da',host.sendMessage(
            host.notificationWindow(control),0x130b,0,0
          )
        );
      }
    }else if(message===0x135){
      host.call('471981',dc,control,1,0,0);
    }else if(message===0x111){
      const command=Number(dc)&0xffff;
      if(command===0x403){
        const index=host.call(
          '47fa9e',state.currentIndex,1
        );
        if(index<state.ids.length){
          state.currentIndex=index;
          const next=state.actors[state.ids[index]??0xffff];
          if(next)host.call('478688',next,window);
          host.call('47963c',window);
        }
      }else if(command>0&&command<3){
        host.showWindow(window,0);
      }else if(command===0x404){
        const index=host.call(
          '47fa89',state.currentIndex,1,0x200
        );
        if(
          index<state.ids.length
          &&state.ids[index]!<0x200
        ){
          state.currentIndex=index;
          const next=state.actors[state.ids[index]!];
          if(next)host.call('478688',next,state.mainWindow);
          host.call('47963c',window);
        }
      }
    }else if(message===0x112){
      if(Number(dc)!==0xf020&&Number(dc)===0xf120){
        host.sendMessage(state.firstWindow,6,1,0);
        host.sendMessage(state.mainWindow,6,1,0);
      }
    }else if(message===0x30f){
      host.call('47252b',window);
    }else if(message===0x136){
      host.call('47128b',dc,control,1,0);
    }else if(message===0x138){
      host.call('47158b',dc,control,1,0);
      if(actor)host.call('4794a2',dc,control,actor);
    }else if(message===0x311){
      host.call('47257e',window);
    }
    return 0;
  }
);
