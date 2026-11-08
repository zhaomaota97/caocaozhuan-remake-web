import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  nativeActorStatModifier,nativeBattleAttributes,nativeBattleStat,
  nativeCompareCharacterLevel,nativeCompareEquipmentAttribute0,
  nativeCompareEquipmentAttribute1,nativeCompareEquipmentAttribute2,
  nativeEquipmentAttribute,nativeEquipmentAttributeTotal,
  nativeEquipmentDisplayValue,nativeEquipmentSecondaryAttribute
} from '../../src/native/functions/attributes';
import {
  nativeGrowthRank,nativeIncrementGrowthStat,nativeIncrementUnitLevels,
  nativeUnitGrowth,nativeEquipmentExperience,updateNativeEquipmentSlots
} from '../../src/native/functions/growth';
import {
  nativeUnitExperienceAward,nativeWeaponExperienceAward,
  nativeArmorExperienceAward,aggregateNativeExperience,nativeAttackerRewards,
  nativeArmorExperienceAwardControl,nativeWeaponExperienceAwardControl
} from '../../src/native/functions/rewards';

describe('native attributes',()=>{
  it('selects 0x40678E and 0x461E1B primary/secondary display values',()=>{
    const classRecords=[
      {bytes:new Uint8Array(0x19)},
      {bytes:new Uint8Array(0x19)}
    ];
    classRecords[0]!.bytes[0x11]=11;
    classRecords[0]!.bytes[0x14]=0x1d;
    classRecords[1]!.bytes[0x11]=0x20;
    classRecords[1]!.bytes[0x14]=0x1d;
    expect(nativeEquipmentSecondaryAttribute(classRecords,0)).toBe(5);
    const primary={
      id:0,categoryByte:11,baseValue:10,growthValue:2,
      equipmentEffectCategory:0x1d,secondaryValue:7
    };
    expect(nativeEquipmentDisplayValue(primary,3,2,classRecords)).toBe(14);
    expect(nativeEquipmentDisplayValue(primary,3,5,classRecords)).toBe(7);
    expect(nativeEquipmentDisplayValue({
      id:1,categoryByte:0x20,baseValue:11,growthValue:9,
      equipmentEffectCategory:0,secondaryValue:0
    },8,7,classRecords)).toBe(11);
  });

  it('matches 5120 actor-state modifiers and outer caps',()=>{
    const evidence=JSON.parse(readFileSync('docs/reverse-engineering/native-actor-stat-modifier.json','utf8'));
    expect(evidence.rows.filter((row:any)=>nativeActorStatModifier(row.base,row.status)!==row.result)).toEqual([]);
    expect(nativeBattleStat(399,4)).toBe(400);
    expect(nativeBattleStat(333,4)).toBe(399);
  });

  it('matches 1040 equipment growth outputs and 23400 slot comparisons',()=>{
    const equipment=JSON.parse(readFileSync('docs/reverse-engineering/native-equipment-attribute.json','utf8'));
    expect(equipment.rows.filter((row:any)=>nativeEquipmentAttribute(equipment.definitions[row.id],row.level)!==row.result)).toEqual([]);
    const accumulator=JSON.parse(readFileSync('docs/reverse-engineering/native-equipment-accumulator.json','utf8'));
    const completeItems=JSON.parse(readFileSync('data/rules/native-equipment-attributes.json','utf8'));
    for(const row of accumulator.rows){
      const slots=row.ids.map((itemId:number,slot:number)=>({slot,itemId,byte1:row.level}));
      expect(Array.from({length:9},(_,attribute)=>nativeEquipmentAttributeTotal(slots,completeItems,attribute))).toEqual(row.values);
    }
  });

  it('reconstructs every scenario unit combat attribute block',()=>{
    const equipment=JSON.parse(readFileSync('data/rules/native-equipment-attributes.json','utf8'));
    for(let id=0;id<58;id++){
      const source=JSON.parse(readFileSync(`data/scenarios/native-units/S_${String(id).padStart(2,'0')}.json`,'utf8'));
      for(const unit of source.units){
        const unitBytes=Buffer.from(unit.unitHex,'hex'),actorBytes=Buffer.from(unit.actorHex,'hex');
        const slots=unit.equipment.map((row:number[],slot:number)=>({slot,itemId:row[0],byte1:row[1]}));
        expect(nativeBattleAttributes([...unitBytes.subarray(0x15,0x1a)],[...actorBytes.subarray(0x18,0x1d)],slots,equipment),JSON.stringify({id,slot:unit.slot}))
          .toEqual(unit.combat);
      }
    }
  });

  it('preserves 0x45DD81/0x45DDD0/0x45DE14/0x45DE58 comparators',()=>{
    const characters=[
      {bytes:new Uint8Array(0x48)},
      {bytes:new Uint8Array(0x48)}
    ];
    characters[0].bytes[0x15]=10;
    characters[1].bytes[0x15]=30;
    characters[0].bytes[0x16]=11;
    characters[1].bytes[0x16]=31;
    characters[0].bytes[0x17]=12;
    characters[1].bytes[0x17]=32;
    characters[0].bytes[0x2c]=7;
    characters[1].bytes[0x2c]=9;
    for(const character of characters){
      character.bytes[0x2e]=0xff;
      character.bytes[0x31]=0xff;
      character.bytes[0x34]=0xff;
    }
    expect(nativeCompareEquipmentAttribute0(0,1,characters,[])).toBe(20);
    expect(nativeCompareEquipmentAttribute1(0,1,characters,[])).toBe(20);
    expect(nativeCompareEquipmentAttribute2(0,1,characters,[])).toBe(20);
    expect(nativeCompareCharacterLevel(0,1,characters)).toBe(2);
    expect(nativeCompareCharacterLevel(1,0,characters)).toBe(-2);
  });
});

describe('native growth and rewards',()=>{
  it('ports native rank, stat and level-increment functions independently',()=>{
    expect([24,25,34,35,44,45].map(nativeGrowthRank)).toEqual([1,2,2,3,3,4]);
    const record={level:1,experience:17,stats:[254,10,10,10,10,499,249],
      rankBases:[45,45,45,45,45],classGrowth:[3,3,3,3,3,5,1]};
    for(let attribute=0;attribute<7;attribute++)nativeIncrementGrowthStat(record,attribute,3);
    expect(record.stats).toEqual([255,13,13,13,13,500,250]);
    nativeIncrementUnitLevels(record,49);
    expect(record).toMatchObject({level:50,experience:255});
    expect(record.stats).toEqual([255,160,160,160,160,500,250]);
  });

  it('matches all 22896 growth boundaries',()=>{
    const evidence=JSON.parse(readFileSync('docs/reverse-engineering/native-unit-level-growth.json','utf8'));
    for(const row of evidence.rows){
      const initial=row.nearCap?[254,254,254,254,254,499,249]:[10,10,10,10,10,10,10];
      const result=nativeUnitGrowth({unitId:row.id,level:row.level,experience:17,stats:initial,rankBases:Array(5).fill(row.rank),classGrowth:evidence.classes[row.classId].growth},row.total);
      expect({level:result.level,xp:result.experience,stats:result.stats}).toEqual({level:row.finalLevel,xp:row.xp,stats:row.stats});
    }
  });

  it('matches all 22896 native level-increment records',()=>{
    const evidence=JSON.parse(readFileSync('docs/reverse-engineering/native-unit-level-growth.json','utf8'));
    for(const row of evidence.rows){
      if(row.id>=26||row.level>=50)continue;
      const initial=row.nearCap?[254,254,254,254,254,499,249]:[10,10,10,10,10,10,10];
      const record={
        level:row.level,experience:17,stats:initial,
        rankBases:Array(5).fill(row.rank),classGrowth:evidence.classes[row.classId].growth
      };
      const levels=Math.min(Math.floor(row.total/100),50-row.level);
      const result=nativeIncrementUnitLevels(record,levels);
      expect({level:result.level,stats:result.stats},JSON.stringify(row))
        .toEqual({level:row.finalLevel,stats:row.stats});
      expect(result.experience).toBe(result.level>=50?255:17);
    }
  });

  it('matches equipment experience and reward writebacks',()=>{
    expect(nativeEquipmentExperience({slot:0,itemId:0,categoryByte:0,level:2,experience:99,gain:1})).toEqual({level:3,experience:255,levelsGained:1,updated:true});
    const slots=[{slot:0,itemId:0,categoryByte:0,level:2,experience:99,name:'weapon'},{slot:1,itemId:1,categoryByte:0,level:1,experience:0,name:'armor'}];
    expect(updateNativeEquipmentSlots(slots,0,1)).toEqual([{...slots[0],level:3,experience:255},slots[1]]);
    expect(nativeUnitExperienceAward({enabled:true,attackerLevel:1,defenderLevel:4,hpDamage:10,defenderHp:100,multiplier:10})).toBe(14);
    expect(nativeWeaponExperienceAward(true,5,5,10,0,10,0)).toBe(3);
    expect(nativeArmorExperienceAward(5,3,10,0,20,0)).toBe(8);
    expect(aggregateNativeExperience(aggregateNativeExperience({unit:0,weapon:0,armorByTarget:{}},'a',12,2,3),'b',8,5,4))
      .toEqual({unit:12,weapon:5,armorByTarget:{a:3,b:4}});
  });

  it('matches all 9408 native unit-award probe rows',()=>{
    const evidence=JSON.parse(readFileSync(
      'docs/reverse-engineering/native-attack-experience-awards.json','utf8'
    )) as {
      rows:Array<{
        attackerLevel:number;defenderLevel:number;enabled:boolean;
        leader:boolean;damage:number;multiplier:number;unit:number;
      }>;
    };
    for(const row of evidence.rows){
      expect(nativeUnitExperienceAward({
        enabled:row.enabled,
        attackerLevel:row.attackerLevel,
        defenderLevel:row.defenderLevel,
        hpDamage:row.damage,
        defenderHp:100,
        multiplier:row.multiplier,
        leaderMatch:row.leader
      }),JSON.stringify(row)).toBe(row.unit);
    }
  });

  it('matches all 9408 native weapon and armor-award probe rows',()=>{
    const evidence=JSON.parse(readFileSync(
      'docs/reverse-engineering/native-attack-experience-awards.json','utf8'
    )) as {
      rows:Array<{
        attackerLevel:number;defenderLevel:number;enabled:boolean;
        affiliation:number;damage:number;mpDamage:number;
        rangedWeapon:boolean;multiplier:number;weapon:number;armor:number;
      }>;
    };
    for(const row of evidence.rows){
      const context={bytes:new Uint8Array(0x604)};
      context.bytes[1]=2;
      new DataView(context.bytes.buffer).setUint32(
        0x600,row.enabled?1:0,true
      );
      new DataView(context.bytes.buffer).setUint32(
        0x84,row.damage,true
      );
      new DataView(context.bytes.buffer).setUint32(
        0x254,row.mpDamage,true
      );
      const actors=Array.from({length:3},()=>({
        bytes:new Uint8Array(0x24)
      }));
      const equipment={bytes:new Uint8Array(0x30)};
      equipment.bytes[0x2c]=row.attackerLevel;
      const character={bytes:new Uint8Array(0x48)};
      character.bytes[0x2c]=row.defenderLevel;
      const host={
        context,actorTable:actors,equipmentRecord:equipment,
        characterRecord:()=>character,
        call:(address:string)=>{
          if(address==='4065f0'||address==='40681a'){
            return row.rangedWeapon?1:0;
          }
          if(address==='4072bd')return row.multiplier;
          if(address==='43ff54')return row.affiliation===0?1:0;
          return 0;
        }
      };
      expect(nativeWeaponExperienceAwardControl(0,host),JSON.stringify(row))
        .toBe(row.weapon);
      expect(nativeArmorExperienceAwardControl(0,host),JSON.stringify(row))
        .toBe(row.armor);
    }
  });

  it('preserves the 0x40397D/0x403A85 indexed award control flow',()=>{
    const context={bytes:new Uint8Array(0x604)};
    context.bytes[1]=2;
    new DataView(context.bytes.buffer).setUint32(0x600,1,true);
    const actorTable:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    new DataView(actorTable[2].bytes.buffer).setUint32(0,10,true);
    const equipment={bytes:new Uint8Array(0x30)};
    equipment.bytes[0x2c]=5;
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0x2c]=7;
    const calls:unknown[][]=[];
    let weaponGate=0;
    let armorGate=1;
    const host={
      context,actorTable,equipmentRecord:equipment,
      characterRecord:()=>character,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='4065f0')return 0x2a;
        if(address==='40681a')return weaponGate;
        if(address==='4072bd')return address==='4072bd'&&args[0]===character?30:20;
        if(address==='43ff54')return armorGate;
        return 0;
      }
    };

    expect(nativeWeaponExperienceAwardControl(2,host)).toBe(2);
    new DataView(context.bytes.buffer).setUint32(0x8c,10,true);
    expect(nativeWeaponExperienceAwardControl(2,host)).toBe(6);
    weaponGate=1;
    expect(nativeWeaponExperienceAwardControl(2,host)).toBe(0);

    new DataView(context.bytes.buffer).setUint32(0x8c,0,true);
    expect(nativeArmorExperienceAwardControl(2,host)).toBe(3);
    new DataView(context.bytes.buffer).setUint32(0x8c,10,true);
    expect(nativeArmorExperienceAwardControl(2,host)).toBe(9);
    armorGate=0;
    expect(nativeArmorExperienceAwardControl(2,host)).toBe(0);
  });

  it('matches all 2592 attacker reward writebacks',()=>{
    const evidence=JSON.parse(readFileSync('docs/reverse-engineering/native-attack-reward-controller.json','utf8'));
    for(const row of evidence.rows){
      const result=nativeAttackerRewards(
        {unitId:row.id,level:row.level,experience:row.xp,stats:Array(7).fill(10),rankBases:Array(5).fill(25),classGrowth:evidence.growth},
        [{slot:0,itemId:0,categoryByte:0,level:row.weaponLevel,experience:row.weaponXp},{slot:1,itemId:255,categoryByte:0,level:0,experience:0}],
        {unit:row.award,weapon:row.weaponAward}
      );
      expect({level:result.growth.level,xp:result.growth.experience,stats:result.growth.stats,weaponLevel:result.equipment[0].level,weaponXp:result.equipment[0].experience},JSON.stringify(row))
        .toEqual({level:row.finalLevel,xp:row.finalXp,stats:row.stats,weaponLevel:row.finalWeaponLevel,weaponXp:row.finalWeaponXp});
    }
  });
});
