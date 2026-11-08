import {defineNativeFunction} from '../registry';
import {
  nativeConfigDerivedByte07,nativeReadFirstDwordActor,
  nativeItemSlotClass,nativeItemTypeNotThree,nativeItemTypeLessTwo,
  nativeItemDualFlag,nativeActorPercentByte12,
  nativeWindowIndexedByte08,nativeWindowIndexedByte18,
  nativeTripleByte2e,nativeTripleByte2f,nativeTripleByte30,
  type NativeIndexedRecord
} from './miscNativeFunctions';
import {
  nativeAddItem,nativeConsumableStockCount,nativeCountItemSlots,
  nativeItemResale,type NativeAddItemHost,type NativeCommonRecord
} from './items';
import {
  nativeCountCharactersEquippingItem,nativeEquipmentSlotEligibility,
  type NativeEquipmentTables
} from './equipment';
import {
  nativeEquipmentAttribute,type NativeItemAttribute
} from './attributes';
import {nativeEquipmentEffectValueText} from './unitInfo';
import {nativeCharacterByte11} from './recordFields';
import {nativePartyAvailable} from '../script/partySelectionCommand';
import {
  nativeTripleRecordByte13,nativeTripleRecordByte14,
  nativeTripleRecordByte15,nativeStringCompare
} from './recordLeaves';
import {
  nativeChangeToolbarBitmap,nativeFitTabWidths,
  type NativeTabLayoutHost,type NativeToolbarStateHost
} from './toolbarControl';
import {
  nativeFreeHeapAllocation481020,type NativeHeapFreeHost
} from './arrayLifecycle';
import {
  nativeBeginWindowUpdate,nativeEndWindowUpdate,
  type NativeWindowUpdateHost
} from './toolbarControl';
import {
  nativeHitTestCaptureControls,
  type NativeCaptureHitHost,type NativeCaptureHitState
} from './mfcWindowState';

export interface NativeColumnListRecord {
  bytes:Uint8Array;
}

export interface NativeColumnListHost extends NativeTabLayoutHost {
  setColumn(
    window:number,column:number,label:string,
    align:0|1|2
  ):void;
}

export interface NativeMenuListRecord {
  bytes:Uint8Array;
}

export interface NativeMenuListHost {
  sendMessage(window:number,message:number,wParam:number,lParam:unknown):number;
  endDialog(window:number,result:number):void;
}

function menuListDword(record:NativeMenuListRecord,offset:number):number{
  if(offset<0||offset+4>record.bytes.length){
    throw new RangeError('Native menu-list record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

function writeMenuListDword(
  record:NativeMenuListRecord,offset:number,value:number
):void{
  if(offset<0||offset+4>record.bytes.length){
    throw new RangeError('Native menu-list record is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

function indexedDword(record:NativeIndexedRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native indexed record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getInt32(offset,true);
}

function itemAttribute(
  itemId:number,definition:NativeIndexedRecord
):NativeItemAttribute{
  if(definition.bytes.length<0x18){
    throw new RangeError('Native item definition is truncated');
  }
  return {
    id:itemId&0xff,
    categoryByte:definition.bytes[0x11]!,
    baseValue:definition.bytes[0x15]!,
    growthValue:definition.bytes[0x17]!,
    equipmentEffectCategory:definition.bytes[0x14]!,
    secondaryValue:definition.bytes[0x16]!
  };
}

export interface NativeItemSortState {
  definitions:readonly NativeIndexedRecord[];
  common:NativeCommonRecord;
  characters:readonly NativeIndexedRecord[];
}

function sortDefinition(
  state:NativeItemSortState,itemId:number
):NativeIndexedRecord{
  const definition=state.definitions[itemId&0xff];
  if(!definition){
    throw new RangeError(`Missing native item definition ${itemId&0xff}`);
  }
  return definition;
}

/**
 * Original 0x4671A5 item-list comparison modes. Direction and evaluation
 * order follow the native switch, including right/left checks for modes
 * 1/2/5/7/10/11 and left/right checks for modes 3/4/6/9.
 */
export const nativeCompareItemListRows=defineNativeFunction(
  {
    address:'0x004671A5',
    name:'FUN_004671a5',
    evidence:'docs/native-main/pseudocode/004671a5.c'
  },
  (
    left:NativeIndexedRecord,right:NativeIndexedRecord,mode:number,
    state:NativeItemSortState
  ):number=>{
    const leftId=left.bytes[0]??0,rightId=right.bytes[0]??0;
    const leftDefinition=sortDefinition(state,leftId);
    const rightDefinition=sortDefinition(state,rightId);
    switch(mode) {
    case 0:
      return leftId-rightId;
    case 1:
    case 2:{
      const offset=mode===1?2:3;
      const rightClass=nativeItemSlotClass(rightDefinition);
      const rightValue=rightClass<2?(right.bytes[offset]??0):-1;
      const leftClass=nativeItemSlotClass(leftDefinition);
      const leftValue=leftClass<2?(left.bytes[offset]??0):-1;
      return rightValue-leftValue;
    }
    case 3:
    case 4:
      return nativeCharacterByte11(leftDefinition)
        -nativeCharacterByte11(rightDefinition);
    case 5:{
      const rightValue=nativeItemTypeLessTwo(rightDefinition)
        ?nativeEquipmentAttribute(
          itemAttribute(rightId,rightDefinition),right.bytes[2]??0
        )
        :nativeEquipmentEffectValueText(
          itemAttribute(rightId,rightDefinition)
        ).value;
      const leftValue=nativeItemTypeLessTwo(leftDefinition)
        ?nativeEquipmentAttribute(
          itemAttribute(leftId,leftDefinition),left.bytes[2]??0
        )
        :nativeEquipmentEffectValueText(
          itemAttribute(leftId,leftDefinition)
        ).value;
      return rightValue-leftValue;
    }
    case 6:
      return nativeActorPercentByte12(leftDefinition)
        -nativeActorPercentByte12(rightDefinition);
    case 7:{
      const score=(itemId:number,definition:NativeIndexedRecord):number=>
        nativeItemTypeNotThree(definition)
          ?nativeCountItemSlots(state.common,itemId)
            +nativeCountCharactersEquippingItem(
              itemId,definition,state.characters
            )
          :nativeConsumableStockCount(
            state.common.bytes.subarray(0x26b),itemId
          );
      return score(rightId,rightDefinition)-score(leftId,leftDefinition);
    }
    case 8:
      return indexedDword(right,4)-indexedDword(left,4);
    case 9:
      return nativeItemResale({
        categoryByte:leftDefinition.bytes[0x11]!,
        priceByte:leftDefinition.bytes[0x12]!
      },left.bytes[2]??0)-nativeItemResale({
        categoryByte:rightDefinition.bytes[0x11]!,
        priceByte:rightDefinition.bytes[0x12]!
      },right.bytes[2]??0);
    case 10:
      return Number(nativeItemDualFlag(leftDefinition))
        -Number(nativeItemDualFlag(rightDefinition));
    case 11:{
      const score=(itemId:number,definition:NativeIndexedRecord):number=>
        nativeItemTypeNotThree(definition)
          ?nativeCountItemSlots(state.common,itemId)
          :nativeConsumableStockCount(
            state.common.bytes.subarray(0x26b),itemId
          );
      return score(rightId,rightDefinition)-score(leftId,leftDefinition);
    }
    case 12:
      return indexedDword(left,8)-indexedDword(right,8);
    default:
      return 0;
    }
  }
);

/**
 * Original 0x41EEC0 actor-name lookup over 512 native records. The compared
 * name field begins at record +8; exhaustion returns 0xFFFF.
 */
export const nativeFindActorName=defineNativeFunction(
  {
    address:'0x0041EEC0',
    name:'FUN_0041eec0',
    evidence:'docs/native-main/pseudocode/0041eec0.c'
  },
  (
    name:Uint8Array,actors:readonly NativeIndexedRecord[]
  ):number=>{
    for(let index=0;index<0x200;index++){
      const actor=actors[index];
      if(!actor||actor.bytes.length<8){
        throw new RangeError(`Native actor name record ${index} is missing`);
      }
      if(nativeStringCompare(name,actor.bytes.subarray(8))===0)return index;
    }
    return 0xffff;
  }
);

/** Original 0x41C3C0 list-count message dispatch. */
export const nativeQueryMenuListItemCount=defineNativeFunction(
  {
    address:'0x0041C3C0',
    name:'FUN_0041c3c0',
    evidence:'docs/native-main/pseudocode/0041c3c0.c'
  },
  (record:NativeMenuListRecord,host:NativeMenuListHost):number=>{
    return host.sendMessage(menuListDword(record,0x10),0x1004,0,0);
  }
);

/**
 * Original 0x46400E guarded top-index query. A zero item count returns zero
 * without sending LVM_GETTOPINDEX; otherwise the request targets control +0x10.
 */
export const nativeQueryMenuListTopIndex=defineNativeFunction(
  {
    address:'0x0046400E',name:'FUN_0046400e',
    evidence:'docs/native-main/pseudocode/0046400e.c'
  },
  (record:NativeMenuListRecord,host:NativeMenuListHost):number=>{
    if(nativeQueryMenuListItemCount(record,host)===0)return 0;
    return host.sendMessage(menuListDword(record,0x10),0x1027,0,0);
  }
);

export interface NativeResizeMenuListHost extends NativeMenuListHost {
  isWindow(window:number):boolean;
  clientRect(window:number):{
    left:number;top:number;right:number;bottom:number;
  };
  listWindow(record:NativeMenuListRecord):number;
  lock(window:number):void;
  unlock():void;
  lockCount():number;
  setLockCount(value:number):void;
  sendToolbar(message:number,wParam:number,state:Int32Array):number;
}

/**
 * Original 0x464239 ListView resize/arrange procedure.
 *
 * An empty list with a positive +0x4C reserve returns after synthesizing the
 * target rectangle bottom. Otherwise the top index is queried, the rectangle's
 * left edge is zeroed, LVM_ARRANGE (0x100E) is sent and a nonzero result
 * stores the target height at +0x4C.
 */
export const nativeResizeMenuList=defineNativeFunction(
  {
    address:'0x00464239',
    name:'FUN_00464239',
    evidence:'docs/native-main/pseudocode/00464239.c'
  },
  (
    record:NativeMenuListRecord,target:Int32Array|number[],
    host:NativeResizeMenuListHost
  ):number=>{
    const control=menuListDword(record,0x10);
    const count=host.sendMessage(control,0x1004,0,0);
    let topIndex=0;
    const extraHeight=menuListDword(record,0x4c)|0;
    let rect:number[]|undefined;
    if(count===0){
      if(extraHeight>0){
        const window=menuListDword(record,0x48);
        const client=host.clientRect(window);
        if(!host.isWindow(window)){
          client.bottom=client.top;
        }else{
          client.top=client.bottom;
        }
        client.bottom+=extraHeight;
        if(target.length>=4){
          target[0]=client.left;
          target[1]=client.top;
          target[2]=client.right;
          target[3]=client.bottom;
        }
        return 1;
      }
      nativeChangeToolbarBitmap(
        {send:host.sendToolbar},
        0,0
      );
    }else{
      topIndex=nativeQueryMenuListTopIndex(record,host);
    }
    if(target.length>=4){
      target[0]=0;
      rect=Array.from(target);
    }
    const result=host.sendMessage(
      control,0x100e,topIndex,rect
    );
    if(
      result!==0&&target.length>=4
    )writeMenuListDword(
      record,0x4c,target[3]!-target[1]!
    );
    if(count===0){
      const update={lockCount:host.lockCount()};
      nativeDeleteFoundListItem(
        record,0,update,{
          lock:host.lock,
          unlock:host.unlock,
          sendMessage:host.sendMessage
        }
      );
      host.setLockCount(update.lockCount);
    }
    return result;
  }
);

/**
 * Original 0x464FEF list-state reset. Dwords +0x0C/+0x10, byte +0x14 and
 * allocation fields +0x18/+0x1C/+0x20 are cleared in native order, with the
 * former +0x18 allocation released through 0x481020 in between.
 */
export const nativeResetMenuListState=defineNativeFunction(
  {
    address:'0x00464FEF',name:'FUN_00464fef',
    evidence:'docs/native-main/pseudocode/00464fef.c'
  },
  (
    record:NativeMenuListRecord,
    host:NativeHeapFreeHost
  ):void=>{
    if(record.bytes.length<0x24){
      throw new RangeError('Native menu-list reset record is truncated');
    }
    const data=new DataView(
      record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
    );
    data.setUint32(0x0c,0,true);
    data.setUint32(0x10,0,true);
    record.bytes[0x14]=0;
    const allocation=data.getUint32(0x18,true);
    if(allocation!==0)nativeFreeHeapAllocation481020(allocation,host);
    data.setUint32(0x18,0,true);
    data.setUint32(0x1c,0xffffffff,true);
    data.setUint32(0x20,0,true);
  }
);

export interface NativeMenuListOwnerHost {
  windowStyle(window:unknown):number;
  parentWindow(window:unknown):unknown;
  modalOwner(window:unknown):unknown;
}

export interface NativeMenuListMouseDownHost
  extends NativeMenuListOwnerHost,NativeCaptureHitHost {
  invokeSlot4(value:number):void;
  setCapture(window:unknown):void;
}

/**
 * Original 0x463ECD list owner gate. The stored window is walked upward while
 * WS_CHILD (0x40000000) remains set. Lazy suppression field +0x20 must be zero
 * and the root must not have a modal owner for the list to be actionable.
 */
export const nativeMenuListOwnerEnabled=defineNativeFunction(
  {
    address:'0x00463ECD',name:'FUN_00463ecd',
    evidence:'docs/native-main/pseudocode/00463ecd.c'
  },
  (
    record:NativeMenuListRecord,host:NativeMenuListOwnerHost
  ):boolean=>{
    let window:unknown=readMenuListPointer(record,0x0c);
    while(
      ((host.windowStyle(window)>>>0)&0x40000000)===0x40000000
    )window=host.parentWindow(window);
    if(menuListDword(record,0x20)!==0)return false;
    return !host.modalOwner(window);
  }
);

export interface NativeMenuListSelectionHost {
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:unknown
  ):number;
  invokeSlot30(object:NativeMenuListRecord,value:number):number;
}

/**
 * Original 0x464535 first-item state scan. LVM_GETITEMSTATE (0x102C) is sent
 * with state mask 2 until a match or the count is exhausted. The native count
 * is queried again after the loop; exhaustion returns 0xFFFFFFFF.
 */
export const nativeFindFirstListItemState=defineNativeFunction(
  {
    address:'0x00464535',name:'FUN_00464535',
    evidence:'docs/native-main/pseudocode/00464535.c'
  },
  (
    record:NativeMenuListRecord,
    host:{sendMessage(window:unknown,message:number,wParam:number,lParam:number):number}
  ):number=>{
    const window=readMenuListPointer(record,0x10);
    let index=0;
    while(true){
      const count=host.sendMessage(window,0x1004,0,0)|0;
      if(index>=count)break;
      if(host.sendMessage(window,0x102c,index,2)!==2)break;
      index++;
    }
    return index===(host.sendMessage(window,0x1004,0,0)|0)
      ?0xffffffff:index;
  }
);

/**
 * Original 0x464F8E first matching list selection. Owner checks and state
 * lookup precede LVM_SETITEMSTATE (0x102B) with state 0/mask 3, followed by
 * virtual slot +0x30 with value 0xFFFFFFFF.
 */
export const nativeActivateFirstListItem=defineNativeFunction(
  {
    address:'0x00464F8E',name:'FUN_00464f8e',
    evidence:'docs/native-main/pseudocode/00464f8e.c'
  },
  (
    record:NativeMenuListRecord,
    ownerHost:NativeMenuListOwnerHost,
    selectionHost:NativeMenuListSelectionHost
  ):void=>{
    if(!nativeMenuListOwnerEnabled(record,ownerHost))return;
    const index=nativeFindFirstListItemState(record,selectionHost);
    if((index|0)<0)return;
    selectionHost.sendMessage(
      readMenuListPointer(record,0x10),0x102b,index,{
        state:0,stateMask:3
      }
    );
    selectionHost.invokeSlot30(record,0xffffffff);
  }
);

/**
 * Original 0x463FDA LVM_FINDITEM request. The native LVFINDINFO supplies
 * flags 1 and the caller's text pointer; the untouched padding dword is not
 * part of the message contract.
 */
export const nativeFindMenuListItem=defineNativeFunction(
  {
    address:'0x00463FDA',name:'FUN_00463fda',
    evidence:'docs/native-main/pseudocode/00463fda.c'
  },
  (
    record:NativeMenuListRecord,text:unknown,
    host:{sendMessage(
      window:unknown,message:number,wParam:number,
      findInfo:{flags:number;text:unknown}
    ):number}
  ):number=>host.sendMessage(
    readMenuListPointer(record,0x10),0x100d,0xffffffff,{
      flags:1,text
    }
  )
);

/**
 * Original 0x46A77F window-owner gate. It walks WS_CHILD parents, rejects a
 * nonzero counter at +0x2C, and requires no modal owner on the root.
 */
export const nativeMenuListOwnerEnabled2c=defineNativeFunction(
  {
    address:'0x0046A77F',name:'FUN_0046a77f',
    evidence:'docs/native-main/pseudocode/0046a77f.c'
  },
  (
    record:NativeMenuListRecord,host:NativeMenuListOwnerHost
  ):boolean=>{
    let window:unknown=readMenuListPointer(record,0x04);
    while(
      ((host.windowStyle(window)>>>0)&0x40000000)===0x40000000
    )window=host.parentWindow(window);
    if(menuListDword(record,0x2c)!==0)return false;
    return !host.modalOwner(window);
  }
);

/**
 * Original 0x46A7E8 menu-list mouse-down entry. The low word is checked
 * before the owner gate; the hit is always dispatched through vtable +0x04,
 * and capture starts only for hits zero through two.
 */
export const nativeBeginMenuListMouseCapture=defineNativeFunction(
  {
    address:'0x0046A7E8',name:'FUN_0046a7e8',
    evidence:'docs/native-main/pseudocode/0046a7e8.c'
  },
  (
    record:NativeMenuListRecord&NativeCaptureHitState,
    _unused:unknown,lowWord:number,host:NativeMenuListMouseDownHost
  ):0|1=>{
    if((lowWord&0xffff)===0xffff)return 0;
    if(!nativeMenuListOwnerEnabled2c(record,host))return 0;
    const hit=nativeHitTestCaptureControls(record,host);
    host.invokeSlot4(hit);
    if(hit<3){
      host.setCapture(readMenuListPointer(record,0x04));
      return 1;
    }
    return 0;
  }
);

/**
 * Original 0x464060 list-find and full-row redraw. A nonnegative find result
 * receives LVM_REDRAWITEMS (0x1015) with the same index in both arguments,
 * followed by UpdateWindow.
 */
export const nativeFindAndRedrawListItem=defineNativeFunction(
  {
    address:'0x00464060',name:'FUN_00464060',
    evidence:'docs/native-main/pseudocode/00464060.c'
  },
  (
    record:NativeMenuListRecord,text:unknown,
    host:{
      sendMessage(
        window:unknown,message:number,wParam:number,lParam:unknown
      ):number;
      updateWindow(window:unknown):void;
    }
  ):boolean=>{
    const window=readMenuListPointer(record,0x10);
    const index=nativeFindMenuListItem(record,text,host);
    if(index===-1)return false;
    host.sendMessage(window,0x1015,index,index);
    host.updateWindow(window);
    return true;
  }
);

/**
 * Original 0x46CB68 list comparison through virtual slot +0x54. The
 * 0xFFFFFFFF sentinel returns the raw first-second difference; otherwise the
 * native calls are evaluated in second-then-first order and subtracted.
 */
export const nativeCompareMenuListValues=defineNativeFunction(
  {
    address:'0x0046CB68',name:'FUN_0046cb68',
    evidence:'docs/native-main/pseudocode/0046cb68.c'
  },
  (
    object:NativeMenuListRecord,first:number,second:number,third:number,
    host:{
      invokeSlot54(object:NativeMenuListRecord,a:number,b:number):number;
    }
  ):number=>{
    if((third>>>0)===0xffffffff){
      return ((first|0)-(second|0))|0;
    }
    const secondValue=host.invokeSlot54(
      object,third>>>0,second&255
    );
    const firstValue=host.invokeSlot54(
      object,third&255,first&255
    );
    return ((secondValue|0)-(firstValue|0))|0;
  }
);

/**
 * Original 0x46CD90 comparison-result text and style selector. Virtual slot
 * +0x54 supplies the result; result 0xFF formats `--`, other values `%d`, and
 * results 1/2/3 map to their native state masks before the default mask.
 */
export const nativeFormatMenuComparison=defineNativeFunction(
  {
    address:'0x0046CD90',name:'FUN_0046cd90',
    evidence:'docs/native-main/pseudocode/0046cd90.c'
  },
  (
    object:unknown,first:number,second:number,
    host:{
      invokeSlot54(
        object:unknown,first:number,second:number
      ):number;
    }
  ):{text:string;stateMask:number}=>{
    const result=host.invokeSlot54(object,first,second)|0;
    const text=result===0xff?'--':String(result);
    const stateMask=result===1
      ?0x100003d
      :result===2?0x100005b
        :result===3?0x1000026:0x100001e;
    return {text,stateMask};
  }
);

/**
 * Original 0x463DFA find-and-delete row operation. The find result is checked
 * before nested window locking, LVM_DELETEITEM (0x1008), LVM_UPDATE (0x102A)
 * and lock release.
 */
export const nativeDeleteFoundListItem=defineNativeFunction(
  {
    address:'0x00463DFA',name:'FUN_00463dfa',
    evidence:'docs/native-main/pseudocode/00463dfa.c'
  },
  (
    record:NativeMenuListRecord,text:unknown,
    updateState:{lockCount:number},
    host:NativeWindowUpdateHost&{
      sendMessage(
        window:unknown,message:number,wParam:number,lParam:unknown
      ):number;
    }
  ):boolean=>{
    const window=readMenuListPointer(record,0x10);
    const index=host.sendMessage(window,0x100d,0xffffffff,{
      flags:1,text
    });
    if(index===-1)return false;
    nativeBeginWindowUpdate(updateState,window,host);
    host.sendMessage(window,0x1008,index,0);
    host.sendMessage(window,0x102a,index,0);
    nativeEndWindowUpdate(updateState,host);
    return true;
  }
);

function readMenuListPointer(
  record:NativeMenuListRecord,offset:number
):unknown{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native menu-list record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

/** Original 0x41C430 indexed list message dispatch. */
export const nativeSendMenuListIndexedMessage=defineNativeFunction(
  {
    address:'0x0041C430',
    name:'FUN_0041c430',
    evidence:'docs/native-main/pseudocode/0041c430.c'
  },
  (
    record:NativeMenuListRecord,wParam:number,host:NativeMenuListHost
  ):void=>{
    host.sendMessage(menuListDword(record,0x10),0x101d,wParam>>>0,0);
  }
);

/** Original 0x41C460 menu-list selection predicate. */
export const nativeMenuListSelectionEnabled=defineNativeFunction(
  {
    address:'0x0041C460',
    name:'FUN_0041c460',
    evidence:'docs/native-main/pseudocode/0041c460.c'
  },
  (record:NativeMenuListRecord,index:number):boolean=>{
    if(index>=0&&menuListDword(record,index*4+0x50)>=1)return true;
    return menuListDword(record,0x26c)!==0;
  }
);

/** Original 0x41C4B0 menu-list cancel dialog termination. */
export const nativeCancelMenuListDialog=defineNativeFunction(
  {
    address:'0x0041C4B0',
    name:'FUN_0041c4b0',
    evidence:'docs/native-main/pseudocode/0041c4b0.c'
  },
  (record:NativeMenuListRecord,host:NativeMenuListHost):void=>{
    host.endDialog(menuListDword(record,4),0xffffffff);
  }
);

function windowHandle(record:NativeColumnListRecord):number{
  if(record.bytes.length<0x14){
    throw new RangeError('Native column-list controller is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(0x10,true);
}

const NATIVE_COLUMN_LIST_HEADERS=[
  {label:'\u540d\u79f0',align:0},
  {label:'Lv',align:1},
  {label:'Exp',align:1},
  {label:'\u5c5e\u6027',align:2},
  {label:'\u653b\u51fb',align:2},
  {label:'\u6548\u679c',align:1},
  {label:'\u4ef7\u683c',align:1},
  {label:'\u603b\u6570',align:1},
  {label:'\u88c5\u5907',align:2},
  {label:'\u5356\u4ef7',align:1},
  {label:'\u7279\u6b8a\u6548\u679c',align:2},
  {label:'\u5e93\u5b58',align:1},
  {label:'\u6301\u6709\u8005',align:2}
] as const;

/** Original 0x466548 native column-title and width-refresh pass. */
export const nativeRefreshColumnList=defineNativeFunction(
  {
    address:'0x00466548',name:'FUN_00466548',
    evidence:'docs/native-main/pseudocode/00466548.c'
  },
  (
    record:NativeColumnListRecord,types:readonly number[],
    host:NativeColumnListHost
  ):void=>{
    if(record.bytes.length<0x15){
      throw new RangeError('Native column-list controller is truncated');
    }
    const window=windowHandle(record);
    const count=record.bytes[0x14]!;
    for(let column=0;column<count;column++){
      const entry=NATIVE_COLUMN_LIST_HEADERS[types[column]??-1];
      if(!entry)throw new RangeError(`Unknown native column type ${types[column]}`);
      nativeFitTabWidths({window,count},host);
      host.setColumn(window,column,entry.label,entry.align);
    }
  }
);

/** Original 0x4676EF current selection activation and column refresh. */
export const nativeActivateColumnListSelection=defineNativeFunction(
  {
    address:'0x004676EF',name:'FUN_004676ef',
    evidence:'docs/native-main/pseudocode/004676ef.c'
  },
  (
    record:NativeColumnListRecord,selected:{bytes:Uint8Array},
    types:readonly number[],
    host:NativeColumnListHost
  ):void=>{
    const value=nativeReadFirstDwordActor(selected);
    host.send(windowHandle(record),0x1003,1,value);
    nativeRefreshColumnList(record,types,host);
  }
);

export interface NativeToolbarBitmapFromListHost
  extends NativeMenuListHost,NativeToolbarStateHost {}

/** Original 0x473080 list-count-to-toolbar-bitmap bridge. */
export const nativeSetToolbarBitmapFromList=defineNativeFunction(
  {
    address:'0x00473080',
    name:'FUN_00473080',
    evidence:'docs/native-main/pseudocode/00473080.c'
  },
  (
    record:NativeMenuListRecord,
    bitmap:number,
    host:NativeToolbarBitmapFromListHost
  ):void=>{
    const command=nativeQueryMenuListItemCount(record,host);
    nativeChangeToolbarBitmap(host,command,bitmap);
  }
);

export interface NativeAddItemToListHost
  extends NativeAddItemHost,NativeToolbarBitmapFromListHost {}

/**
 * Original 0x46BA91 item insertion into a list row. A successful add writes
 * the eight-byte native row and updates the toolbar bitmap through the cached
 * item count at +0x54.
 */
export const nativeAddItemToList=defineNativeFunction(
  {
    address:'0x0046BA91',
    name:'FUN_0046ba91',
    evidence:'docs/native-main/pseudocode/0046ba91.c'
  },
  (
    record:NativeMenuListRecord,item:NativeIndexedRecord,
    recordAddress:number,host:NativeAddItemToListHost
  ):number=>{
    const index=nativeAddItem(record,item,host)&0xff;
    if(index>=200)return index;
    const offset=index*8+0x58;
    if(offset+8>record.bytes.length){
      throw new RangeError('Native item-list row is truncated');
    }
    record.bytes[offset]=item.bytes[0]??0;
    record.bytes[offset+1]=index;
    record.bytes[offset+2]=item.bytes[2]??0;
    record.bytes[offset+3]=item.bytes[3]??0;
    writeMenuListDword(record,offset+4,1);
    if(menuListDword(record,0x54)===0xffffffff){
      writeMenuListDword(
        record,0x54,nativeQueryMenuListItemCount(record,host)
      );
    }
    nativeChangeToolbarBitmap(
      host,record.bytes[0x54]!,(recordAddress+offset)>>>0
    );
    writeMenuListDword(record,0x54,0xffffffff);
    return index;
  }
);

/**
 * Original 0x46B6B6 indexed toolbar bitmap selector. The byte index is
 * `(value + 0xA9) & 0xFF`, and the five-byte record starts at
 * `this + index * 8 + 0x50`.
 */
export const nativeSetIndexedToolbarBitmap=defineNativeFunction(
  {
    address:'0x0046B6B6',
    name:'FUN_0046b6b6',
    evidence:'docs/native-main/pseudocode/0046b6b6.c'
  },
  (
    record:NativeMenuListRecord,value:number,recordAddress:number,
    host:NativeToolbarBitmapFromListHost
  ):void=>{
    const index=(value+0xa9)&0xff;
    const offset=index*8+0x50;
    if(offset+8>record.bytes.length){
      throw new RangeError('Native indexed toolbar record is truncated');
    }
    record.bytes[offset]=value&0xff;
    record.bytes[offset+1]=index;
    record.bytes[offset+2]=0;
    record.bytes[offset+3]=0;
    new DataView(
      record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
    ).setUint32(offset+4,1,true);
    nativeSetToolbarBitmapFromList(
      record,(recordAddress+offset)>>>0,host
    );
  }
);

export interface NativeToolbarButtonBuilderHost
  extends NativeToolbarBitmapFromListHost {
  classToolbarRecord(classIndex:number):NativeIndexedRecord;
}

function writeButtonU8(
  output:Uint8Array,offset:number,value:number
):void{
  if(offset>=output.length)throw new RangeError('Native toolbar output is truncated');
  output[offset]=value&0xff;
}

function writeButtonU32(
  output:Uint8Array,offset:number,value:number
):void{
  if(offset+4>output.length)throw new RangeError('Native toolbar output is truncated');
  new DataView(output.buffer,output.byteOffset,output.byteLength)
    .setUint32(offset,value>>>0,true);
}

/** Original 0x466A73 consumable toolbar-button table builder. */
export const nativeBuildConsumableToolbarButtons=defineNativeFunction(
  {
    address:'0x00466A73',
    name:'FUN_00466a73',
    evidence:'docs/native-main/pseudocode/00466a73.c'
  },
  (
    controller:NativeMenuListRecord,
    output:Uint8Array,
    outputAddress:number,
    stock:ArrayLike<number>,
    host:NativeToolbarButtonBuilderHost
  ):number=>{
    let count=0;
    for(let index=0;index<0x11;index++){
      const offset=index*8;
      writeButtonU8(output,offset,index+0x57);
      writeButtonU8(output,offset+1,index);
      writeButtonU8(output,offset+2,0);
      writeButtonU8(output,offset+3,0);
      writeButtonU32(output,offset+4,1);
      if(nativeConsumableStockCount(stock,index+0x57)!==0){
        const command=nativeQueryMenuListItemCount(controller,host);
        nativeChangeToolbarBitmap(host,command,(outputAddress+offset)|0);
        count++;
      }
    }
    return count;
  }
);

/** Original 0x466C87 class toolbar-button table builder. */
export const nativeBuildClassToolbarButtons=defineNativeFunction(
  {
    address:'0x00466C87',
    name:'FUN_00466c87',
    evidence:'docs/native-main/pseudocode/00466c87.c'
  },
  (
    controller:NativeMenuListRecord,
    output:Uint8Array,
    outputAddress:number,
    config:NativeIndexedRecord,
    host:NativeToolbarButtonBuilderHost
  ):number=>{
    const record=host.classToolbarRecord(nativeConfigDerivedByte07(config)&0xff);
    let count=0;
    for(let index=0;index<0x10;index++){
      const value=nativeWindowIndexedByte18(record,index);
      const offset=index*8;
      writeButtonU8(output,offset,value);
      writeButtonU8(output,offset+1,index);
      writeButtonU8(output,offset+2,0);
      writeButtonU8(output,offset+3,0);
      writeButtonU32(output,offset+4,1);
      if(value!==0xff){
        const command=nativeQueryMenuListItemCount(controller,host);
        nativeChangeToolbarBitmap(host,command,(outputAddress+offset)|0);
        count++;
      }
    }
    return count;
  }
);

/** Original 0x466B2D typed item toolbar-button table builder. */
export const nativeBuildItemToolbarButtons=defineNativeFunction(
  {
    address:'0x00466B2D',
    name:'FUN_00466b2d',
    evidence:'docs/native-main/pseudocode/00466b2d.c'
  },
  (
    controller:NativeMenuListRecord,
    output:Uint8Array,
    outputAddress:number,
    classConfig:NativeIndexedRecord,
    filterType:number,
    initializeEntries:boolean,
    character:NativeIndexedRecord|undefined,
    tables:NativeEquipmentTables,
    host:NativeToolbarButtonBuilderHost
  ):number=>{
    const classRecord=host.classToolbarRecord(
      nativeConfigDerivedByte07(classConfig)&0xff
    );
    if(initializeEntries){
      for(let index=0;index<0x10;index++){
        const id=nativeWindowIndexedByte08(classRecord,index);
        const offset=index*8;
        writeButtonU8(output,offset,id);
        writeButtonU8(output,offset+1,index);
        writeButtonU8(output,offset+2,1);
        writeButtonU8(output,offset+3,0);
        let eligibility=1;
        if(character!==undefined){
          eligibility=nativeEquipmentSlotEligibility(
            character,id,tables.itemRecord(id),tables
          );
        }
        writeButtonU32(output,offset+4,eligibility);
      }
    }
    let count=0;
    for(let index=0;index<0x10;index++){
      const offset=index*8;
      const id=output[offset]!;
      if(id===0xff)continue;
      const itemType=nativeItemSlotClass(tables.itemRecord(id));
      if((filterType&0xff)!==0xff&&itemType!==(filterType&0xff))continue;
      const command=nativeQueryMenuListItemCount(controller,host);
      nativeChangeToolbarBitmap(host,command,(outputAddress+offset)|0);
      count++;
    }
    return count;
  }
);

export interface NativeCharacterToolbarHost
  extends NativeToolbarBitmapFromListHost {
  characterRecord(index:number):NativeIndexedRecord;
}

/** Original 0x466D5D character equipment toolbar-button table builder. */
export const nativeBuildCharacterToolbarButtons=defineNativeFunction(
  {
    address:'0x00466D5D',
    name:'FUN_00466d5d',
    evidence:'docs/native-main/pseudocode/00466d5d.c'
  },
  (
    controller:NativeMenuListRecord,
    output:Uint8Array,
    outputAddress:number,
    slot:number,
    selectedCharacter:NativeIndexedRecord|undefined,
    tables:NativeEquipmentTables|undefined,
    host:NativeCharacterToolbarHost
  ):number=>{
    let count=0;
    for(let characterIndex=0;characterIndex<0xae;characterIndex++){
      const character=host.characterRecord(characterIndex);
      if(!nativePartyAvailable({byte2a:character.bytes[0x2a]??0}))continue;
      const itemId=nativeTripleByte2e(character,slot);
      const offset=count*0xc;
      writeButtonU8(output,offset,itemId);
      writeButtonU8(output,offset+1,count);
      writeButtonU8(output,offset+2,nativeTripleByte2f(character,slot));
      writeButtonU8(output,offset+3,nativeTripleByte30(character,slot));
      let eligibility=1;
      if(selectedCharacter!==undefined){
        if(!tables)throw new TypeError('Native equipment tables are required');
        eligibility=nativeEquipmentSlotEligibility(
          selectedCharacter,itemId,tables.itemRecord(itemId),tables
        );
      }
      writeButtonU32(output,offset+4,eligibility);
      writeButtonU32(output,offset+8,characterIndex);
      if(itemId!==0xff){
        const command=nativeQueryMenuListItemCount(controller,host);
        nativeChangeToolbarBitmap(host,command,(outputAddress+offset)|0);
        count++;
      }
    }
    return count;
  }
);

export interface NativeItemPoolToolbarHost
  extends NativeToolbarBitmapFromListHost {
  commonRecord():NativeIndexedRecord;
}

function buildItemPoolToolbarButtons(
  controller:NativeMenuListRecord,
  output:Uint8Array,
  outputAddress:number,
  common:NativeIndexedRecord,
  filterType:number,
  initializeEntries:boolean,
  character:NativeIndexedRecord|undefined,
  tables:NativeEquipmentTables,
  host:NativeItemPoolToolbarHost,
  recordSize:8|12
):number{
  if(initializeEntries){
    for(let index=0;index<200;index++){
      const id=nativeTripleRecordByte13(common,index);
      const offset=index*recordSize;
      writeButtonU8(output,offset,id);
      writeButtonU8(output,offset+1,index);
      writeButtonU8(output,offset+2,nativeTripleRecordByte14(common,index));
      writeButtonU8(output,offset+3,nativeTripleRecordByte15(common,index));
      let eligibility=1;
      if(character!==undefined){
        eligibility=nativeEquipmentSlotEligibility(
          character,id,tables.itemRecord(id),tables
        );
      }
      writeButtonU32(output,offset+4,eligibility);
      if(recordSize===12)writeButtonU32(output,offset+8,0xffffffff);
    }
  }
  let count=0;
  for(let index=0;index<200;index++){
    const offset=index*recordSize;
    const id=output[offset]!;
    if(id===0xff)continue;
    const itemType=nativeItemSlotClass(tables.itemRecord(id));
    if((filterType&0xff)!==0xff&&itemType!==(filterType&0xff))continue;
    const command=nativeQueryMenuListItemCount(controller,host);
    nativeChangeToolbarBitmap(host,command,(outputAddress+offset)|0);
    count++;
  }
  return count;
}

/** Original 0x46677D eight-byte item-pool toolbar table. */
export const nativeBuildItemPoolToolbarButtons=defineNativeFunction(
  {
    address:'0x0046677D',
    name:'FUN_0046677d',
    evidence:'docs/native-main/pseudocode/0046677d.c'
  },
  (
    controller:NativeMenuListRecord,
    output:Uint8Array,
    outputAddress:number,
    filterType:number,
    initializeEntries:boolean,
    character:NativeIndexedRecord|undefined,
    tables:NativeEquipmentTables,
    host:NativeItemPoolToolbarHost
  ):number=>buildItemPoolToolbarButtons(
    controller,output,outputAddress,host.commonRecord(),
    filterType,initializeEntries,character,tables,host,8
  )
);

/** Original 0x4668E1 twelve-byte item-pool toolbar table. */
export const nativeBuildIndexedItemPoolToolbarButtons=defineNativeFunction(
  {
    address:'0x004668E1',
    name:'FUN_004668e1',
    evidence:'docs/native-main/pseudocode/004668e1.c'
  },
  (
    controller:NativeMenuListRecord,
    output:Uint8Array,
    outputAddress:number,
    filterType:number,
    initializeEntries:boolean,
    character:NativeIndexedRecord|undefined,
    tables:NativeEquipmentTables,
    host:NativeItemPoolToolbarHost
  ):number=>buildItemPoolToolbarButtons(
    controller,output,outputAddress,host.commonRecord(),
    filterType,initializeEntries,character,tables,host,12
  )
);
