import {defineNativeFunction} from '../registry';
import type {NativeRecord} from './recordFields';

function itemAddress(index:number):number{
  return (0x004a1140+index*0x19)>>>0;
}

export interface NativeShopWindowState {
  dialogWindow:unknown;
  gauges:unknown[];
  ownerActor:NativeRecord;
  ownerView:unknown;
}

export interface NativeShopWindowHost {
  dialogItem(window:unknown,controlId:number):unknown;
  isWindowEnabled(window:unknown):boolean;
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  controllerCallback(offset:number,...args:unknown[]):number;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x46A6AE two-shop-gauge paint dispatch.
 */
export const nativePaintShopGauges46a6ae=defineNativeFunction(
  {
    address:'0x0046A6AE',name:'FUN_0046a6ae',
    evidence:
      'docs/native-main/pseudocode/0046a6ae.c; gauge controls and painting remain ' +
      'host adapters'
  },
  (
    state:NativeShopWindowState,dc:unknown,control:unknown,
    host:NativeShopWindowHost
  ):void=>{
    const controlIds=[0x58e,0x58f];
    for(let index=0;index<2;index++){
      if(control!==host.dialogItem(state.dialogWindow,controlIds[index]!))continue;
      if(!host.isWindowEnabled(control))continue;
      const gauge=state.gauges[index];
      if(gauge===undefined)throw new RangeError(
        'Native shop gauge state is missing'
      );
      host.call(
        '46146f',gauge,dc,host.clientRect(control),0,5
      );
    }
  }
);

/**
 * Original 0x46A89E item-slot click dispatch.
 */
export const nativeShopItemClick46a89e=defineNativeFunction(
  {
    address:'0x0046A89E',name:'FUN_0046a89e',
    evidence:
      'docs/native-main/pseudocode/0046a89e.c; item lookup and detail dispatch ' +
      'remain host adapters'
  },
  (
    state:NativeShopWindowState,itemSlot:number,
    host:NativeShopWindowHost
  ):void=>{
    if(itemSlot>=3)return;
    const selected=host.call(
      '4065f0',state.ownerActor,itemSlot
    );
    if((selected&0xff)===0xff)return;
    const first=host.call(
      '409680',state.ownerActor,itemSlot
    );
    const second=host.call(
      '4095e0',state.ownerActor,itemSlot
    );
    const value=host.call(
      '4065f0',state.ownerActor,itemSlot
    );
    host.call(
      '40bef7',state.dialogWindow,value&0xff,
      second&0xff,first&0xff
    );
  }
);

export interface NativeShopOwnerState {
  bytes:Uint8Array;
  section0c:unknown;
  sectionE0:unknown;
  section1b0:unknown;
  section27c:unknown;
}

/** Original 0x46A917 four-section owner constructor. */
export const nativeConstructShopOwner46a917=defineNativeFunction(
  {
    address:'0x0046A917',name:'FUN_0046a917',
    evidence:
      'docs/native-main/pseudocode/0046a917.c; embedded section constructors and ' +
      'link bindings remain host calls'
  },
  (
    state:NativeShopOwnerState,host:{call(address:string,...args:unknown[]):number}
  ):NativeShopOwnerState=>{
    if(state.bytes.length<9)throw new RangeError(
      'Native shop owner is truncated'
    );
    host.call('473010',state.section0c);
    host.call('473060',state.sectionE0);
    host.call('472f50',state.section1b0);
    host.call('40e290',state.section27c);
    new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    ).setUint32(0,0,true);
    state.bytes[8]=0;
    host.call('472a30',state.section0c,state.section1b0);
    host.call('472fd0',state.section1b0,state.section0c);
    return state;
  }
);

export interface NativeShopColumnsState {
  modeByte:number;
  listWindow:unknown;
  primaryState:unknown;
  field1c:number;
}

export interface NativeShopColumnsHost {
  configureColumns(
    state:NativeShopColumnsState,count:number,
    columns:readonly number[]
  ):void;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:number
  ):number;
  call(address:string,...args:unknown[]):number;
}

/** Original 0x46B5E0 five-column shop layout. */
export const nativeLayoutShopColumns46b5e0=defineNativeFunction(
  {
    address:'0x0046B5E0',name:'FUN_0046b5e0',
    evidence:
      'docs/native-main/pseudocode/0046b5e0.c; column controls and width fit ' +
      'remain host adapters'
  },
  (
    state:NativeShopColumnsState,host:NativeShopColumnsHost
  ):void=>{
    if(state.modeByte===0){
      host.configureColumns(state,5,[0,4,5,0xb,9,5]);
      host.call('4676ef',state);
    }else{
      host.sendMessage(state.listWindow,0x1009,0,0);
    }
    host.call('466a73',state,state.primaryState);
    state.field1c=0;
    host.call('4640cd',state);
  }
);

/** Original 0x46B671 selected shop item action. */
export const nativeShopItemAction46b671=defineNativeFunction(
  {
    address:'0x0046B671',name:'FUN_0046b671',
    evidence:'docs/native-main/pseudocode/0046b671.c'
  },
  (
    state:NativeShopWindowState,itemValue:number,
    host:NativeShopWindowHost
  ):void=>{
    const record=host.call('463f9c',state,itemValue);
    if(host.controllerCallback(0x20,itemValue)!==0){
      host.call('465392');
      host.call('46b479',state,record);
    }
  }
);

/** Original 0x46BBE0 six-column shop layout. */
export const nativeLayoutShopColumns46bbe0=defineNativeFunction(
  {
    address:'0x0046BBE0',name:'FUN_0046bbe0',
    evidence:'docs/native-main/pseudocode/0046bbe0.c'
  },
  (
    state:NativeShopColumnsState,host:NativeShopColumnsHost
  ):void=>{
    if(state.modeByte===0){
      host.configureColumns(state,6,[0,3,1,2,5,8,6]);
      host.call('4676ef',state);
    }else{
      host.sendMessage(state.listWindow,0x1009,0,0);
    }
    host.call('46677d',state,state.primaryState,0xff,0,1);
    host.call('464d2b',state,0,0);
    state.field1c=0xffffffff;
    host.call('4640cd',state);
  }
);

export interface NativeShopButtonState {
  selectedIndex:number;
}

export interface NativeShopButtonHost {
  dialogControlId(control:unknown):number;
  systemColor(index:number):number;
  call(address:string,...args:unknown[]):number;
}

/** Original 0x46BDAC selected shop button paint. */
export const nativePaintShopButton46bdac=defineNativeFunction(
  {
    address:'0x0046BDAC',name:'FUN_0046bdac',
    evidence:
      'docs/native-main/pseudocode/0046bdac.c; system colors and gauge painting ' +
      'remain host adapters'
  },
  (
    state:NativeShopButtonState,dc:unknown,control:unknown,
    host:NativeShopButtonHost
  ):void=>{
    let foreground=host.systemColor(0x0f);
    let background=host.systemColor(8);
    if((state.selectedIndex&0xff)<3){
      const ids=[0x56f,0x572,0x575];
      if(
        host.dialogControlId(control)
        ===ids[state.selectedIndex&0xff]
      ){
        foreground=host.systemColor(0x0d);
        background=host.systemColor(0x0e);
      }
    }
    host.call(
      '4715ba',dc,control,foreground,background,1,0
    );
    host.call('46a6ae',state,dc,control);
  }
);

export interface NativeShopActionState {
  ownerActor:NativeRecord;
  inventoryState:unknown;
  configuration:unknown;
  listController:unknown;
}

export interface NativeShopActionHost {
  setTextBold(enabled:boolean):void;
  call(address:string,...args:unknown[]):number;
}

/** Original 0x46BEFB selected shop item activation. */
export const nativeActivateShopItem46befb=defineNativeFunction(
  {
    address:'0x0046BEFB',name:'FUN_0046befb',
    evidence:
      'docs/native-main/pseudocode/0046befb.c; item-state and controller callbacks ' +
      'remain host adapters'
  },
  (
    state:NativeShopActionState,itemSlot:number,
    host:NativeShopActionHost
  ):void=>{
    if(itemSlot>=3)return;
    if(
      (host.call(
        '4065f0',state.ownerActor,itemSlot
      )&0xff)===0xff
    )return;
    if(host.call('40d6e0',state.configuration)>199){
      host.setTextBold(false);
    }
    if(host.call('468cdc',state,itemSlot)!==0){
      host.setTextBold(true);
      host.call('46942a',state,itemSlot);
      host.call('4698af',state);
      host.call(
        '479a01',host.call('409500',state.ownerActor)
      );
      host.call('4640cd',state.listController);
    }
  }
);

export interface NativeShopPurchaseState {
  dialogWindow:unknown;
  inventoryState:unknown;
  listController:unknown;
}

export interface NativeShopPurchaseHost {
  itemRecordBytes(record:number):Uint8Array;
  setDlgItemInt(
    window:unknown,controlId:number,value:number,signed:boolean
  ):void;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x46B479 shop purchase quantity and inventory writeback.
 */
export const nativePurchaseShopItem46b479=defineNativeFunction(
  {
    address:'0x0046B479',name:'FUN_0046b479',
    evidence:
      'docs/native-main/pseudocode/0046b479.c; prompts, inventory state and list ' +
      'refresh remain host adapters'
  },
  (
    state:NativeShopPurchaseState,recordValue:number,
    host:NativeShopPurchaseHost
  ):void=>{
    const record=host.itemRecordBytes(recordValue);
    const id=record[0]??0;
    const price=host.call(
      '40c7a9',itemAddress(id),0
    );
    host.call('40e1d0',state.inventoryState);
    const held=host.call(
      '40db3e',state.inventoryState,id
    )&0xff;
    const promptState=new Uint8Array(0x60);
    host.call('472e50',promptState);
    host.call('463e67',state);
    const amount=host.call(
      '46dd57',promptState,state.dialogWindow,id,held,0
    );
    host.call('463e95',state);
    if(amount>0){
      const current=host.call(
        '40db3e',state.inventoryState,id
      )&0xff;
      host.call(
        '40dafb',state.inventoryState,id,
        (current-amount)&0xff
      );
      if(amount<current){
        host.call('464060',state,recordValue);
      }else{
        host.call('463f36',state);
        host.call('463dfa',state,recordValue);
        host.call('4640cd',state);
        host.call('463f67',state);
      }
      host.call(
        '40dbed',state.inventoryState,price*amount
      );
      host.setDlgItemInt(
        state.dialogWindow,0x475,
        host.call('40e1d0',state.inventoryState),false
      );
    }
    host.call('472ef0',promptState);
  }
);

export interface NativeShopOwnerConstructorState {
  bytes:Uint8Array;
  section08:unknown;
  section6a0:unknown;
}

/** Original 0x46BFA5 two-controller owner constructor. */
export const nativeConstructShopOwner46bfa5=defineNativeFunction(
  {
    address:'0x0046BFA5',name:'FUN_0046bfa5',
    evidence:
      'docs/native-main/pseudocode/0046bfa5.c; embedded constructors and link ' +
      'bindings remain host calls'
  },
  (
    state:NativeShopOwnerConstructorState,
    host:{call(address:string,...args:unknown[]):number}
  ):NativeShopOwnerConstructorState=>{
    host.call('4730b0',state.section08);
    host.call('4730d0',state.section6a0);
    if(state.bytes.length<4)throw new RangeError(
      'Native shop owner is truncated'
    );
    new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    ).setUint32(0,0,true);
    host.call('472a30',state.section08,state.section6a0);
    host.call('472fd0',state.section6a0,state.section08);
    return state;
  }
);

export interface NativeEmbeddedDialogState {
  controller:unknown;
}

export interface NativeEmbeddedDialogHost {
  bind(controller:unknown,window:unknown):void;
  call(address:string,...args:unknown[]):number;
}

/** Original 0x46CE1C embedded shop-dialog procedure bridge. */
export const nativeEmbeddedShopDialog46ce1c=defineNativeFunction(
  {
    address:'0x0046CE1C',name:'FUN_0046ce1c',
    evidence:
      'docs/native-main/pseudocode/0046ce1c.c; window-owner binding and dialog ' +
      'lifetime remain host adapters'
  },
  (
    state:NativeEmbeddedDialogState,window:unknown,message:number,
    wParam:number,lParam:unknown,host:NativeEmbeddedDialogHost
  ):number=>{
    if(message===0x110){
      state.controller=lParam;
      host.bind(lParam,window);
    }else if(message===2){
      if(state.controller){
        host.call(
          '46aa02',state.controller,window,2,wParam,lParam
        );
        host.bind(state.controller,0);
        state.controller=0;
      }
      return 0;
    }
    if(!state.controller)return 0;
    return host.call(
      '46aa02',state.controller,window,message,wParam,lParam
    );
  }
);

/** Original 0x46CEA9 embedded item-dialog procedure bridge. */
export const nativeEmbeddedItemDialog46cea9=defineNativeFunction(
  {
    address:'0x0046CEA9',name:'FUN_0046cea9',
    evidence:
      'docs/native-main/pseudocode/0046cea9.c; controller binding and lifetime ' +
      'remain host adapters'
  },
  (
    state:NativeEmbeddedDialogState,window:unknown,message:number,
    wParam:number,lParam:unknown,host:NativeEmbeddedDialogHost
  ):number=>{
    if(message===0x110){
      state.controller=lParam;
      host.bind(lParam,window);
    }else if(message===2){
      if(state.controller){
        host.call(
          '46b7ce',state.controller,window,2,wParam,lParam
        );
        host.bind(state.controller,0);
        state.controller=0;
      }
      return 0;
    }
    if(!state.controller)return 0;
    return host.call(
      '46b7ce',state.controller,window,message,wParam,lParam
    );
  }
);

export interface NativeShopDialogState {
  ownerWindow:unknown;
  primaryController:unknown;
  secondaryController:unknown;
  innerController:unknown;
}

export interface NativeShopDialogHost {
  dispatch(
    controller:unknown,message:number,wParam:unknown,lParam:unknown
  ):number;
  controllerCallback(
    controller:unknown,offset:number,...args:unknown[]
  ):number;
  captureWindow():unknown;
  releaseCapture():void;
  endDialog(window:unknown,result:number):void;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:unknown
  ):number;
  notification(lParam:unknown):{hwndFrom:unknown;code:number};
  call(address:string,...args:unknown[]):number;
}

/** Original 0x46B7CE embedded item controller procedure. */
export const nativeShopDialogProc46b7ce=defineNativeFunction(
  {
    address:'0x0046B7CE',name:'FUN_0046b7ce',
    evidence:
      'docs/native-main/pseudocode/0046b7ce.c; child controllers and window ' +
      'lifetime remain host adapters'
  },
  (
    state:NativeShopDialogState,window:unknown,message:number,
    wParam:number,lParam:unknown,host:NativeShopDialogHost
  ):number=>{
    if(message===0x110){
      host.call('46b931',state);
      host.dispatch(
        state.primaryController,0x110,wParam,0x5b1
      );
      host.dispatch(
        state.secondaryController,0x110,wParam,0x3eb
      );
      host.call(
        '472a30',state.primaryController,state.secondaryController
      );
      host.call('46b9dc',state,0);
      return 0;
    }
    if(host.dispatch(
      state.primaryController,message,wParam,lParam
    )!==0)return 1;
    if(host.dispatch(
      state.secondaryController,message,wParam,lParam
    )!==0)return 1;
    if(message===0x4e){
      const notification=host.notification(lParam);
      if(notification.code===-0x227){
        host.call(
          '46b9dc',state,
          host.sendMessage(
            notification.hwndFrom,0x130b,0,0
          )&0xff
        );
      }
    }else if(message===0x111&&(wParam&0xffff)===2){
      host.endDialog(state.ownerWindow,0);
    }
    return 0;
  }
);

/** Original 0x46AA02 embedded composite dialog procedure. */
export const nativeShopDialogProc46aa02=defineNativeFunction(
  {
    address:'0x0046AA02',name:'FUN_0046aa02',
    evidence:
      'docs/native-main/pseudocode/0046aa02.c; child controller dispatch, capture ' +
      'and inner item-window callbacks remain host adapters'
  },
  (
    state:NativeShopDialogState,window:unknown,message:number,
    wParam:number,lParam:unknown,host:NativeShopDialogHost
  ):number=>{
    if(message===0x110){
      host.call('46aeb8',state);
      host.dispatch(
        state.secondaryController,0x110,wParam,0x3eb
      );
      host.dispatch(
        state.primaryController,0x110,wParam,0x5b1
      );
      host.call('44f960',state.innerController,state.ownerWindow);
      host.call('469c60',state.innerController);
      host.call('46af6e',state,0);
      return 0;
    }
    if(host.dispatch(
      state.primaryController,message,wParam,lParam
    )!==0)return 1;
    if(host.dispatch(
      state.secondaryController,message,wParam,lParam
    )!==0)return 1;
    if(message===0x20){
      return host.call(
        '46a7e8',state.innerController,wParam,
        Number(lParam)&0xffff
      );
    }
    if(message===2){
      host.call('469e77');
      host.call('44f960',state.innerController,0);
    }else if(message===0x4e){
      const notification=host.notification(lParam);
      if(notification.code===-0x227){
        host.call(
          '46af6e',state,
          host.sendMessage(
            notification.hwndFrom,0x130b,0,0
          )&0xff
        );
      }
    }else if(message===0x2b){
      return host.call('46a1a3',state.innerController,lParam);
    }else if(message===0x2c){
      return host.call(
        '46a118',state.innerController,wParam,lParam
      );
    }else if(message===0x111){
      const command=wParam&0xffff;
      if(command===0x403){
        host.call('469adc',state.innerController,-1);
      }else if(command===2){
        host.endDialog(state.ownerWindow,0);
      }else if(command===0x404){
        host.call('469adc',state.innerController,1);
      }else if(command===0x44a){
        host.call(
          '469ecb',state.innerController,
          (wParam>>>16)&0xffff,lParam
        );
      }
    }else if(message===0x138){
      host.controllerCallback(
        state.innerController,0,wParam,lParam
      );
    }else if(message===0x200){
      return host.call('46a852',state.innerController);
    }else if(message===0x202||message===0x205){
      if(host.captureWindow()===window){
        host.call('46a72e',state.innerController);
        const value=host.call('469b7e',state.innerController)&0xff;
        host.controllerCallback(
          state.innerController,message===0x202?8:0x0c,value
        );
        host.call('46a75c',state.innerController);
      }
    }
    return 0;
  }
);

export interface NativeShopRemovalState {
  listWindow:unknown;
  inventoryState:unknown;
  ownerView:unknown;
  selectedIndex:number;
}

export interface NativeShopRemovalHost {
  itemRecordBytes(record:number):Uint8Array;
  controllerCallback(offset:number,...args:unknown[]):number;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:number
  ):number;
  call(address:string,...args:unknown[]):number;
}

/** Original 0x46BC8D shop owned-item removal. */
export const nativeRemoveShopItem46bc8d=defineNativeFunction(
  {
    address:'0x0046BC8D',name:'FUN_0046bc8d',
    evidence:
      'docs/native-main/pseudocode/0046bc8d.c; list selection, item removal and ' +
      'callbacks remain host adapters'
  },
  (
    state:NativeShopRemovalState,itemValue:number,
    host:NativeShopRemovalHost
  ):void=>{
    if(itemValue<0)return;
    const recordValue=host.call('463f9c',state,itemValue);
    const record=host.itemRecordBytes(recordValue);
    if(record.length<4)throw new RangeError(
      'Native shop item record is truncated'
    );
    const id=record[0]!;
    const owner=host.call('472f30',state.ownerView);
    if(host.call('407907',owner,id)===0)return;
    host.call('40d4f3',state.inventoryState,record[1]);
    state.selectedIndex=itemValue;
    const removed=record.slice(0,8);
    record[0]=0xff;
    record[2]=0;
    record[3]=0;
    host.call('47467a',0x004b69b0,9,1);
    host.call('463f36',state);
    const count=host.sendMessage(
      state.listWindow,0x1028,0,0
    );
    const total=host.call('41c3c0',state);
    if(count<total){
      host.call('468d7e',state.ownerView,removed);
      host.call('463dfa',state,record);
    }else{
      host.call('463dfa',state,record);
      host.call('468d7e',state.ownerView,removed);
    }
    host.call('463f67',state);
    host.call('4640cd',state);
    const selected=host.controllerCallback(0x10);
    host.controllerCallback(0x30,selected);
  }
);
