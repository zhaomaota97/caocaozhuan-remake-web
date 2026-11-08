import {defineNativeFunction} from '../registry';
import {
  nativeItemDualFlag,nativeItemSlotClass,nativeTripleByte2e,
  type NativeIndexedRecord
} from './miscNativeFunctions';
import {nativeCharacterByte2a} from './recordFields';
import {nativeClassMovementType} from './movement';
import {
  nativeRefreshChildList,type NativeChildListRefreshHost
} from './windowMessages';
import {
  nativeQueryToolbarState,type NativeToolbarStateHost
} from './toolbarControl';

export interface ItemCategory {
  id:number;
  categoryByte:number;
  equipmentEffectCategory:number;
  baseValue:number;
  secondaryValue:number;
}

export interface EquipmentSlot {slot?:number;itemId:number;byte1?:number;byte2?:number;}

export interface NativeEquipmentTables {
  itemRecord(index:number):NativeIndexedRecord;
  characterRecord(index:number):NativeIndexedRecord;
  classGrowth(classId:number,category:number):number;
}

function readByte(record:NativeIndexedRecord,offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined)throw new RangeError(`Native record byte +0x${offset.toString(16)} is missing`);
  return value;
}

function readWord(record:NativeIndexedRecord,offset:number):number{
  return readByte(record,offset)|(readByte(record,offset+1)<<8);
}

function readDword(record:NativeIndexedRecord,offset:number):number{
  return (
    readByte(record,offset)
    |(readByte(record,offset+1)<<8)
    |(readByte(record,offset+2)<<16)
    |(readByte(record,offset+3)<<24)
  )>>>0;
}

/** Original 0x407D78 equipment triplet writer. */
export const nativeWriteEquipmentSlotTriplet=defineNativeFunction(
  {
    address:'0x00407D78',
    name:'FUN_00407d78',
    evidence:'docs/native-main/pseudocode/00407d78.c'
  },
  (
    character:NativeIndexedRecord,slot:number,
    itemId:number,level:number,third:number
  ):void=>{
    const offset=0x2e+(slot&255)*3;
    if(offset+2>=character.bytes.length){
      throw new RangeError('Native character equipment slots are truncated');
    }
    character.bytes[offset]=itemId&255;
    character.bytes[offset+1]=level&255;
    character.bytes[offset+2]=third&255;
  }
);

/** Original 0x407907 equipment eligibility/class-growth value. */
export const nativeEquipmentSlotEligibility=defineNativeFunction(
  {
    address:'0x00407907',
    name:'FUN_00407907',
    evidence:'docs/native-main/pseudocode/00407907.c'
  },
  (
    character:NativeIndexedRecord,itemIndex:number,
    item:NativeIndexedRecord,tables:NativeEquipmentTables
  ):number=>{
    if((itemIndex&255)===0xff)return 1;
    const itemSlot=nativeItemSlotClass(item);
    if(itemSlot===3)return 0;
    if(itemSlot===2){
      const required=readByte(item,0x17);
      if(required!==0xff){
        const actual=nativeClassMovementType(readByte(character,0x2b));
        if(required!==actual)return 0;
      }
      return 1;
    }
    return tables.classGrowth(readByte(character,0x2b),readByte(item,0x11))&255;
  }
);

/** Original 0x407AF2 equipment secondary-effect lookup. */
export const nativeEquipmentEffectValue=defineNativeFunction(
  {
    address:'0x00407AF2',
    name:'FUN_00407af2',
    evidence:'docs/native-main/pseudocode/00407af2.c'
  },
  (
    character:NativeIndexedRecord,effectCategory:number,
    tables:NativeEquipmentTables
  ):number=>{
    let result=0;
    const category=effectCategory&255;
    for(let slot=0;slot<2;slot++){
      const itemId=nativeTripleByte2e(character,slot);
      if(itemId===0xff)continue;
      const item=tables.itemRecord(itemId);
      if(nativeItemDualFlag(item)&&readByte(item,0x14)===category){
        result=readByte(item,0x16);
      }
    }
    const itemId=nativeTripleByte2e(character,2);
    if(itemId!==0xff){
      const item=tables.itemRecord(itemId);
      if(readByte(item,0x11)===category)result=readByte(item,0x15);
    }
    return result;
  }
);

/**
 * Original 0x468C7D equipment tier threshold predicate. For class IDs below
 * 0x27 whose remainder modulo three is 0 or 1, the native threshold is
 * `((class % 3) + 1) * 15`; equality and values at or above it match.
 */
export const nativeEquipmentTierThreshold=defineNativeFunction(
  {
    address:'0x00468C7D',name:'FUN_00468c7d',
    evidence:'docs/native-main/pseudocode/00468c7d.c'
  },
  (classId:number,value:number):boolean=>{
    const classByte=classId&255;
    const remainder=classByte%3;
    if(classByte>=0x27||remainder>=2)return false;
    const threshold=(remainder+1)*15;
    return threshold===(value&255)||threshold<(value&255);
  }
);

export interface NativeEquipmentEligibilityRefreshHost
  extends NativeChildListRefreshHost {
  ownerRecord(ownerId:number):NativeIndexedRecord;
  itemRecord(index:number):NativeIndexedRecord;
  classGrowth(classId:number,category:number):number;
}

function refreshEquipmentEligibilityRows(
  record:{bytes:Uint8Array},count:number,sourceOffset:number,
  targetOffset:number,host:NativeEquipmentEligibilityRefreshHost
):void{
  if(record.bytes.length<targetOffset+(count-1)*8+4){
    throw new RangeError('Native equipment eligibility table is truncated');
  }
  const ownerId=new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(0x50,true);
  const owner=host.ownerRecord(ownerId);
  const data=new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  );
  const tables={
    itemRecord:host.itemRecord,
    characterRecord:()=>owner,
    classGrowth:host.classGrowth
  };
  for(let index=0;index<count;index++){
    const itemId=record.bytes[sourceOffset+index*8];
    if(itemId===0xff||itemId===undefined)continue;
    const value=nativeEquipmentSlotEligibility(
      owner,itemId,host.itemRecord(itemId),tables
    );
    data.setUint32(targetOffset+index*8,value>>>0,true);
  }
  nativeRefreshChildList({control:data.getUint32(0x10,true)},host);
}

/** Original 0x46BB6F 200-row equipment eligibility refresh. */
export const nativeRefreshTwoHundredEquipmentRows=defineNativeFunction(
  {
    address:'0x0046BB6F',name:'FUN_0046bb6f',
    evidence:'docs/native-main/pseudocode/0046bb6f.c'
  },
  (
    record:{bytes:Uint8Array},host:NativeEquipmentEligibilityRefreshHost
  ):void=>refreshEquipmentEligibilityRows(record,200,0x58,0x5c,host)
);

/** Original 0x46871C 16-row equipment eligibility refresh. */
export const nativeRefreshSixteenEquipmentRows=defineNativeFunction(
  {
    address:'0x0046871C',name:'FUN_0046871c',
    evidence:'docs/native-main/pseudocode/0046871c.c'
  },
  (
    record:{bytes:Uint8Array},host:NativeEquipmentEligibilityRefreshHost
  ):void=>refreshEquipmentEligibilityRows(record,16,0x54,0x58,host)
);

/**
 * Original 0x467676 equipped-item counter. The item slot class selects the
 * character equipment triplet; only characters with byte +0x2A equal to zero
 * participate. The native return is the low signed byte of the count.
 */
export const nativeCountCharactersEquippingItem=defineNativeFunction(
  {
    address:'0x00467676',name:'FUN_00467676',
    evidence:'docs/native-main/pseudocode/00467676.c'
  },
  (
    itemIndex:number,item:NativeIndexedRecord,
    characters:readonly NativeIndexedRecord[]
  ):number=>{
    if(characters.length<0xae){
      throw new RangeError('Native character table is truncated');
    }
    const slot=nativeItemSlotClass(item);
    let count=0;
    for(let index=0;index<0xae;index++){
      const character=characters[index]!;
      if(nativeCharacterByte2a(character)!==0)continue;
      if(nativeTripleByte2e(character,slot)===(itemIndex>>>0))count++;
    }
    return ((count&255)<<24)>>24;
  }
);

/** Original 0x407DC4 clear one character equipment triplet. */
export const nativeClearEquipmentSlot=defineNativeFunction(
  {
    address:'0x00407DC4',
    name:'FUN_00407dc4',
    evidence:'docs/native-main/pseudocode/00407dc4.c'
  },
  (character:NativeIndexedRecord,slot:number):void=>
    nativeWriteEquipmentSlotTriplet(character,slot,0xff,0xff,0xff)
);

/**
 * Original 0x407FE7 automatic equipment selection. The two candidate arrays
 * and the class-growth compatibility table are preserved in native order.
 */
export const nativeAutoEquipCharacterSlot=defineNativeFunction(
  {
    address:'0x00407FE7',
    name:'FUN_00407fe7',
    evidence:'docs/native-main/pseudocode/00407fe7.c'
  },
  (
    character:NativeIndexedRecord,slot:number,lowerTier:number,
    tables:NativeEquipmentTables
  ):void=>{
    const nativeSlot=slot&255;
    if(nativeSlot!==0&&nativeSlot!==1)return;
    const level=readByte(character,0x2c);
    let rank=level/0x0c<3?Math.floor(level/0x0c):2;
    let tier=level<0x24?((level%0x0c>>2)+1):3;
    if(lowerTier!==0){
      // Live 0x407FE7 oracle (class 9, lower-tier flag 1): levels 4..11
      // clamp to tier one below the normal tier, while the rank cohort stays
      // unchanged. The Ghidra rendering of the fallback branch obscures this
      // clamp; direct calls return level 9 -> item 3/tier 2 at the same rank.
      tier=Math.max(1,tier-1);
    }

    const classId=readByte(character,0x2b);
    const first=nativeSlot===0?0:0x0e;
    const end=nativeSlot===0?0x0e:0x12;
    for(let index=first;index<end;index++){
      if(tables.classGrowth(classId,index)===0)continue;
      const itemId=nativeSlot===0
        ?rank+Math.floor(index/2)*3
        :0x26+rank+Math.floor((index-0x0e)/2)*3;
      nativeWriteEquipmentSlotTriplet(
        character,nativeSlot,itemId&255,tier,tier<3?0:0xff
      );
      return;
    }
  }
);

/**
 * Original 0x407DEC equipment write. The input item id is converted to the
 * native item-table index before validation and storage.
 */
export const nativeWriteCharacterEquipment=defineNativeFunction(
  {
    address:'0x00407DEC',
    name:'FUN_00407dec',
    evidence:'docs/native-main/pseudocode/00407dec.c'
  },
  (
    character:NativeIndexedRecord,slot:number,itemId:number,parameter:number,
    tables:NativeEquipmentTables,markItemDiscovered:(itemIndex:number)=>void
  ):void=>{
    const nativeSlot=slot&255;
    const offsets=[-2,0x24,0x33];
    const indexOffset=offsets[nativeSlot];
    if(indexOffset===undefined)return;
    const itemIndex=(itemId|0)+indexOffset;
    const item=tables.itemRecord(itemIndex);
    if(nativeItemSlotClass(item)!==nativeSlot)return;
    if(nativeEquipmentSlotEligibility(character,itemIndex,item,tables)===0)return;

    const requiredRank=nativeItemDualFlag(item)?9:3;
    let stored=parameter&255;
    if(stored===0){
      const level=readByte(character,0x2c);
      if(nativeItemDualFlag(item)){
        const candidate=(level>>2)+1;
        stored=candidate<10?candidate:9;
      }else{
        stored=level<0x24?((level%0x0c>>2)+1):3;
      }
    }else if(stored!==0xff&&requiredRank<stored){
      stored=requiredRank;
    }
    const belowRequired=stored<requiredRank;
    if(nativeSlot===2)stored=0xff;
    nativeWriteEquipmentSlotTriplet(
      character,nativeSlot,itemIndex&255,stored,belowRequired?0:0xff
    );

    const unitId=readWord(character,0)&0xfff;
    if(readByte(tables.characterRecord(unitId),0x2a)===0
      &&readByte(item,0x18)!==0){
      markItemDiscovered((itemIndex+3)&255);
    }
  }
);

/**
 * Original 0x4429F9 battle actor equipment command. The actor record gates
 * the operation; the selected character record receives the actual write.
 */
export const nativeWriteBattleActorEquipment=defineNativeFunction(
  {
    address:'0x004429F9',
    name:'FUN_004429f9',
    evidence:'docs/native-main/pseudocode/004429f9.c'
  },
  (
    actor:NativeIndexedRecord,slot:number,itemId:number,parameter:number,
    tables:NativeEquipmentTables,markItemDiscovered:(itemIndex:number)=>void,
    refreshUnit:(unitId:number)=>void
  ):0|1=>{
    if(itemId===0xff||itemId>0x67||slot>2)return 0;
    if(readByte(actor,0x0c)===0||readDword(actor,0)===0xffff)return 0;
    const unitId=readDword(actor,0)&0xffff;
    const character=tables.characterRecord(unitId);
    if(itemId===0)nativeAutoEquipCharacterSlot(character,slot,0,tables);
    else if(itemId===1)nativeClearEquipmentSlot(character,slot);
    else nativeWriteCharacterEquipment(
      character,slot,itemId,parameter,tables,markItemDiscovered
    );
    refreshUnit(unitId);
    return 1;
  }
);

/** Original 0x407A09. */
export const nativeHasEquipmentCategory=defineNativeFunction(
  {address:'0x00407A09',name:'FUN_00407A09',evidence:'native equipment category tests'},
  (slots:readonly EquipmentSlot[],items:readonly ItemCategory[],category:number):boolean=>{
    for(let slot=0;slot<Math.min(3,slots.length);slot++){
      const id=slots[slot].itemId;
      if(id===255)continue;
      const item=items.find(candidate=>candidate.id===id);
      if(!item)continue;
      if(slot===2){
        if(item.categoryByte===category)return true;
      }else if(item.categoryByte<0x12&&(item.categoryByte&1)!==0&&item.equipmentEffectCategory===category){
        return true;
      }
    }
    return false;
  }
);

export interface NativeEquipmentToolbarHost extends NativeToolbarStateHost {
  toolbarRecord(index:number):NativeIndexedRecord;
}

/** Original 0x466446 equipment toolbar availability scaling. */
export const nativeEquipmentToolbarAmount=defineNativeFunction(
  {
    address:'0x00466446',
    name:'FUN_00466446',
    evidence:'docs/native-main/pseudocode/00466446.c'
  },
  (
    controller:NativeIndexedRecord,
    command:number,
    tables:NativeEquipmentTables,
    host:NativeEquipmentToolbarHost
  ):number=>{
    const toolbarIndex=nativeQueryToolbarState(host,command);
    let amount=readByte(host.toolbarRecord(toolbarIndex),0x0e);
    const unitId=readDword(controller,0x50);
    const firstCharacter=tables.characterRecord(unitId);
    const slots:EquipmentSlot[]=[0,1,2].map(slot=>({
      itemId:nativeTripleByte2e(firstCharacter,slot)
    }));
    const itemIds=[...new Set(slots.map(slot=>slot.itemId).filter(id=>id!==0xff))];
    const categories=itemIds.map(id=>{
      const item=tables.itemRecord(id);
      return {
        id,
        categoryByte:readByte(item,0x11),
        equipmentEffectCategory:readByte(item,0x14),
        baseValue:readByte(item,0x15),
        secondaryValue:readByte(item,0x16)
      };
    });
    if(nativeHasEquipmentCategory(slots,categories,1)){
      const secondCharacter=tables.characterRecord(unitId);
      const divisor=nativeEquipmentEffectValue(secondCharacter,1,tables)&0xff;
      if(divisor===0)throw new RangeError('Native equipment toolbar divisor is zero');
      amount=Math.trunc((amount|0)/(divisor|0));
    }
    return amount&0xff;
  }
);

