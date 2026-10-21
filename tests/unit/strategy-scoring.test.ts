import {describe,expect,it,vi} from 'vitest';
import {
  nativeEquipmentAttribute2Value,nativeEquipmentAttribute4Value,
  nativeEquipmentAttributeSlotScore,nativeEquipmentClassAttribute,
  type NativeItemAttribute
} from '../../src/native/functions/attributes';
import {
  nativeEffectAmbushScore,nativeEffectPrimaryScore,nativeEffectSupportScore
} from '../../src/native/functions/strategyScoring';
import {
  nativeReverseEffectValue,nativeTargetChance,nativeTargetLevel,
  nativeTargetPower,nativeTargetProcThreshold
} from '../../src/native/functions/strategyScoring';
import {NativeGameRng} from '../../src/native/functions/rng';

function classRecords(){
  return Array.from({length:40},()=>({bytes:new Uint8Array(0x19)}));
}

describe('native strategy scoring leaves',()=>{
  it('maps every 0x40681A classification branch',()=>{
    const records=classRecords();
    const cases:[number,number][]=[
      [0,0],[9,0],[10,2],[13,2],[14,1],[17,1],[18,255],
      [24,0],[25,2],[26,1],[27,3],[28,4],[29,5],[30,6],
      [31,8],[32,7],[33,255]
    ];
    for(const [category,expected] of cases){
      records[1].bytes[0x11]=category;
      expect(nativeEquipmentClassAttribute(records,1),String(category)).toBe(expected);
    }
  });

  it('applies the native 0x4072BD equipment floor of 10',()=>{
    const items:NativeItemAttribute[]=[
      {id:0,categoryByte:31,baseValue:3,growthValue:0,equipmentEffectCategory:255,secondaryValue:0},
      {id:1,categoryByte:31,baseValue:20,growthValue:0,equipmentEffectCategory:255,secondaryValue:0}
    ];
    expect(nativeEquipmentAttributeSlotScore(
      [{slot:0,itemId:0,byte1:0}],items
    )).toBe(10);
    expect(nativeEquipmentAttributeSlotScore(
      [{slot:0,itemId:1,byte1:0}],items
    )).toBe(20);
  });

  it('preserves 0x420EFB level, target-HP and active-unit branches',()=>{
    const base={
      available:1,effectRelation:0,effectId:0,actorLevel:10,targetLevel:20,
      targetHp:100,targetScore:99,targetUnitId:7,activeUnitId:7,equipmentValue:20
    };
    expect(nativeEffectPrimaryScore(base)).toBe(100);
    expect(nativeEffectPrimaryScore({
      ...base,effectId:0x16,targetScore:0
    })).toBe(100);
    expect(nativeEffectPrimaryScore({
      ...base,targetHp:100,targetScore:100,targetUnitId:7
    })).toBe(448);
    expect(nativeEffectPrimaryScore({
      ...base,targetHp:100,targetScore:100,targetUnitId:8
    })).toBe(224);
    expect(nativeEffectPrimaryScore({
      ...base,actorLevel:20,targetLevel:10,targetHp:100,targetScore:100,targetUnitId:8
    })).toBe(20);
    expect(nativeEffectPrimaryScore({
      ...base,effectRelation:1,actorLevel:20,targetLevel:10
    })).toBe(10);
    expect(nativeEffectPrimaryScore({
      ...base,effectRelation:2
    })).toBe(40);
    expect(nativeEffectPrimaryScore({
      ...base,available:0
    })).toBe(0);
  });

  it('preserves 0x42128B class and relation branches',()=>{
    const records=classRecords();
    records[3].bytes[0x11]=10;
    const base={
      available:1,effectRelation:0,slot0ItemId:3,classRecords:records,
      actorLevel:20,targetLevel:10,equipmentValue:50
    };
    expect(nativeEffectAmbushScore(base)).toBe(10);
    expect(nativeEffectAmbushScore({...base,targetLevel:20})).toBe(15);
    expect(nativeEffectAmbushScore({...base,effectRelation:2,targetLevel:20})).toBe(15);
    expect(nativeEffectAmbushScore({...base,effectRelation:3})).toBe(0);
    expect(nativeEffectAmbushScore({...base,available:0})).toBe(0);
    records[3].bytes[0x11]=18;
    expect(nativeEffectAmbushScore({...base,effectRelation:0})).toBe(0);
  });

  it('preserves 0x4213A3 tertiary score branches',()=>{
    const base={
      available:1,effectRelation:0,actorLevel:10,targetLevel:20,
      targetScore:1,targetClassByte5Empty:true,targetEquipmentValue:50
    };
    expect(nativeEffectSupportScore(base)).toBe(15);
    expect(nativeEffectSupportScore({...base,actorLevel:20})).toBe(20);
    expect(nativeEffectSupportScore({...base,targetScore:0})).toBe(0);
    expect(nativeEffectSupportScore({...base,effectRelation:1,targetScore:1})).toBe(0);
    expect(nativeEffectSupportScore({...base,targetClassByte5Empty:false})).toBe(0);
    expect(nativeEffectSupportScore({...base,available:0})).toBe(0);
  });

  it('preserves 0x43C548 reverse value formulas and RNG order',()=>{
    const rng=new NativeGameRng(1);
    const draws=[50,4];
    let drawIndex=0;
    vi.spyOn(rng,'bounded').mockImplementation(()=>draws[drawIndex++]??0);
    const characterRecord={bytes:new Uint8Array(0x48)};
    characterRecord.bytes[0x17]=100;characterRecord.bytes[0x19]=100;
    for(let index=0;index<4;index++)characterRecord.bytes[0x1c+index]=200>>>(index*8);
    characterRecord.bytes[0x20]=20;
    const battleRecord={bytes:new Uint8Array(0x24)};
    battleRecord.bytes[0x1a]=3;battleRecord.bytes[7]=3;
    const base={
      effectId:0x26,targetSlot:1,noRandom:0,targetHp:50,targetMp:10,
      battleRecord,characterRecord,slots:[],items:[],effectRelation:0,
      rng
    };
    expect(nativeReverseEffectValue(base)).toBe(150);
    expect(nativeReverseEffectValue({...base,effectId:0x42})).toBe(150);
    expect(nativeReverseEffectValue({...base,effectId:0x27,targetHp:100,noRandom:1}))
      .toBe(50);
    expect(nativeReverseEffectValue({...base,effectId:0x27,targetHp:100}))
      .toBe(59);
    expect(nativeReverseEffectValue({...base,effectId:0x28,targetHp:100,noRandom:1}))
      .toBe(100);
    expect(nativeReverseEffectValue({...base,effectId:0x2c,targetHp:100,
      targetMp:18,effectRelation:5})).toBe(2);
  });

  it('preserves 0x43F5E3/0x43F67F target strength and proc thresholds',()=>{
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0x17]=100;character.bytes[0x19]=100;
    const items:NativeItemAttribute[]=[
      {id:0,categoryByte:10,baseValue:50,growthValue:0,equipmentEffectCategory:255,secondaryValue:0},
      {id:1,categoryByte:28,baseValue:50,growthValue:0,equipmentEffectCategory:255,secondaryValue:0}
    ];
    const slots=[{slot:0,itemId:0,byte1:0},{slot:1,itemId:1,byte1:0}];
    expect(nativeEquipmentAttribute2Value(character,slots,items)).toBe(150);
    expect(nativeEquipmentAttribute4Value(character,slots,items)).toBe(150);
    const battleRecord={bytes:new Uint8Array(0x24)};
    battleRecord.bytes[0x1a]=2;
    battleRecord.bytes[7]=4;
    expect(nativeTargetPower({battleRecord,characterRecord:character,slots,items}))
      .toBe(105);
    expect(nativeTargetProcThreshold({battleRecord,characterRecord:character,slots,items}))
      .toBe(180);
  });

  it('preserves 0x43B4B0 chance and 0x43E3F0 target level leaves',()=>{
    class FixedRng extends NativeGameRng {
      constructor(private readonly value:number){super(1);}
      override bounded(bound:number):number{
        expect(bound).toBe(100);
        return this.value;
      }
    }
    const accuracy={
      attack:100,defend:10,effectId:0,targetStatus:0,terrain:0,
      bonus:0,reduction:0
    };
    expect(nativeTargetChance({mode:2,accuracy,rng:new FixedRng(99)})).toBe(true);
    expect(nativeTargetChance({mode:2,accuracy,rng:new FixedRng(100)})).toBe(false);
    const battleRecord={bytes:new Uint8Array(0x24)};
    battleRecord.bytes[0]=3;
    const characters=[{bytes:new Uint8Array(0x48)}];
    characters.push({bytes:new Uint8Array(0x48)});
    characters.push({bytes:new Uint8Array(0x48)});
    characters.push({bytes:new Uint8Array(0x48)});
    characters[3].bytes[0x2c]=23;
    expect(nativeTargetLevel(battleRecord,characters)).toBe(23);
  });
});
