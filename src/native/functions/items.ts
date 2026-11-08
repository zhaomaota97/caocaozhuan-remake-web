import {defineNativeFunction} from '../registry';
import {
  nativeCharacterByte11,nativeCopyRecordWord,nativeUnitSetFirstWord
} from './recordFields';
import {
  nativeConfigDerivedByte07,nativeItemDualFlag,nativeItemTypeLessTwo,
  nativeItemTypeNotThree,nativeReadFirstDwordActor,
  nativeTripleByte2e,nativeTripleByte2f,nativeTripleByte30,
  type NativeIndexedRecord
} from './miscNativeFunctions';
import {nativeQueryToolbarState} from './toolbarControl';
import {
  nativeDispatchMenuMainFlow,type NativeMenuMainFlowHost
} from './menuDialog';
import {nativeWriteEquipmentSlotTriplet} from './equipment';
import {
  nativeBattleCellToClient,nativeClientCellToBattleCell
} from './camera';
import {
  NATIVE_CLASS_PROMOTION_FORMAT,NATIVE_LEARNED_STRATEGY_FORMAT
} from './nativeMessages';

export interface NativeManualItemAction {bytes:Uint8Array;}

function requireItemBytes(action:NativeManualItemAction,offset:number,length:number){
  if(offset<0||offset+length>action.bytes.length){
    throw new RangeError(`Native item action +0x${offset.toString(16)} is truncated`);
  }
}

function writeItemU8(action:NativeManualItemAction,offset:number,value:number){
  requireItemBytes(action,offset,1);
  action.bytes[offset]=value&255;
}

function writeItemU32(action:NativeManualItemAction,offset:number,value:number){
  requireItemBytes(action,offset,4);
  for(let index=0;index<4;index++)action.bytes[offset+index]=value>>>(index*8);
}

function readItemU32(action:NativeManualItemAction,offset:number):number{
  requireItemBytes(action,offset,4);
  return (
    action.bytes[offset]
    |(action.bytes[offset+1]<<8)
    |(action.bytes[offset+2]<<16)
    |(action.bytes[offset+3]<<24)
  )>>>0;
}

function writeItemWord(action:NativeManualItemAction,offset:number,value:number){
  requireItemBytes(action,offset,2);
  action.bytes[offset]=value&255;
  action.bytes[offset+1]=(value>>>8)&255;
}

/** Original 0x41DBBC manual-item action initializer. */
export const nativeInitializeManualItemAction=defineNativeFunction(
  {
    address:'0x0041DBBC',
    name:'FUN_0041dbbc',
    evidence:'docs/native-main/pseudocode/0041dbbc.c'
  },
  (
    action:NativeManualItemAction,
    itemId:number,
    targetSlot:number,
    item:{categoryByte:number},
    unitIdAtSlot:(slot:number)=>number
  ):void=>{
    requireItemBytes(action,0,0x20);
    const id=itemId&255,slot=targetSlot&255;
    writeItemU8(action,0,id);
    writeItemU32(action,0x14,(0x004a1140+id*0x19)>>>0);
    writeItemU8(action,1,item.categoryByte);
    writeItemU8(action,2,slot);
    writeItemU32(action,4,(0x004b2c50+slot*0x24)>>>0);
    writeItemU32(action,0x0c,(0x004a1b68+(unitIdAtSlot(slot)&0xffff)*0x48)>>>0);
    writeItemU8(action,0x18,1);
    writeItemU32(action,0x1c,0);
  }
);

/** Original 0x40D955 common-record consumable inventory decrement. */
export const nativeDecrementConsumableInventory=defineNativeFunction(
  {
    address:'0x0040D955',
    name:'FUN_0040d955',
    evidence:'docs/native-main/pseudocode/0040d955.c'
  },
  (common:NativeCommonRecord,itemId:number):boolean=>{
    const index=nativeConsumableByteIndex(itemId);
    if(index===255)return false;
    const offset=0x26b+index;
    requireCommonBytes(common,offset,1);
    if(common.bytes[offset]===0)return false;
    common.bytes[offset]=(common.bytes[offset]-1)&255;
    return true;
  }
);

export interface NativeManualRestoreHost {
  call(address:string,...args:number[]):number;
  battleView?():{bytes:Uint8Array};
  beginResource():void;
  endResource():void;
  maximumHp(slot:number):number;
  maximumMp(slot:number):number;
  unitName?(slot:number):Uint8Array;
  className?(classId:number):Uint8Array;
  effectName?(effectId:number,classId:number):Uint8Array;
  presentFormattedMessage?(
    format:Uint8Array,mode:number,args:readonly Uint8Array[]
  ):void;
}

function bindRestoreTarget(
  action:NativeManualItemAction,
  targetSlot:number,
  host:NativeManualRestoreHost,
  bindCharacter:boolean
):void{
  const slot=targetSlot&255;
  writeItemU32(action,8,(0x004b2c50+slot*0x24)>>>0);
  if(!bindCharacter)return;
  const unitId=host.call('45f670',slot)&0xffff;
  writeItemU32(action,0x10,(0x004a1b68+unitId*0x48)>>>0);
}

function copyActorPosition(
  action:NativeManualItemAction,
  targetSlot:number,
  host:NativeManualRestoreHost
):number{
  const position=host.call('403360',targetSlot)&0xffff;
  nativeCopyRecordWord(
    action,0x19,{bytes:Uint8Array.of(position&255,(position>>>8)&255)},0
  );
  return position;
}

function selectManualItemTarget(
  action:NativeManualItemAction,
  host:NativeManualRestoreHost
):number{
  const selected=host.call(
    '45533d',0x004b4250,action.bytes[2],action.bytes[0x18],4,action.bytes[0]
  )&255;
  writeItemU8(action,3,selected);
  if(selected!==0xff)bindRestoreTarget(action,selected,host,true);
  return selected;
}

/** Original 0x41CCDF manual HP restoration controller. */
export const nativeManualHpController=defineNativeFunction(
  {
    address:'0x0041CCDF',
    name:'FUN_0041ccdf',
    evidence:'docs/native-main/pseudocode/0041ccdf.c'
  },
  (action:NativeManualItemAction,selfTarget:boolean,host:NativeManualRestoreHost):void=>{
    requireItemBytes(action,0,0x20);
    if(selfTarget){
      writeItemU8(action,3,action.bytes[2]);
      writeItemU32(action,8,readItemU32(action,4));
      writeItemU32(action,0x10,readItemU32(action,0x0c));
    }else{
      const selected=host.call(
        '45533d',0x004b4250,action.bytes[2],action.bytes[0x18],4,action.bytes[0]
      )&255;
      writeItemU8(action,3,selected);
      if(selected===0xff)return;
      bindRestoreTarget(action,selected,host,true);
    }
    const target=action.bytes[3];
    if(host.call('41c4e9',action.bytes[0],target,0)===0)return;
    const amount=host.call('43c42e',target,action.bytes[0])>>>0;
    host.call('41c762',action.bytes[0],0xffffffff);
    writeItemU32(action,0x1c,1);
    const position=copyActorPosition(action,target,host);
    host.call(
      '455123',0x004b4250,position&255,(position>>>8)&255,action.bytes[2]
    );
    host.call(
      '450984',target,action.bytes[2],(-amount)>>>0,0,0,0,0,1
    );
    const current=host.call('472c90',target)>>>0;
    host.call('43f6cd',target,0,(current+amount)>>>0);
  }
);

/** Original 0x41CE3D manual MP restoration controller. */
export const nativeManualMpController=defineNativeFunction(
  {
    address:'0x0041CE3D',
    name:'FUN_0041ce3d',
    evidence:'docs/native-main/pseudocode/0041ce3d.c'
  },
  (action:NativeManualItemAction,host:NativeManualRestoreHost):void=>{
    requireItemBytes(action,0,0x20);
    const selected=host.call(
      '45533d',0x004b4250,action.bytes[2],action.bytes[0x18],4,action.bytes[0]
    )&255;
    writeItemU8(action,3,selected);
    if(selected===0xff)return;
    bindRestoreTarget(action,selected,host,false);
    if(host.call('41c4e9',action.bytes[0],selected,0)===0)return;
    const amount=host.call('43c42e',selected,action.bytes[0])&255;
    host.call('41c762',action.bytes[0],0xffffffff);
    writeItemU32(action,0x1c,1);
    const position=copyActorPosition(action,selected,host);
    host.call(
      '455123',0x004b4250,position&255,(position>>>8)&255,action.bytes[2]
    );
    host.call('450984',selected,action.bytes[2],0,(-amount)>>>0,0,0,0,1);
    const current=host.call('472840',selected)>>>0;
    host.call('43f70e',selected,0,(current+amount)>>>0);
  }
);

/** Native inventory index folding used by the stock helpers. */
export function nativeConsumableIndex(itemId:number):number|undefined{
  const id=itemId&255;
  return id<87?undefined:id-87;
}

/** Original 0x40D9C4 byte index into the common record stock block. */
export const nativeConsumableByteIndex=defineNativeFunction(
  {address:'0x0040D9C4',name:'FUN_0040D9C4',evidence:'native-consumable-inventory.json'},
  (itemId:number):number=>{
    const id=itemId&255;
    return id<0x57?255:(id+0xa9)&255;
  }
);

/** Original 0x40DB3E common-record consumable count. */
export const nativeConsumableStockCount=defineNativeFunction(
  {address:'0x0040DB3E',name:'FUN_0040db3e',evidence:'native-consumable-inventory.json'},
  (stock:ArrayLike<number>,itemId:number):number=>{
    const index=nativeConsumableByteIndex(itemId);
    if(index===255)return 255;
    if(index>=stock.length)throw new RangeError(`Missing native stock index ${index}`);
    return stock[index]&255;
  }
);

/** Folded stock accessor used by category dispatch. */
export function nativeConsumableCount(stock:readonly number[],itemId:number):number{
  const index=nativeConsumableIndex(itemId);
  if(index===undefined)return 255;
  if(index>=stock.length)throw new RangeError(`Missing native stock index ${index}`);
  return stock[index]&255;
}

export function decrementNativeConsumable(stock:readonly number[],itemId:number):number[]{
  const result=stock.slice(),index=nativeConsumableIndex(itemId);
  if(index!==undefined)result[index]=Math.max(0,nativeConsumableCount(stock,itemId)-1);
  return result;
}

export interface NativeCommonRecord {
  bytes:Uint8Array;
}

export const NATIVE_COMMON_RECORD_BASE=0x004b0770;

function requireCommonBytes(record:NativeCommonRecord,offset:number,length:number){
  if(offset<0||offset+length>record.bytes.length){
    throw new RangeError(`Native common record +0x${offset.toString(16)} is truncated`);
  }
}

function writeCommonU8(record:NativeCommonRecord,offset:number,value:number){
  requireCommonBytes(record,offset,1);
  record.bytes[offset]=value&255;
}

function readCommonU8(record:NativeCommonRecord,offset:number):number{
  requireCommonBytes(record,offset,1);
  return record.bytes[offset];
}

function writeCommonU16(record:NativeCommonRecord,offset:number,value:number){
  requireCommonBytes(record,offset,2);
  record.bytes[offset]=value&255;
  record.bytes[offset+1]=(value>>>8)&255;
}

function readCommonU16(record:NativeCommonRecord,offset:number):number{
  requireCommonBytes(record,offset,2);
  return record.bytes[offset]|(record.bytes[offset+1]<<8);
}

function writeCommonU32(record:NativeCommonRecord,offset:number,value:number){
  requireCommonBytes(record,offset,4);
  for(let index=0;index<4;index++)record.bytes[offset+index]=value>>>(index*8);
}

function readCommonU32(record:NativeCommonRecord,offset:number):number{
  requireCommonBytes(record,offset,4);
  return (
    record.bytes[offset]
    |(record.bytes[offset+1]<<8)
    |(record.bytes[offset+2]<<16)
    |(record.bytes[offset+3]<<24)
  )>>>0;
}

/** Original 0x40D4A7 three-byte equipment entry writer. */
export const nativeWriteEquipmentTriplet=defineNativeFunction(
  {
    address:'0x0040D4A7',
    name:'FUN_0040d4a7',
    evidence:'docs/native-main/pseudocode/0040d4a7.c'
  },
  (
    record:NativeCommonRecord,index:number,
    first:number,second:number,third:number
  ):void=>{
    const offset=0x13+(index&255)*3;
    writeCommonU8(record,offset,first);
    writeCommonU8(record,offset+1,second);
    writeCommonU8(record,offset+2,third);
  }
);

/** Original 0x40D4F3 FF equipment entry reset. */
export const nativeResetEquipmentTriplet=defineNativeFunction(
  {
    address:'0x0040D4F3',
    name:'FUN_0040d4f3',
    evidence:'docs/native-main/pseudocode/0040d4f3.c'
  },
  (record:NativeCommonRecord,index:number):void=>
    nativeWriteEquipmentTriplet(record,index,0xff,0xff,0xff)
);

/** Original 0x40CB81 common-record initializer. */
export const nativeInitializeCommonRecord=defineNativeFunction(
  {
    address:'0x0040CB81',
    name:'FUN_0040cb81',
    evidence:'docs/native-main/pseudocode/0040cb81.c'
  },
  (record:NativeCommonRecord):void=>{
    requireCommonBytes(record,0,0x2a8);
    writeCommonU32(record,0x0c,0);
    writeCommonU8(record,8,1);
    writeCommonU8(record,0x10,1);
    writeCommonU16(record,0,0xf800);
    writeCommonU16(record,2,1);
    writeCommonU8(record,4,0xff);
    writeCommonU8(record,6,0);
    writeCommonU8(record,5,0);
    writeCommonU8(record,7,0);
    writeCommonU8(record,18,0);
    for(let index=0;index<200;index++)nativeResetEquipmentTriplet(record,index);
    for(let index=0;index<17;index++)writeCommonU8(record,0x26b+index,0);
    writeCommonU8(record,0x27c,1);
    record.bytes.fill(0xff,0x280,0x280+20);
    record.bytes.fill(0xff,0x294,0x294+20);
  }
);

/** Original 0x40CC65 common-record loader. Returns the first unconsumed byte. */
export const nativeReadCommonRecord=defineNativeFunction(
  {address:'0x0040CC65',name:'FUN_0040cc65',evidence:'docs/native-main/pseudocode/0040cc65.c'},
  (record:NativeCommonRecord,input:Uint8Array):number=>{
    if(input.length<654)throw new RangeError('Native common input is truncated');
    writeCommonU32(record,0x0c,input[0]|(input[1]<<8)|(input[2]<<16)|(input[3]<<24));
    writeCommonU8(record,5,input[4]);
    writeCommonU16(record,0,input[5]|(input[6]<<8));
    writeCommonU16(record,2,input[7]|(input[8]<<8));
    writeCommonU8(record,4,input[9]);
    writeCommonU8(record,0x11,input[10]);
    writeCommonU8(record,6,input[0x0b]);
    writeCommonU8(record,7,input[0x0c]);
    writeCommonU8(record,8,input[0x0d]);
    writeCommonU8(record,0x10,input[0x0e]);
    writeCommonU8(record,0x27c,input[0x0f]);
    let cursor=0x10;
    for(let index=0;index<5;index++,cursor+=2){
      writeCommonU32(record,0x280+index*4,input[cursor]|(input[cursor+1]<<8));
    }
    for(let index=0;index<5;index++,cursor+=2){
      writeCommonU32(record,0x294+index*4,input[cursor]|(input[cursor+1]<<8));
    }
    writeCommonU8(record,0x12,input[cursor++]);
    requireCommonBytes(record,0x13,600);
    record.bytes.set(input.subarray(cursor,cursor+600),0x13);
    cursor+=600;
    requireCommonBytes(record,0x26b,17);
    record.bytes.set(input.subarray(cursor,cursor+17),0x26b);
    return cursor+17;
  }
);

/** Original 0x40CF6A common-record serializer. Returns the first output beyond the record. */
export const nativeWriteCommonRecord=defineNativeFunction(
  {address:'0x0040CF6A',name:'FUN_0040cf6a',evidence:'docs/native-main/pseudocode/0040cf6a.c'},
  (record:NativeCommonRecord,output:Uint8Array):number=>{
    if(output.length<654)throw new RangeError('Native common output is truncated');
    const serialized=readCommonU32(record,0x0c);
    output[0]=serialized;
    output[1]=serialized>>>8;
    output[2]=serialized>>>16;
    output[3]=serialized>>>24;
    output[4]=readCommonU8(record,5);
    const word0=readCommonU16(record,0),word2=readCommonU16(record,2);
    output[5]=word0;
    output[6]=word0>>>8;
    output[7]=word2;
    output[8]=word2>>>8;
    output[9]=readCommonU8(record,4);
    output[10]=readCommonU8(record,0x11);
    output[0x0b]=readCommonU8(record,6);
    output[0x0c]=readCommonU8(record,7);
    output[0x0d]=readCommonU8(record,8);
    output[0x0e]=readCommonU8(record,0x10);
    output[0x0f]=readCommonU8(record,0x27c);
    let cursor=0x10;
    for(let index=0;index<5;index++,cursor+=2){
      const value=readCommonU32(record,0x280+index*4);
      output[cursor]=value;
      output[cursor+1]=value>>>8;
    }
    for(let index=0;index<5;index++,cursor+=2){
      const value=readCommonU32(record,0x294+index*4);
      output[cursor]=value;
      output[cursor+1]=value>>>8;
    }
    output[cursor++]=readCommonU8(record,0x12);
    requireCommonBytes(record,0x13,600);
    output.set(record.bytes.subarray(0x13,0x13+600),cursor);
    cursor+=600;
    requireCommonBytes(record,0x26b,17);
    output.set(record.bytes.subarray(0x26b,0x26b+17),cursor);
    return cursor+17;
  }
);

/** Original 0x40DAFB consumable stock byte writer. */
export const nativeSetConsumableStock=defineNativeFunction(
  {address:'0x0040DAFB',name:'FUN_0040dafb',evidence:'docs/native-main/pseudocode/0040dafb.c'},
  (common:NativeCommonRecord,itemId:number,value:number):void=>{
    const index=nativeConsumableByteIndex(itemId);
    if(index!==255)writeCommonU8(common,0x26b+index,value);
  }
);

export interface NativeItemStateHost {
  itemStateCode(record:NativeCommonRecord):number;
}

/** Original 0x40D931 item-state sentinel predicate. */
export const nativeItemStateAvailable=defineNativeFunction(
  {
    address:'0x0040D931',
    name:'FUN_0040d931',
    evidence:'docs/native-main/pseudocode/0040d931.c'
  },
  (record:NativeCommonRecord,host:NativeItemStateHost):boolean=>
    host.itemStateCode(record)!==0xc8
);

export interface NativeItemDetailRecord {
  bytes:Uint8Array;
}

export interface NativeItemPoolHost {
  createDetail():NativeItemDetailRecord;
  initializeDetail(detail:NativeItemDetailRecord):void;
  destroyDetail(detail:NativeItemDetailRecord):void;
  suspendPresentation():void;
  openItemDetail(
    detail:NativeItemDetailRecord,itemId:number,
    parameter2:number,parameter3:number
  ):void;
}

/**
 * Original 0x40D79C inventory-slot insertion. The first free three-byte slot
 * at +0x13 is returned and optionally filled; a full 200-slot table suspends
 * presentation and opens the item detail dialog with the supplied item.
 */
export const nativeSelectItemPoolSlot=defineNativeFunction(
  {
    address:'0x0040D79C',
    name:'FUN_0040d79c',
    evidence:'docs/native-main/pseudocode/0040d79c.c'
  },
  (
    record:NativeCommonRecord,itemId:number,
    parameter2:number,parameter3:number,
    host:NativeItemPoolHost
  ):number=>{
    requireCommonBytes(record,0x13,200*3);
    const detail=host.createDetail();
    host.initializeDetail(detail);
    for(let index=0;index<=200;index++){
      if(index>199){
        if((itemId&255)!==0xff){
          host.suspendPresentation();
          host.openItemDetail(
            detail,itemId&255,parameter2&255,parameter3&255
          );
        }
        host.destroyDetail(detail);
        return index;
      }
      const offset=0x13+index*3;
      if(record.bytes[offset]!==0xff)continue;
      if((itemId&255)!==0xff){
        record.bytes[offset]=itemId&255;
        record.bytes[offset+1]=parameter2&255;
        record.bytes[offset+2]=parameter3&255;
      }
      host.destroyDetail(detail);
      return index;
    }
    throw new Error('Unreachable native item-pool state');
  }
);

/** Original 0x40D910 packed item, parameter2 and parameter3 wrapper. */
export const nativeSelectPackedItemSlot=defineNativeFunction(
  {
    address:'0x0040D910',
    name:'FUN_0040d910',
    evidence:'docs/native-main/pseudocode/0040d910.c'
  },
  (
    record:NativeCommonRecord,packed:number,host:NativeItemPoolHost
  ):number=>nativeSelectItemPoolSlot(
    record,packed&255,(packed>>>8)&255,(packed>>>16)&255,host
  )
);

export const NATIVE_ITEM_FULL_MESSAGE=Uint8Array.from([
  0x91,0x71,0x8c,0xc9,0x82,0xaa,0x82,0xa2,0x82,0xc1,
  0x82,0xcf,0x82,0xa2,0x82,0xc5,0x82,0xb7,0x81,0x42
]);

export interface NativeAddItemHost
  extends NativeItemPoolHost,NativeMenuMainFlowHost {
  commonRecord():NativeCommonRecord;
  classRecord(index:number):NativeIndexedRecord;
}

/** Original 0x468448 item insertion with the full-inventory message path. */
export const nativeAddItem=defineNativeFunction(
  {
    address:'0x00468448',
    name:'FUN_00468448',
    evidence:'docs/native-main/pseudocode/00468448.c; Ekd5.exe:0x48E708'
  },
  (
    controller:NativeIndexedRecord,
    item:NativeIndexedRecord,
    host:NativeAddItemHost
  ):number=>{
    if(item.bytes.length<4)throw new RangeError('Native item descriptor is truncated');
    const common=host.commonRecord();
    if((nativeCountOccupiedItemSlots(common)&0xff)<200){
      return nativeSelectItemPoolSlot(
        common,item.bytes[0]!,item.bytes[2]!,item.bytes[3]!,host
      );
    }
    const classRecord=host.classRecord(
      nativeConfigDerivedByte07(common)&0xff
    );
    nativeDispatchMenuMainFlow(
      readItemU32(controller,0xc),
      nativeReadFirstDwordActor(classRecord),
      NATIVE_ITEM_FULL_MESSAGE,
      0,
      host
    );
    return 200;
  }
);

export interface NativeRemoveItemHost {
  ownerRecord(controller:NativeIndexedRecord):NativeCommonRecord;
  callbackObject(controller:NativeIndexedRecord):unknown;
  invokeSlot58(object:unknown,item:Uint8Array):number;
}

/** Original 0x468CDC conditional item-pool removal. */
export const nativeRemoveItem=defineNativeFunction(
  {
    address:'0x00468CDC',
    name:'FUN_00468cdc',
    evidence:'docs/native-main/pseudocode/00468cdc.c'
  },
  (
    controller:NativeIndexedRecord,
    index:number,
    host:NativeRemoveItemHost
  ):0|1=>{
    const owner=host.ownerRecord(controller);
    if(nativeTripleByte2e(owner,index)===0xff)return 1;
    const item=Uint8Array.of(
      nativeTripleByte2e(owner,index),
      nativeTripleByte2f(owner,index),
      nativeTripleByte30(owner,index)
    );
    const result=host.invokeSlot58(host.callbackObject(controller),item)&0xff;
    if(result>199)return 0;
    nativeWriteEquipmentSlotTriplet(owner,index,0xff,0,0);
    return 1;
  }
);

/** Original 0x40D623 first matching item-pool triple, or 200. */
export const nativeFindItemPoolTriple=defineNativeFunction(
  {
    address:'0x0040D623',
    name:'FUN_0040d623',
    evidence:'docs/native-main/pseudocode/0040d623.c'
  },
  (
    record:NativeCommonRecord,itemId:number,
    parameter2:number,parameter3:number
  ):number=>{
    requireCommonBytes(record,0x13,200*3);
    const first=itemId&255,second=parameter2&255,third=parameter3&255;
    for(let index=0;index<200;index++){
      const offset=0x13+index*3;
      if(record.bytes[offset]===first
        &&record.bytes[offset+1]===second
        &&record.bytes[offset+2]===third)return index;
    }
    return 200;
  }
);

/** Original 0x40D6BF packed item-pool triple lookup. */
export const nativeFindPackedItemPoolTriple=defineNativeFunction(
  {
    address:'0x0040D6BF',
    name:'FUN_0040d6bf',
    evidence:'docs/native-main/pseudocode/0040d6bf.c'
  },
  (record:NativeCommonRecord,packed:number):number=>
    nativeFindItemPoolTriple(
      record,packed&255,(packed>>>8)&255,(packed>>>16)&255
    )
);

/** Original 0x40D6E0 occupied item-pool entry count with char return. */
export const nativeCountOccupiedItemSlots=defineNativeFunction(
  {
    address:'0x0040D6E0',
    name:'FUN_0040d6e0',
    evidence:'docs/native-main/pseudocode/0040d6e0.c'
  },
  (record:NativeCommonRecord):number=>{
    requireCommonBytes(record,0x13,200*3);
    let count=0;
    for(let index=0;index<200;index++){
      if(record.bytes[0x13+index*3]!==0xff)count++;
    }
    return (count<<24)>>24;
  }
);

/** Original 0x40D73B item-id occurrence count with char return. */
export const nativeCountItemSlots=defineNativeFunction(
  {
    address:'0x0040D73B',
    name:'FUN_0040d73b',
    evidence:'docs/native-main/pseudocode/0040d73b.c'
  },
  (record:NativeCommonRecord,itemId:number):number=>{
    requireCommonBytes(record,0x13,200*3);
    let count=0;
    for(let index=0;index<200;index++){
      if(record.bytes[0x13+index*3]===(itemId&255))count++;
    }
    return (count<<24)>>24;
  }
);

export interface NativeConsumableActionCodeHost {
  itemRecord(itemId:number):{bytes:Uint8Array};
}

/**
 * Original 0x40D51B equipped-item action selection. The selected three-byte
 * slot is cleared before unit-use eligibility and character +0x11 mapping.
 */
export const nativeEquippedItemActionCode=defineNativeFunction(
  {
    address:'0x0040D51B',
    name:'FUN_0040d51b',
    evidence:'docs/native-main/pseudocode/0040d51b.c'
  },
  (
    record:NativeCommonRecord,slot:number,
    host:NativeConsumableActionCodeHost
  ):number=>{
    requireCommonBytes(record,0x13,200*3);
    const index=slot&255;
    const offset=0x13+index*3;
    const itemId=record.bytes[offset]!;
    const mode=record.bytes[offset+1]!;
    const item=host.itemRecord(itemId);
    nativeResetEquipmentTriplet(record,index);
    if(!nativeItemTypeLessTwo(item)
      ||nativeItemDualFlag(item)
      ||mode!==3)return 0xff;
    switch(nativeCharacterByte11(item)){
      case 0:return 0x67;
      case 2:
      case 8:return 0x62;
      case 4:
      case 6:return 0x66;
      case 10:
      case 12:return 0x63;
      case 14:return 0x64;
      case 16:return 0x65;
      default:return 0xff;
    }
  }
);

/** Original 0x40D9EE first nonzero inventory byte check. */
export const nativeHasAnyConsumableStock=defineNativeFunction(
  {
    address:'0x0040D9EE',
    name:'FUN_0040d9ee',
    evidence:'docs/native-main/pseudocode/0040d9ee.c'
  },
  (record:NativeCommonRecord):boolean=>{
    requireCommonBytes(record,0x26b,17);
    for(let index=0;index<17;index++){
      if(record.bytes[0x26b+index]!==0)return true;
    }
    return false;
  }
);

/** Original 0x40DAD3 consumable count below 99 predicate. */
export const nativeConsumableCanGainOne=defineNativeFunction(
  {
    address:'0x0040DAD3',
    name:'FUN_0040dad3',
    evidence:'docs/native-main/pseudocode/0040dad3.c'
  },
  (record:NativeCommonRecord,itemId:number):boolean=>{
    requireCommonBytes(record,0x26b,17);
    return nativeConsumableStockCount(record.bytes.subarray(0x26b),itemId)<99;
  }
);

/** Original 0x40DBA3 common word flag set. */
export const nativeSetCommonFlagBits=defineNativeFunction(
  {
    address:'0x0040DBA3',
    name:'FUN_0040dba3',
    evidence:'docs/native-main/pseudocode/0040dba3.c'
  },
  (
    record:NativeCommonRecord,mask:number
  ):void=>{
    requireCommonBytes(record,0,2);
    const current=record.bytes[0]|(record.bytes[1]<<8);
    nativeUnitSetFirstWord(record,current|(mask&0xffff));
  }
);

/** Original 0x40DBC6 common word flag clear. */
export const nativeClearCommonFlagBits=defineNativeFunction(
  {
    address:'0x0040DBC6',
    name:'FUN_0040dbc6',
    evidence:'docs/native-main/pseudocode/0040dbc6.c'
  },
  (
    record:NativeCommonRecord,mask:number
  ):void=>{
    requireCommonBytes(record,0,2);
    const current=record.bytes[0]|(record.bytes[1]<<8);
    nativeUnitSetFirstWord(record,current&(~mask&0xffff));
  }
);

/** Original 0x40DA45. */
export const grantNativeConsumable=defineNativeFunction(
  {address:'0x0040DA45',name:'FUN_0040DA45',evidence:'native-consumable-grant.json'},
  (stock:readonly number[],itemId:number,money:number,resaleValue:number)=>{
    const index=nativeConsumableIndex(itemId);
    if(index===undefined)throw new RangeError('Not a native consumable ID');
    const count=nativeConsumableCount(stock,itemId),result=stock.slice();
    if(count<99){result[index]=count+1;return {stock:result,money,returned:count+1};}
    return {stock:result,money:Math.min(999999,money+resaleValue),returned:0};
  }
);

/** Original 0x43C42E for valid resource states. */
export const nativeItemRestoreAmount=defineNativeFunction(
  {address:'0x0043C42E',name:'FUN_0043C42E',evidence:'native-item-restore-amount.json'},
  (category:number,value:number,current:number,maximum:number):number=>{
    if(category!==63&&category!==64)return value;
    if(current>maximum)throw new RangeError('Over-maximum native resource state is not validated');
    const missing=maximum-current;
    return value===255?missing:Math.min(value,missing);
  }
);

export function nativeItemRestoreWriteback(category:63|64,value:number,target:{hp:number;maxHp:number;mp:number;maxMp:number}):{hp:number;mp:number}{
  if(category===63){
    const gain=nativeItemRestoreAmount(category,value,target.hp,target.maxHp);
    return {hp:Math.min(target.maxHp,target.hp+gain),mp:target.mp};
  }
  const gain=nativeItemRestoreAmount(category,value,target.mp,target.maxMp)&255;
  return {hp:target.hp,mp:Math.min(target.maxMp,target.mp+gain)};
}

/** Original 0x40C7A9. */
export const nativeItemResale=defineNativeFunction(
  {address:'0x0040C7A9',name:'FUN_0040C7A9',evidence:'native-item-resale.json'},
  (item:{categoryByte:number;priceByte:number},level:number):number=>{
    if(item.priceByte===255)return 65535;
    const value=item.priceByte*75;
    return item.categoryByte<18?Math.floor(value*((level&255)+1)/2):value;
  }
);

export interface NativeSelectedItemQueryHost {
  send(message:number,wParam:number,state:Int32Array):number;
  resolveEntry(pointer:number):{bytes:Uint8Array};
  itemRecord(index:number):NativeIndexedRecord;
}

function querySelectedItemEntry(
  index:number,host:NativeSelectedItemQueryHost
):{bytes:Uint8Array}|undefined{
  if(index<0)return undefined;
  const pointer=nativeQueryToolbarState(host,index);
  return host.resolveEntry(pointer);
}

/**
 * Original 0x46B742 selected-item resale gate. The list-selected item id is
 * priced at level zero; the native 0xFFFF sentinel rejects the row.
 */
export const nativeSelectedItemCanResell=defineNativeFunction(
  {
    address:'0x0046B742',name:'FUN_0046b742',
    evidence:'docs/native-main/pseudocode/0046b742.c'
  },
  (index:number,host:NativeSelectedItemQueryHost):boolean=>{
    const entry=querySelectedItemEntry(index,host);
    if(!entry)return false;
    const itemId=entry.bytes[0]??0xff;
    const item=host.itemRecord(itemId);
    return nativeItemResale({
      categoryByte:item.bytes[0x11]??0,
      priceByte:item.bytes[0x12]??0xff
    },0)!==0xffff;
  }
);

/**
 * Original 0x46B41F selected-item resale gate using entry byte +2 as level.
 */
export const nativeSelectedItemCanResellAtStoredLevel=defineNativeFunction(
  {
    address:'0x0046B41F',name:'FUN_0046b41f',
    evidence:'docs/native-main/pseudocode/0046b41f.c'
  },
  (index:number,host:NativeSelectedItemQueryHost):boolean=>{
    const entry=querySelectedItemEntry(index,host);
    if(!entry)return false;
    const itemId=entry.bytes[0]??0xff;
    const item=host.itemRecord(itemId);
    return nativeItemResale({
      categoryByte:item.bytes[0x11]??0,
      priceByte:item.bytes[0x12]??0xff
    },entry.bytes[2]??0)!==0xffff;
  }
);

/**
 * Original 0x467146 selected-item row enablement. A nonzero entry dword +4
 * enables the row; otherwise type class 3 disables it.
 */
export const nativeSelectedItemRowEnabled=defineNativeFunction(
  {
    address:'0x00467146',name:'FUN_00467146',
    evidence:'docs/native-main/pseudocode/00467146.c'
  },
  (index:number,host:NativeSelectedItemQueryHost):boolean=>{
    const entry=querySelectedItemEntry(index,host);
    if(!entry)return false;
    const count=new DataView(
      entry.bytes.buffer,entry.bytes.byteOffset,entry.bytes.byteLength
    ).getUint32(4,true);
    if(count!==0)return true;
    const itemId=entry.bytes[0]??0xff;
    return !nativeItemTypeNotThree(host.itemRecord(itemId));
  }
);

export interface NativeSelectedItemAffordabilityHost
  extends NativeSelectedItemQueryHost {
  accountLimit():number;
}

function selectedItemCanBePurchased(
  index:number,host:NativeSelectedItemAffordabilityHost
):boolean{
  if(index<0)return false;
  const pointer=nativeQueryToolbarState(host,index);
  const entry=host.resolveEntry(pointer);
  if(!nativeSelectedItemRowEnabled(index,host))return false;
  const itemId=entry.bytes[0]??0xff;
  const item=host.itemRecord(itemId);
  const price=(item.bytes[0x12]??0)*100;
  return price<=(host.accountLimit()>>>0);
}

/** Original 0x468877 selected-item affordability predicate. */
export const nativeSelectedItemAffordable=defineNativeFunction(
  {
    address:'0x00468877',name:'FUN_00468877',
    evidence:'docs/native-main/pseudocode/00468877.c'
  },
  (index:number,host:NativeSelectedItemAffordabilityHost):boolean=>
    selectedItemCanBePurchased(index,host)
);

/** Original 0x468C09 duplicate affordability predicate entry. */
export const nativeSelectedItemAffordableAlt=defineNativeFunction(
  {
    address:'0x00468C09',name:'FUN_00468c09',
    evidence:'docs/native-main/pseudocode/00468c09.c'
  },
  (index:number,host:NativeSelectedItemAffordabilityHost):boolean=>
    selectedItemCanBePurchased(index,host)
);

/** Original 0x41C4E9. */
export const nativeManualItemEligible=defineNativeFunction(
  {address:'0x0041C4E9',name:'FUN_0041C4E9',evidence:'native-manual-item-eligibility.json'},
  (category:number,target:{statusFlags:number;classId:number;nativeLevel:number},checkMode:boolean):boolean=>{
    const mask=({65:8,66:16,67:2,68:4} as Record<number,number>)[category];
    if(checkMode&&mask!==undefined)return (target.statusFlags&mask)!==0;
    if(checkMode&&category===69)return target.statusFlags!==0;
    if(category===75)return target.nativeLevel<50;
    if(category===76)return target.classId<39&&target.classId%3!==2&&target.nativeLevel>=(target.classId%3+1)*15;
    return true;
  }
);

/** Original 0x47FAB5 byte addition saturated at a byte maximum. */
export const nativeSaturatingByteAdd=defineNativeFunction(
  {address:'0x0047FAB5',name:'FUN_0047fab5',evidence:'docs/native-main/pseudocode/0047fab5.c'},
  (value:number,add:number,maximum:number):number=>{
    const sum=(value&255)+(add&255);
    return Math.min(maximum&255,sum)&255;
  }
);

/** State-path oracle for categories 63/64. */
export function nativeManualRestoreStateResult(
  input:{
    category:63|64;itemId:number;value:number;targetSelected:boolean;
    presentationCompleted:boolean;freeUse:boolean;stock:readonly number[];
    target:{hp:number;maxHp:number;mp:number;maxMp:number};
  }
){
  const resources=input.targetSelected
    ?nativeItemRestoreWriteback(input.category,input.value,input.target)
    :{hp:input.target.hp,mp:input.target.mp};
  const completed=input.targetSelected&&input.presentationCompleted;
  const stock=completed&&!input.freeUse
    ?decrementNativeConsumable(input.stock,input.itemId)
    :input.stock.slice();
  return {...resources,completed,stock};
}

export function nativeStatusItemWriteback(
  category:number,
  statusFlags:number,
  targetSelected:boolean
):number{
  if(!targetSelected)return statusFlags;
  const mask=({65:8,66:16,67:2,68:4,69:30} as Record<number,number>)[category];
  if(mask===undefined)throw new RangeError(`Not a native status-item category: ${category}`);
  return statusFlags&~mask&255;
}

/** Original 0x41CF61 status-removal controller. */
export const nativeStatusRemovalController=defineNativeFunction(
  {address:'0x0041CF61',name:'FUN_0041CF61',evidence:'native-status-item-controller.json'},
  (action:NativeManualItemAction,host:NativeManualRestoreHost):void=>{
    requireItemBytes(action,0,0x20);
    const target=selectManualItemTarget(action,host);
    if(target===0xff)return;
    if(host.call('41c4e9',action.bytes[0],target,0)===0)return;
    host.call('41c762',action.bytes[0],0x2c);
    writeItemU32(action,0x1c,1);
    const mask=({65:8,66:16,67:2,68:4,69:30} as Record<number,number>)[action.bytes[1]];
    if(mask===undefined)return;
    host.call('418da0',target,mask);
  }
);

export function nativeStatFruitWriteback(
  category:number,
  value:number,
  stats:readonly number[],
  ranks:readonly number[],
  states:readonly number[]
){
  const index=({70:0,71:2,72:1,73:3,74:4} as Record<number,number>)[category];
  if(index===undefined)throw new RangeError('Not a native stat fruit');
  const nextStats=stats.slice(),nextRanks=ranks.slice(),nextStates=states.slice();
  const gain=Math.floor((value&255)/2);
  nextStats[index]=Math.min(255,stats[index]+gain);
  nextRanks[index]=Math.min(50,ranks[index]+gain);
  nextStates[index]=states[index]<3?3:6;
  return {stats:nextStats,ranks:nextRanks,states:nextStates};
}

/** Original 0x41D080 stat-fruit controller. */
export const nativeStatFruitController=defineNativeFunction(
  {address:'0x0041D080',name:'FUN_0041D080',evidence:'native-stat-fruit-controller.json'},
  (action:NativeManualItemAction,host:NativeManualRestoreHost):void=>{
    requireItemBytes(action,0,0x20);
    const growth=host.call('41dd70',readItemU32(action,0x14))&255;
    let statValue=0,rankValue=0,marker=0xff;
    const target=selectManualItemTarget(action,host);
    if(target===0xff)return;
    if(host.call('41c4e9',action.bytes[0],target,0)===0)return;
    switch(action.bytes[1]){
      case 0x46:
        statValue=host.call('41dd70',target)&255;
        rankValue=host.call('41de30',target,0)&255;
        host.call('41df90',target);
        marker=0x22;
        break;
      case 0x47:
        statValue=host.call('41ddf0',target)&255;
        rankValue=host.call('41deb0',target,0)&255;
        host.call('41dfd0',target);
        marker=0x22;
        break;
      case 0x48:
        statValue=host.call('41ddb0',target)&255;
        rankValue=host.call('41de70',target,0)&255;
        host.call('41dfb0',target);
        marker=0x23;
        break;
      case 0x49:
        statValue=host.call('41df90',target)&255;
        rankValue=host.call('41df30',target,0)&255;
        host.call('41dff0',target);
        marker=0x24;
        break;
      case 0x4a:
        statValue=host.call('41dfb0',target)&255;
        rankValue=host.call('41def0',target,0)&255;
        host.call('41e010',target);
        marker=0x25;
        break;
      default:
        return;
    }
    const statGain=nativeSaturatingByteAdd(statValue,Math.floor(growth/2),0xff);
    const rankGain=nativeSaturatingByteAdd(rankValue,Math.floor(growth/2),0x32);
    host.call('41c762',action.bytes[0],marker);
    writeItemU32(action,0x1c,1);
    switch(action.bytes[1]){
      case 0x46:
        host.call('41dd90',target,statGain);
        host.call('41de50',target,rankGain);
        host.call('43f98e',target,0,1);
        break;
      case 0x47:
        host.call('41de10',target,statGain);
        host.call('41ded0',target,rankGain);
        host.call('43f98e',target,2,1);
        break;
      case 0x48:
        host.call('41ddd0',target,statGain);
        host.call('41de90',target,rankGain);
        host.call('43f98e',target,1,1);
        break;
      case 0x49:
        host.call('45b850',target,statGain);
        host.call('41df50',target,rankGain);
        host.call('43f98e',target,3,1);
        break;
      case 0x4a:
        host.call('45b870',target,statGain);
        host.call('41df10',target,rankGain);
        host.call('43f98e',target,4,1);
        break;
    }
  }
);

/** Original 0x41D3D9 experience-item controller. */
export const nativeExperienceItemController=defineNativeFunction(
  {
    address:'0x0041D3D9',
    name:'FUN_0041d3d9',
    evidence:'native-experience-item-controller.json'
  },
  (action:NativeManualItemAction,host:NativeManualRestoreHost):void=>{
    requireItemBytes(action,0,0x20);
    const target=selectManualItemTarget(action,host);
    if(target===0xff)return;
    if(host.call('41c4e9',action.bytes[0],target,0)===0)return;
    host.call('41c762',action.bytes[0],0xffffffff);
    writeItemU32(action,0x1c,1);
    const storedExperience=host.call('406650',target)&255;
    const itemValue=host.call('41dd70',action.bytes[0])&255;
    host.call('408950',target,(storedExperience+itemValue)>>>0,1);
    const maximumHp=host.maximumHp(target)>>>0;
    host.call('43f6cd',target,action.bytes[0],maximumHp);
    const maximumMp=host.maximumMp(target)>>>0;
    host.call('43f70e',target,action.bytes[0],maximumMp);
  }
);

/**
 * Original 0x41D4DB promotion-item controller.
 *
 * Surface allocation, resource rendering and timed presentation are host
 * callbacks. Their relative positions remain in this sequence so changing the
 * host presentation cannot reorder native state mutations or notifications.
 */
export const nativePromotionItemController=defineNativeFunction(
  {
    address:'0x0041D4DB',
    name:'FUN_0041d4db',
    evidence:'docs/native-main/pseudocode/0041d4db.c; native-promotion-state-sequence.json'
  },
  (action:NativeManualItemAction,host:NativeManualRestoreHost):void=>{
    requireItemBytes(action,0,0x20);
    host.beginResource();
    const target=selectManualItemTarget(action,host);
    if(target===0xff||host.call('41c4e9',action.bytes[0],target,0)===0){
      host.endResource();
      return;
    }
    host.call('41c762',action.bytes[0],0xffffffff);
    writeItemU32(action,0x1c,1);

    const oldClass=host.call('406610',target)&255;
    const hpGrowth=(host.call('4095a0',target,5)&255)<<1;
    const mpGrowth=(host.call('4095a0',target,6)&255)<<1;
    host.call('406e17',target,5,(hpGrowth&255));
    host.call('406e17',target,6,(mpGrowth&255));
    host.call('43f6cd',target,0,host.maximumHp(target)>>>0);
    host.call('43f70e',target,0,host.maximumMp(target)>>>0);

    host.call('45778f',host.call('409500',target),0x0b,0,0);
    host.call('41fb35',0,0x0048bbd0);
    let buffer=host.call('47fa40',0x004ae4c8,0x6900,0,4);
    let oldArt=host.call('43fc48',target);
    host.call('41fc89',0,oldArt&255,buffer);
    const cleared=host.call('47fa40',0x004ae4c8,0,0,4);
    const savedArt=host.call('47fa40',0x004ae4c8,0x8d00,0,4);
    host.call('47fcfd',savedArt,cleared,0x900);
    host.call('40dff0',target,(oldClass+1)&255);
    buffer=host.call('47fa40',0x004ae4c8,0x6900,0,4);
    const newArt=host.call('43fc48',target);
    host.call('41fc89',0,newArt&255,buffer);
    const newArtBase=host.call('47fa40',0x004ae4c8,0x900,0,4);
    host.call('47fcfd',savedArt,newArtBase,0x900);
    host.call('4192c5',0);

    const packedCell=host.call('403360',target)&0xffff;
    const battleView=host.battleView?.();
    if(!battleView)throw new RangeError(
      'Native promotion battle view is missing'
    );
    const client=nativeBattleCellToClient(battleView,packedCell);
    const relative=nativeClientCellToBattleCell(battleView,packedCell);
    const clientX=client.x,clientY=client.y;
    const relativeX=relative.x,relativeY=relative.y;

    host.call('47467a',0x004b69b0,0x21,1);
    for(let phase=0;phase<0x10;phase++){
      host.call('41e5db');
      host.call('4036f9',relativeX,relativeY);
      buffer=host.call('47fa40',0x004ae4c8,0,0,4);
      host.call('4303c0',buffer,0x30,0x30,(phase>>1)+1);
      buffer=host.call('47fa40',0x004ae4c8,0,0,4);
      host.call(
        '45137c',clientX,clientY,
        0x30,0x30,target,buffer
      );
      host.call('41e5f6');
      host.call('403340',0x004b1b18,1);
      host.call('42c4e0');
    }
    host.call('47467a',0x004b69b0,0x0c,1);
    for(let phase=0;phase<0x10;phase++){
      const source=host.call('47fa40',0x004ae4c8,0,0,4);
      const destination=host.call('47fa40',0x004ae4c8,0x900,0,4);
      host.call('47fcfd',destination,source,0x900);
      host.call('41e5db');
      host.call('4036f9',relativeX,relativeY);
      buffer=host.call('47fa40',0x004ae4c8,0,0,4);
      host.call('4303c0',buffer,0x30,0x30,(0x10-phase)>>1);
      buffer=host.call('47fa40',0x004ae4c8,0,0,4);
      host.call(
        '45137c',clientX,clientY,
        0x30,0x30,target,buffer
      );
      host.call('41e5f6');
      host.call('403340',0x004b1b18,1);
      host.call('42c4e0');
    }
    const promotedClass=host.call('41df70',target)&255;
    host.call('407757',target);
    host.presentFormattedMessage?.(
      NATIVE_CLASS_PROMOTION_FORMAT,2,[
        host.unitName?.(target)??new Uint8Array(),
        host.className?.(promotedClass)??new Uint8Array()
      ]
    );

    const currentClass=promotedClass;
    for(let effect=0;effect<0x44;effect++){
      if(host.call('409580',effect,(currentClass-1)&255)!==0)continue;
      const requiredLevel=host.call('409580',effect,currentClass)&255;
      if(requiredLevel===0)continue;
      if(requiredLevel>host.call('4065d0',target))continue;
      host.call('45f710',0x004af4c0+effect*0x46);
      host.presentFormattedMessage?.(
        NATIVE_LEARNED_STRATEGY_FORMAT,2,[
          host.effectName?.(effect,currentClass)??new Uint8Array()
        ]
      );
    }
    host.call('43fe2c',target);
    host.call('43fcc9',target);
    host.endResource();
  }
);

export interface NativeManualItemDispatchHost extends NativeManualRestoreHost {
  categoryForItem(itemId:number):number;
  unitIdAtSlot(slot:number):number;
}

/** Original 0x41DC43 category dispatcher, stock gate and target/owner refresh. */
export const nativeManualItemDispatch=defineNativeFunction(
  {
    address:'0x0041DC43',
    name:'FUN_0041DC43',
    evidence:'native-manual-item-dispatch-inventory.json'
  },
  (
    action:NativeManualItemAction,
    itemId:number,
    targetSlot:number,
    targetMode:number,
    freeUse:number,
    host:NativeManualItemDispatchHost,
    common:NativeCommonRecord
  ):number=>{
    nativeInitializeManualItemAction(
      action,itemId,targetSlot,
      {categoryByte:host.categoryForItem(itemId)},
      host.unitIdAtSlot
    );
    switch(action.bytes[1]){
      case 63:
        nativeManualHpController(action,targetMode===0,host);
        break;
      case 64:
        nativeManualMpController(action,host);
        break;
      case 65:
      case 66:
      case 67:
      case 68:
      case 69:
        nativeStatusRemovalController(action,host);
        break;
      case 70:
      case 71:
      case 72:
      case 73:
      case 74:
        nativeStatFruitController(action,host);
        break;
      case 75:
        nativeExperienceItemController(action,host);
        break;
      case 76:
        nativePromotionItemController(action,host);
        break;
      default:
        return 0;
    }
    const success=readItemU32(action,0x1c);
    if(success!==0){
      if(freeUse===0)nativeDecrementConsumableInventory(common,itemId);
      const selected=action.bytes[3];
      host.call('479a01',host.call('45f670',selected));
      host.call('479a01',host.call('45f670',action.bytes[2]));
    }
    return success;
  }
);

