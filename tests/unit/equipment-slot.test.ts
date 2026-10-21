import {describe,expect,it} from 'vitest';
import {NativeMemory} from '../../src/native/memory';
import {
  nativeAutoEquipCharacterSlot,nativeClearEquipmentSlot,
  nativeWriteBattleActorEquipment,nativeWriteCharacterEquipment,
  type NativeEquipmentTables
} from '../../src/native/functions/equipment';
import {
  loadNativeRuleTables,NATIVE_CLASS_GROWTH_BASE,
  NATIVE_CLASS_GROWTH_RECORD_SIZE,NATIVE_CLASS_GROWTH_TABLE,
  NATIVE_ITEM_RECORD_COUNT,NATIVE_ITEM_RECORD_SIZE,
  NATIVE_ITEM_TABLE,NATIVE_ITEM_TABLE_BASE
} from '../../src/native/state/tables';

function fixture(){
  const memory=new NativeMemory();
  loadNativeRuleTables(memory);
  const recordAt=(address:number,size:number)=>({
    bytes:memory.bytes.subarray(address-memory.base,address-memory.base+size)
  });
  const tables:NativeEquipmentTables={
    itemRecord:index=>recordAt(
      NATIVE_ITEM_TABLE_BASE+index*NATIVE_ITEM_RECORD_SIZE,NATIVE_ITEM_RECORD_SIZE
    ),
    characterRecord:index=>recordAt(0x004a1b68+index*0x48,0x48),
    classGrowth:(classId,category)=>memory.readU8(
      NATIVE_CLASS_GROWTH_BASE+classId*NATIVE_CLASS_GROWTH_RECORD_SIZE+9+category
    )
  };
  const character=recordAt(0x004a1b68,0x48);
  character.bytes[0x2a]=0;
  character.bytes[0x2b]=0;
  character.bytes[0x2c]=3;
  return {memory,tables,character};
}

describe('native equipment slot controller',()=>{
  it('loads the captured item and class-growth records into native memory',()=>{
    const {memory}=fixture();
    expect(NATIVE_ITEM_TABLE).toHaveLength(NATIVE_ITEM_RECORD_COUNT*NATIVE_ITEM_RECORD_SIZE);
    expect(NATIVE_CLASS_GROWTH_TABLE.length)
      .toBe(0x35*NATIVE_CLASS_GROWTH_RECORD_SIZE);
    expect(memory.readBytes(NATIVE_ITEM_TABLE_BASE,NATIVE_ITEM_TABLE.length))
      .toEqual(NATIVE_ITEM_TABLE);
  });

  it('maps R_00 item id 25 to native item index 23 and writes slot 0',()=>{
    const {tables,character}=fixture();
    const discovered:number[]=[];
    nativeWriteCharacterEquipment(
      character,0,25,0,tables,index=>discovered.push(index)
    );
    expect([...character.bytes.slice(0x2e,0x31)]).toEqual([23,1,0]);
    expect(discovered).toEqual([26]);
  });

  it('preserves clear, automatic and battle-actor branches',()=>{
    const {tables,character,memory}=fixture();
    nativeClearEquipmentSlot(character,1);
    expect([...character.bytes.slice(0x31,0x34)]).toEqual([255,255,255]);
    nativeAutoEquipCharacterSlot(character,0,0,tables);
    expect([...character.bytes.slice(0x2e,0x31)]).toEqual([0,1,0]);

    const actorAddress=0x004b2c50;
    memory.writeU16(actorAddress,0);
    memory.writeU8(actorAddress+0x0c,2);
    const actor={bytes:memory.bytes.subarray(
      actorAddress-memory.base,actorAddress-memory.base+0x24
    )};
    const discovered:number[]=[];
    const refreshed:number[]=[];
    expect(nativeWriteBattleActorEquipment(
      actor,0,25,0,tables,index=>discovered.push(index),unitId=>refreshed.push(unitId)
    )).toBe(1);
    expect([...character.bytes.slice(0x2e,0x31)]).toEqual([23,1,0]);
    expect(discovered).toEqual([26]);
    expect(refreshed).toEqual([0]);
  });

  it('returns the native zero result when the battle actor is inactive',()=>{
    const {tables,character,memory}=fixture();
    const before=[...character.bytes.slice(0x2e,0x31)];
    const actorAddress=0x004b2c50;
    memory.writeU16(actorAddress,0);
    memory.writeU8(actorAddress+0x0c,0);
    const actor={bytes:memory.bytes.subarray(
      actorAddress-memory.base,actorAddress-memory.base+0x24
    )};
    let refreshed=0;
    expect(nativeWriteBattleActorEquipment(
      actor,0,25,0,tables,()=>{},()=>{refreshed++;}
    )).toBe(0);
    expect([...character.bytes.slice(0x2e,0x31)]).toEqual(before);
    expect(refreshed).toBe(0);
  });
});
