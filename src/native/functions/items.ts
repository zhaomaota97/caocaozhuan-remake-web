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

/** Original 0x40D955 consumable inventory decrement. */
export const nativeDecrementConsumableInventory=defineNativeFunction(
  {
    address:'0x0040D955',
    name:'FUN_0040d955',
    evidence:'docs/native-main/pseudocode/0040d955.c'
  },
  (inventory:NativeManualItemAction,itemId:number):boolean=>{
    const id=itemId&255;
    if(id<0x57)return false;
    const offset=id+0xa9;
    requireItemBytes(inventory,offset,1);
    if(inventory.bytes[offset]===0)return false;
    inventory.bytes[offset]=(inventory.bytes[offset]-1)&255;
    return true;
  }
);

/** Original 0x40D9C4 byte ID to inventory index. */
export function nativeConsumableIndex(itemId:number):number|undefined{
  const id=itemId&255;
  return id<87?undefined:id-87;
}

export const nativeConsumableCount=defineNativeFunction(
  {address:'0x0040D9C4',name:'FUN_0040D9C4',evidence:'native-consumable-inventory.json'},
  (stock:readonly number[],itemId:number):number=>{
    const index=nativeConsumableIndex(itemId);
    if(index===undefined)return 255;
    if(index>=stock.length)throw new RangeError(`Missing native stock index ${index}`);
    return stock[index]&255;
  }
);

export function decrementNativeConsumable(stock:readonly number[],itemId:number):number[]{
  const result=stock.slice(),index=nativeConsumableIndex(itemId);
  if(index!==undefined)result[index]=Math.max(0,nativeConsumableCount(stock,itemId)-1);
  return result;
}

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

