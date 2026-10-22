import {defineNativeFunction} from '../registry';
import {
  nativeEquippedItemActionCode,nativeItemResale,grantNativeConsumable,
  type NativeCommonRecord
} from './items';
import {
  nativeConfigDerivedByte07,nativeItemSlotClass,
  type NativeIndexedRecord
} from './miscNativeFunctions';
import {
  nativeCharacterDword04
} from './recordFields';
import {
  nativeConfigMoney
} from '../script/scenarioConfigCommand';
import {
  nativeConfigAddMoney,nativeConfigSetMoney
} from '../script/scenarioConfigCommand';
import type {NativeConfigState} from '../script/scenarioConfigCommand';
import {
  nativeDispatchMenuMainFlow,type NativeMenuMainFlowHost
} from './menuDialog';
import {
  nativeIncrementCaptureCounter,type NativeCaptureHost,
  nativeBeginWindowUpdate,
  nativeFitTabWidths,nativeEndWindowUpdate,
  nativeReleaseCommandReference,type NativeTabLayoutHost,
  type NativeWindowUpdateHost
} from './toolbarControl';
import {
  nativeDeleteFoundListItem,
  nativeSetIndexedToolbarBitmap,
  type NativeMenuListRecord,type NativeToolbarBitmapFromListHost
} from './listController';
import {
  nativeQueryToolbarState,type NativeToolbarStateHost
} from './toolbarControl';
import {
  nativeRefreshSoundUi,type NativeSoundState
} from './sound';
import {
  nativeFormatTextVarargs,type NativeFormatArgument
} from './textFormat';

export interface NativeEquipmentSaleState {
  window:number;
  row:Uint8Array;
  common:NativeCommonRecord;
  config:NativeConfigState;
  configRecord:NativeIndexedRecord;
  listRecord:NativeMenuListRecord;
  capture:{counter:number};
  update:{lockCount:number};
  reference:{references:number};
  toolbarRecord:NativeMenuListRecord;
  toolbarAddress:number;
}

export interface NativeEquipmentSaleHost
  extends NativeMenuMainFlowHost,NativeCaptureHost,
    NativeWindowUpdateHost {
  classRecord(index:number):NativeIndexedRecord;
  itemRecord(index:number):NativeIndexedRecord;
  bytesAt(address:number):Uint8Array;
  formatText(
    address:number,args:readonly NativeFormatArgument[]
  ):Uint8Array;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:unknown
  ):number;
  endDialog(window:unknown,result:number):void;
  sendToolbar(message:number,wParam:number,state:Int32Array):number;
  clientWidth(window:number):number;
  itemWidth(index:number):number;
  showWindow(window:number,visible:boolean):void;
  mulDiv(value:number,numerator:number,denominator:number):number;
  setDlgItemInt(
    window:unknown,controlId:number,value:number,signed:boolean
  ):boolean;
  postMessage(window:unknown,message:number,wParam:number,lParam:number):void;
  onReferenceZero():void;
}

function itemData(
  record:{bytes:Uint8Array}
):{categoryByte:number;priceByte:number}{
  return {
    categoryByte:record.bytes[0x11]??0,
    priceByte:record.bytes[0x12]??0
  };
}

/**
 * Original 0x46B043 equipment-row sale controller. Price calculation, class
 * text selection, capture/update/reference counts, row clearing, money write
 * and consumable inventory writeback preserve their native order.
 */
export const nativeSellEquipmentRow=defineNativeFunction(
  {
    address:'0x0046B043',name:'FUN_0046b043',
    evidence:'docs/native-main/pseudocode/0046b043.c'
  },
  (
    state:NativeEquipmentSaleState,row:Uint8Array,
    host:NativeEquipmentSaleHost
  ):void=>{
    if(row.length<3){
      throw new RangeError('Native equipment sale row is truncated');
    }
    const itemId=row[0]!;
    const slot=row[1]!;
    const level=row[2]!;
    const item=host.itemRecord(itemId);
    const resale=nativeItemResale(itemData(item),level);
    nativeConfigMoney(state.config);
    const itemClass=nativeItemSlotClass(item);
    const itemPointer=0x004a1140+itemId*0x19;
    const text=itemClass===2
      ?host.formatText(
        0x00486df8,[host.bytesAt(itemPointer),resale]
      )
      :host.formatText(
        0x00486dd8,[level,host.bytesAt(itemPointer),resale]
      );
    nativeIncrementCaptureCounter(state.capture,host);
    const classIndex=nativeConfigDerivedByte07(
      state.configRecord
    )&0xff;
    const classRecord=host.classRecord(classIndex);
    const accepted=nativeDispatchMenuMainFlow(
      state.window,nativeCharacterDword04(classRecord),text,2,host
    );
    if(accepted!==0){
      nativeBeginWindowUpdate(state.update,state.window,host);
      nativeDeleteFoundListItem(
        state.toolbarRecord,text,state.update,{
          lock:host.lock,unlock:host.unlock,
          sendMessage:host.sendMessage
        }
      );
      nativeFitTabWidths(
        {
          window:state.window,count:state.listRecord.bytes[0x14]??0
        },{
          clientWidth:host.clientWidth,itemWidth:host.itemWidth,
          send:host.sendMessage,showWindow:host.showWindow,
          mulDiv:host.mulDiv
        } as NativeTabLayoutHost
      );
      nativeEndWindowUpdate(state.update,host);
      nativeConfigAddMoney(state.config,resale);
      host.setDlgItemInt(
        state.window,0x475,nativeConfigMoney(state.config),false
      );
      if(slot<200){
        const action=nativeEquippedItemActionCode(
          state.common,slot,{itemRecord:host.itemRecord}
        );
        if(action!==0xff){
          const replacement=host.itemRecord(action);
          const replacementPointer=0x004a1140+action*0x19;
          const replacementText=host.formatText(
            0x00486e40,[
              level,host.bytesAt(itemPointer),
              host.bytesAt(replacementPointer)
            ]
          );
          const replacementClassIndex=nativeConfigDerivedByte07(
            state.configRecord
          )&0xff;
          const replacementClass=host.classRecord(replacementClassIndex);
          nativeDispatchMenuMainFlow(
            state.window,nativeCharacterDword04(replacementClass),
            replacementText,0,host
          );
          const stock=Array.from(state.common.bytes.subarray(0x26b));
          const grant=grantNativeConsumable(
            stock,action,nativeConfigMoney(state.config),resale
          );
          state.common.bytes.set(grant.stock,0x26b);
          nativeConfigSetMoney(state.config,grant.money);
          if(grant.returned===1){
            nativeSetIndexedToolbarBitmap(
              state.toolbarRecord,action,
              state.toolbarAddress,{
                send:host.sendToolbar,
                sendMessage:host.sendMessage,endDialog:host.endDialog
              }
            );
          }
        }
        const offset=slot*8+0x54;
        if(offset+3>=state.listRecord.bytes.length){
          throw new RangeError('Native equipment sale row is truncated');
        }
        state.listRecord.bytes[offset]=0xff;
        state.listRecord.bytes[offset+2]=0;
        state.listRecord.bytes[offset+3]=0;
      }
      host.postMessage(state.window,0x405,0,slot);
    }
    nativeReleaseCommandReference(state.reference,host.onReferenceZero);
  }
);

export interface NativeEquipmentSaleEntryState {
  sale:NativeEquipmentSaleState;
  sound:NativeSoundState;
}

export interface NativeEquipmentSaleEntryHost
  extends NativeEquipmentSaleHost,NativeToolbarStateHost {
  rowAt(pointer:number):Uint8Array;
  invokeSelectionSlot20(value:number):number;
}

/** Original 0x46B3DA selected-row sale entry. */
export const nativeSellSelectedEquipment=defineNativeFunction(
  {
    address:'0x0046B3DA',name:'FUN_0046b3da',
    evidence:'docs/native-main/pseudocode/0046b3da.c'
  },
  (
    state:NativeEquipmentSaleEntryState,value:number,
    host:NativeEquipmentSaleEntryHost
  ):void=>{
    const pointer=nativeQueryToolbarState(host,value);
    if(host.invokeSelectionSlot20(value)!==0){
      nativeRefreshSoundUi(state.sound);
      nativeSellEquipmentRow(state.sale,host.rowAt(pointer),host);
    }
  }
);
