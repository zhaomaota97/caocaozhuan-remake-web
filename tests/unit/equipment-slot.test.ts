import {describe,expect,it} from 'vitest';
import {NativeMemory} from '../../src/native/memory';
import {
  nativeAutoEquipCharacterSlot,nativeClearEquipmentSlot,
  nativeCountCharactersEquippingItem,
  nativeEquipmentEffectValue,nativeEquipmentTierThreshold,
  nativeEquipmentToolbarAmount,
  nativeRefreshSixteenEquipmentRows,nativeRefreshTwoHundredEquipmentRows,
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
  it('preserves the 0x468C7D class-tier threshold rule',()=>{
    expect(nativeEquipmentTierThreshold(0,15)).toBe(true);
    expect(nativeEquipmentTierThreshold(1,30)).toBe(true);
    expect(nativeEquipmentTierThreshold(1,99)).toBe(true);
    expect(nativeEquipmentTierThreshold(2,15)).toBe(false);
    expect(nativeEquipmentTierThreshold(3,30)).toBe(true);
    expect(nativeEquipmentTierThreshold(0x27,255)).toBe(false);
  });

  it('refreshes 0x46871C/46BB6F eligibility rows before LVM_UPDATE',()=>{
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0x2b]=0;
    const item={bytes:new Uint8Array(0x19)};
    item.bytes[0x11]=0;
    for(const [refresh,size,count,source,target] of [
      [nativeRefreshSixteenEquipmentRows,0xe0,16,0x54,0x58],
      [nativeRefreshTwoHundredEquipmentRows,0x6a8,200,0x58,0x5c]
    ] as const){
      const state={bytes:new Uint8Array(size)};
      const data=new DataView(state.bytes.buffer);
      data.setUint32(0x10,0x44,true);
      data.setUint32(0x50,3,true);
      for(let index=0;index<count;index++)state.bytes[source+index*8]=0xff;
      state.bytes[source]=1;
      state.bytes[source+8]=0xff;
      const calls:string[]=[];
      refresh(state,{
        ownerRecord:id=>{
          calls.push(`owner:${id}`);return character;
        },
        itemRecord:id=>{
          calls.push(`item:${id}`);return item;
        },
        classGrowth:(classId,category)=>{
          calls.push(`growth:${classId}:${category}`);return 11;
        },
        sendMessage:(control,message,wParam,lParam)=>
          calls.push(`send:${String(control)}:${message}:${wParam}:${lParam}`)
      });
      expect(data.getUint32(target,true)).toBe(11);
      expect(data.getUint32(target+8,true)).toBe(0);
      expect(calls).toEqual([
        'owner:3','item:1','growth:0:0','send:68:4138:0:0'
      ]);
    }
  });

  it('counts active characters equipping 0x467676 item slots',()=>{
    const characters=Array.from({length:0xae},()=>({
      bytes:new Uint8Array(0x48)
    }));
    const item={bytes:new Uint8Array(0x19)};
    item.bytes[0x11]=0;
    characters[0]!.bytes[0x2a]=0;
    characters[0]!.bytes[0x2e]=5;
    characters[1]!.bytes[0x2a]=1;
    characters[1]!.bytes[0x2e]=5;
    characters[2]!.bytes[0x2a]=0;
    characters[2]!.bytes[0x2e]=6;
    expect(nativeCountCharactersEquippingItem(5,item,characters)).toBe(1);
    expect(nativeCountCharactersEquippingItem(6,item,characters)).toBe(1);
  });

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

  it('matches the live 0x407FE7 lower-tier oracle at campaign level nine',()=>{
    const {tables,character}=fixture();
    character.bytes[0x2b]=9;
    character.bytes[0x2c]=9;
    nativeAutoEquipCharacterSlot(character,0,1,tables);
    nativeAutoEquipCharacterSlot(character,1,1,tables);
    expect([...character.bytes.slice(0x2e,0x34)]).toEqual([
      3,2,0,38,2,0
    ]);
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

  it('reads secondary equipment effects in native slot order',()=>{
    const {tables,character}=fixture();
    character.bytes[0x2e]=0;
    character.bytes[0x31]=4;
    character.bytes[0x34]=8;
    const records=Array.from({length:10},()=>({bytes:new Uint8Array(0x19)}));
    records[0].bytes[0x11]=1;
    records[0].bytes[0x14]=0x2b;
    records[0].bytes[0x16]=12;
    records[4].bytes[0x11]=3;
    records[4].bytes[0x14]=0x2b;
    records[4].bytes[0x16]=7;
    records[8].bytes[0x11]=0x2b;
    records[8].bytes[0x15]=5;
    const synthetic={...tables,itemRecord:(index:number)=>records[index]};
    expect(nativeEquipmentEffectValue(character,0x2b,synthetic)).toBe(5);
    character.bytes[0x34]=0xff;
    expect(nativeEquipmentEffectValue(character,0x2b,synthetic)).toBe(7);
    character.bytes[0x31]=0xff;
    expect(nativeEquipmentEffectValue(character,0x2b,synthetic)).toBe(12);
  });

  it('scales 0x466446 toolbar availability by equipment effect',()=>{
    const controller={bytes:new Uint8Array(0x54)};
    new DataView(controller.bytes.buffer).setUint32(0x50,3,true);
    const character={bytes:new Uint8Array(0x40)};
    const item={bytes:new Uint8Array(0x19)};
    item.bytes[0x11]=3;
    item.bytes[0x14]=1;
    item.bytes[0x16]=5;
    const tables:NativeEquipmentTables={
      characterRecord:()=>character,
      itemRecord:()=>item,
      classGrowth:()=>0
    };
    const toolbar={bytes:new Uint8Array(0x46)};
    toolbar.bytes[0x0e]=100;
    const calls:string[]=[];
    expect(nativeEquipmentToolbarAmount(controller,9,tables,{
      send:(message,wParam,state)=>{
        calls.push(`query:${message}:${wParam}:${state[1]}`);
        state[3]=4;
        return 4;
      },
      toolbarRecord:index=>{
        calls.push(`record:${index}`);
        return toolbar;
      }
    })).toBe(20);
    expect(calls).toEqual(['query:4101:0:9','record:4']);
  });
});
