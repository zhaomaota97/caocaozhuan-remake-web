import {defineNativeFunction} from '../registry';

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
  host.call('4065a0',position);
  writeItemWord(action,0x19,position);
  return position;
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
        '45533d',action.bytes[2],action.bytes[0x18],4,action.bytes[0]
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
      '45533d',action.bytes[2],action.bytes[0x18],4,action.bytes[0]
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

/** State path of original 0x41DC43. */
export const nativeManualRestoreDispatch=defineNativeFunction(
  {address:'0x0041DC43',name:'FUN_0041DC43',status:'partial',evidence:'native-manual-item-dispatch-inventory.json'},
  (input:{category:63|64;itemId:number;value:number;targetSelected:boolean;presentationCompleted:boolean;freeUse:boolean;stock:readonly number[];target:{hp:number;maxHp:number;mp:number;maxMp:number}})=>{
    const resources=input.targetSelected?nativeItemRestoreWriteback(input.category,input.value,input.target):{hp:input.target.hp,mp:input.target.mp};
    const completed=input.targetSelected&&input.presentationCompleted;
    const stock=completed&&!input.freeUse?decrementNativeConsumable(input.stock,input.itemId):input.stock.slice();
    return {...resources,completed,stock};
  }
);

/** Original 0x41CF61 -> 0x418DA0 status byte writeback. */
export const nativeStatusItemWriteback=defineNativeFunction(
  {address:'0x0041CF61',name:'FUN_0041CF61',evidence:'native-status-item-controller.json'},
  (category:number,statusFlags:number,targetSelected:boolean):number=>{
    if(!targetSelected)return statusFlags;
    const mask=({65:8,66:16,67:2,68:4,69:30} as Record<number,number>)[category];
    if(mask===undefined)throw new RangeError(`Not a native status-item category: ${category}`);
    return statusFlags&~mask&255;
  }
);

/** Original 0x41D080 state portion. */
export const nativeStatFruitWriteback=defineNativeFunction(
  {address:'0x0041D080',name:'FUN_0041D080',evidence:'native-stat-fruit-controller.json'},
  (category:number,value:number,stats:readonly number[],ranks:readonly number[],states:readonly number[])=>{
    const index=({70:0,71:2,72:1,73:3,74:4} as Record<number,number>)[category];
    if(index===undefined)throw new RangeError('Not a native stat fruit');
    const nextStats=stats.slice(),nextRanks=ranks.slice(),nextStates=states.slice();
    const gain=Math.floor((value&255)/2);
    nextStats[index]=Math.min(255,stats[index]+gain);
    nextRanks[index]=Math.min(50,ranks[index]+gain);
    nextStates[index]=states[index]<3?3:6;
    return {stats:nextStats,ranks:nextRanks,states:nextStates};
  }
);

