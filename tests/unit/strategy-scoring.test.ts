import {describe,expect,it} from 'vitest';
import {
  nativeEquipmentAttributeSlotScore,nativeEquipmentClassAttribute,
  type NativeItemAttribute
} from '../../src/native/functions/attributes';
import {
  nativeEffectAmbushScore,nativeEffectPrimaryScore,nativeEffectSupportScore
} from '../../src/native/functions/strategyScoring';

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
});
