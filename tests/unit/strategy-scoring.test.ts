import {readFileSync} from 'node:fs';
import {describe,expect,it,vi} from 'vitest';
import {
  nativeEquipmentAttribute2Value,nativeEquipmentAttribute4Value,
  nativeEquipmentAttribute0Value,nativeEquipmentAttribute1Value,
  nativeEquipmentAttribute3Value,nativeEquipmentAttributeSlotScore,
  nativeEquipmentClassAttribute,
  type NativeItemAttribute
} from '../../src/native/functions/attributes';
import {
  nativeEffectAmbushScore,nativeEffectPrimaryScore,nativeEffectSupportScore
} from '../../src/native/functions/strategyScoring';
import {
  nativeCombatAttackValue,nativeCombatDefenseValue,
  nativeAttackChance,nativeBattlePresentationGroup,nativeEffectAccuracy,
  nativeFindBattleSlotByCharacter,
  nativeReverseEffectValue,nativeTargetChance,nativeTargetLevel,
  nativeTargetPower,nativeTargetProcThreshold,nativeTargetStrength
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
    const powerCharacterRecord={bytes:characterRecord.bytes.slice()};
    powerCharacterRecord.bytes[0x17]=110;
    const powerBattleRecord={bytes:battleRecord.bytes.slice()};
    expect(nativeReverseEffectValue({
      ...base,effectId:0x27,targetHp:100,noRandom:1,
      powerBattleRecord,powerCharacterRecord
    })).toBe(51);
    expect(nativeReverseEffectValue({...base,effectId:0x27,targetHp:100}))
      .toBe(59);
    expect(nativeReverseEffectValue({...base,effectId:0x28,targetHp:100,noRandom:1}))
      .toBe(100);
    expect(nativeReverseEffectValue({...base,effectId:0x2c,targetHp:100,
      targetMp:18,effectRelation:5})).toBe(2);
  });

  it('covers every 0x43C548 effect-value branch',()=>{
    const rng=new NativeGameRng(1);
    const characterRecord={bytes:new Uint8Array(0x48)};
    characterRecord.bytes[0x17]=100;
    characterRecord.bytes[0x19]=100;
    new DataView(characterRecord.bytes.buffer)
      .setUint32(0x1c,200,true);
    characterRecord.bytes[0x20]=20;
    const battleRecord={bytes:new Uint8Array(0x24)};
    battleRecord.bytes[0x1a]=3;
    battleRecord.bytes[7]=3;
    const base={
      targetSlot:1,noRandom:1,targetHp:100,targetMp:18,
      battleRecord,characterRecord,slots:[],items:[],
      effectRelation:5,rng
    };
    for(const effectId of [0x26,0x42]){
      expect(nativeReverseEffectValue({...base,effectId})).toBe(100);
    }
    for(const effectId of [0x27,0x29]){
      expect(nativeReverseEffectValue({...base,effectId})).toBe(50);
    }
    for(const effectId of [0x28,0x2a,0x2b,0x43]){
      expect(nativeReverseEffectValue({...base,effectId})).toBe(100);
    }
    for(const effectId of [0x2c,0x2d]){
      expect(nativeReverseEffectValue({...base,effectId})).toBe(2);
    }
    expect(nativeReverseEffectValue({...base,effectId:0xff})).toBe(0);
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
    battleRecord.bytes[0x1c]=4;
    expect(nativeTargetPower({battleRecord,characterRecord:character,slots,items}))
      .toBe(105);
    expect(nativeTargetProcThreshold({battleRecord,characterRecord:character,slots,items}))
      .toBe(180);
  });

  it('uses target records for the 0x43F67F proc threshold',()=>{
    const rng=new NativeGameRng(1);
    const bounds:number[]=[];
    const draws=[1,2];
    vi.spyOn(rng,'bounded').mockImplementation((bound:number)=>{
      bounds.push(bound);
      return draws.shift()??0;
    });
    const targetCharacter={bytes:new Uint8Array(0x48)};
    targetCharacter.bytes[0x19]=0;
    const sourceCharacter={bytes:new Uint8Array(0x48)};
    sourceCharacter.bytes[0x17]=100;
    sourceCharacter.bytes[0x19]=100;
    const targetBattle={bytes:new Uint8Array(0x24)};
    targetBattle.bytes[0x1c]=3;
    const sourceBattle={bytes:new Uint8Array(0x24)};
    sourceBattle.bytes[0x1c]=3;
    for(const effectId of [0x27,0x28]){
      draws.length=0;draws.push(1,2);bounds.length=0;
      expect(nativeReverseEffectValue({
        effectId,targetSlot:1,noRandom:0,targetHp:0,targetMp:10,
        battleRecord:targetBattle,characterRecord:targetCharacter,
        powerBattleRecord:sourceBattle,powerCharacterRecord:sourceCharacter,
        slots:[],powerSlots:[],items:[],effectRelation:0,rng
      })).toBe(0);
      expect(bounds).toEqual([200]);
    }
    targetCharacter.bytes[0x19]=100;
    draws.length=0;draws.push(1,2);bounds.length=0;
    expect(nativeReverseEffectValue({
      effectId:0x27,targetSlot:1,noRandom:0,targetHp:0,targetMp:10,
      battleRecord:targetBattle,characterRecord:targetCharacter,
      powerBattleRecord:sourceBattle,powerCharacterRecord:sourceCharacter,
      slots:[],powerSlots:[],items:[],effectRelation:0,rng
    })).toBe(0);
    expect(bounds).toEqual([200,6]);
  });

  it('preserves 0x4071B9 and 0x43F631 target-strength branches',()=>{
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0x18]=100;
    const battleRecord={bytes:new Uint8Array(0x24)};
    battleRecord.bytes[0x1b]=3;
    const items:NativeItemAttribute[]=[
      {
        id:0,categoryByte:27,baseValue:50,growthValue:0,
        equipmentEffectCategory:255,secondaryValue:0
      }
    ];
    const slots=[{slot:0,itemId:0,byte1:0}];
    expect(nativeEquipmentAttribute3Value(character,slots,items)).toBe(150);
    expect(nativeTargetStrength({
      battleRecord,characterRecord:character,slots,items
    })).toBe(150);
    battleRecord.bytes[0x1b]=1;
    expect(nativeTargetStrength({
      battleRecord,characterRecord:character,slots,items
    })).toBe(105);
  });

  it('preserves 0x407126/0x407157 and 0x43F4FE/0x43F595 battle modifiers',()=>{
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0x15]=90;
    character.bytes[0x16]=80;
    const battleRecord={bytes:new Uint8Array(0x24)};
    battleRecord.bytes[0x18]=3;
    battleRecord.bytes[0x19]=1;
    expect(nativeEquipmentAttribute0Value(character,[],[])).toBe(90);
    expect(nativeEquipmentAttribute1Value(character,[],[])).toBe(80);
    expect(nativeCombatAttackValue({
      battleRecord,characterRecord:character,slots:[],items:[]
    })).toBe(90);
    expect(nativeCombatDefenseValue({
      battleRecord,characterRecord:character,slots:[],items:[]
    })).toBe(56);
  });

  it('preserves every 0x43B50D strength, direction, status and equipment branch',()=>{
    const items:NativeItemAttribute[]=[
      {
        id:0,categoryByte:5,baseValue:0,growthValue:0,
        equipmentEffectCategory:39,secondaryValue:10
      },
      {
        id:1,categoryByte:5,baseValue:0,growthValue:0,
        equipmentEffectCategory:56,secondaryValue:0
      },
      {
        id:2,categoryByte:53,baseValue:20,growthValue:0,
        equipmentEffectCategory:255,secondaryValue:0
      },
      {
        id:3,categoryByte:55,baseValue:30,growthValue:0,
        equipmentEffectCategory:255,secondaryValue:0
      }
    ];
    const characterRecords=[
      {bytes:new Uint8Array(0x48)},
      {bytes:new Uint8Array(0x48)}
    ];
    const battleRecords=Array.from({length:2},()=>({
      bytes:new Uint8Array(0x24)
    }));
    characterRecords[0].bytes[4]=0;
    characterRecords[0].bytes[0x18]=100;
    characterRecords[0].bytes[0x2b]=6;
    characterRecords[1].bytes[4]=1;
    characterRecords[1].bytes[0x18]=100;
    for(const character of characterRecords){
      character.bytes[0x2e]=0xff;
      character.bytes[0x31]=0xff;
      character.bytes[0x34]=0xff;
    }
    battleRecords[0].bytes[0]=0;
    battleRecords[1].bytes[0]=1;
    battleRecords[0].bytes[4]=0;
    battleRecords[1].bytes[4]=1;
    battleRecords[0].bytes[0x1b]=3;
    battleRecords[1].bytes[0x1b]=3;

    const base={
      direction:0,
      actorBattleRecord:battleRecords[0],
      targetBattleRecord:battleRecords[1],
      battleRecords,characterRecords,items
    };
    expect(nativeAttackChance(base)).toBe(90);

    characterRecords[0].bytes[0x18]=120;
    expect(nativeAttackChance(base)).toBe(92);
    expect(nativeAttackChance({...base,direction:1})).toBe(80);
    characterRecords[0].bytes[0x18]=70;
    expect(nativeAttackChance(base)).toBe(72);
    characterRecords[0].bytes[0x18]=20;
    expect(nativeAttackChance(base)).toBe(30);
    characterRecords[0].bytes[0x18]=210;
    expect(nativeAttackChance(base)).toBe(100);

    characterRecords[0].bytes[0x18]=100;
    battleRecords[1].bytes[0x1e]=8;
    expect(nativeAttackChance(base)).toBe(100);
    battleRecords[1].bytes[0x1e]=0;

    characterRecords[0].bytes[0x2e]=1;
    expect(nativeAttackChance(base)).toBe(0);
    characterRecords[0].bytes[0x2e]=0;

    expect(nativeAttackChance(base)).toBe(100);
    characterRecords[0].bytes[0x2e]=0xff;
    characterRecords[1].bytes[0x34]=2;
    expect(nativeAttackChance(base)).toBe(70);
    characterRecords[1].bytes[0x34]=3;
    expect(nativeAttackChance(base)).toBe(60);
  });

  it('preserves 0x43B4B0 chance and 0x43E3F0 target level leaves',()=>{
    class FixedRng extends NativeGameRng {
      constructor(private readonly value:number){super(1);}
      override bounded(bound:number):number{
        expect(bound).toBe(100);
        return this.value;
      }
    }
    const effectCharacters=[
      {bytes:new Uint8Array(0x48)},
      {bytes:new Uint8Array(0x48)}
    ];
    effectCharacters[0].bytes[0x17]=100;
    effectCharacters[1].bytes[0x19]=10;
    for(const character of effectCharacters){
      character.bytes[0x2e]=0xff;
      character.bytes[0x31]=0xff;
      character.bytes[0x34]=0xff;
    }
    const effectBattles=[
      {bytes:new Uint8Array(0x24)},
      {bytes:new Uint8Array(0x24)}
    ];
    effectBattles[1].bytes[0]=1;
    effectBattles[0].bytes[4]=0;
    effectBattles[1].bytes[4]=1;
    effectBattles[0].bytes[0x1a]=3;
    effectBattles[1].bytes[0x1c]=3;
    const accuracy={
      direction:0,actorBattleRecord:effectBattles[0],
      targetBattleRecord:effectBattles[1],
      battleRecords:effectBattles,characterRecords:effectCharacters,
      effectId:0,effectDefinitions:[{bytes:new Uint8Array(0x46)}],
      items:[],width:1,height:1,terrain:[0],leaderCharacterId:0
    };
    expect(nativeTargetChance({mode:2,accuracy,rng:new FixedRng(99)})).toBe(true);
    expect(nativeTargetChance({mode:2,accuracy,rng:new FixedRng(100)})).toBe(false);
    expect(nativeTargetChance({mode:0,accuracy,rng:new FixedRng(99)})).toBe(true);

    const characterRecords=Array.from({length:2},()=>({
      bytes:new Uint8Array(0x48)
    }));
    const battleRecords=Array.from({length:2},()=>({
      bytes:new Uint8Array(0x24)
    }));
    characterRecords[0].bytes[4]=0;
    characterRecords[0].bytes[0x18]=100;
    characterRecords[1].bytes[0x18]=100;
    characterRecords[0].bytes[0x2e]=0xff;
    characterRecords[0].bytes[0x31]=0xff;
    characterRecords[0].bytes[0x34]=0xff;
    characterRecords[1].bytes[0x2e]=0xff;
    characterRecords[1].bytes[0x31]=0xff;
    characterRecords[1].bytes[0x34]=0xff;
    battleRecords[1].bytes[0]=1;
    battleRecords[1].bytes[4]=1;
    battleRecords[0].bytes[0x1b]=3;
    battleRecords[1].bytes[0x1b]=3;
    expect(nativeTargetChance({
      mode:1,
      attackChance:{
        direction:0,actorBattleRecord:battleRecords[0],
        targetBattleRecord:battleRecords[1],
        battleRecords,characterRecords,items:[]
      },
      rng:new FixedRng(89)
    })).toBe(true);
    expect(nativeTargetChance({
      mode:1,
      attackChance:{
        direction:0,actorBattleRecord:battleRecords[0],
        targetBattleRecord:battleRecords[1],
        battleRecords,characterRecords,items:[]
      },
      rng:new FixedRng(90)
    })).toBe(false);
    const battleRecord={bytes:new Uint8Array(0x24)};
    battleRecord.bytes[0]=3;
    const characters=[{bytes:new Uint8Array(0x48)}];
    characters.push({bytes:new Uint8Array(0x48)});
    characters.push({bytes:new Uint8Array(0x48)});
    characters.push({bytes:new Uint8Array(0x48)});
    characters[3].bytes[0x2c]=23;
    expect(nativeTargetLevel(battleRecord,characters)).toBe(23);
  });

  it('matches every native 0x43B73F skill-accuracy probe row',()=>{
    const rows=JSON.parse(readFileSync(
      'data/mappings/native-skill-accuracy-validation.json','utf8'
    )) as Array<{
      attack:number;defend:number;effect:number;status:number;terrain:number;
      bonus:number;reduction:number;reduction_code:number;expected:number;
    }>;
    for(const row of rows){
      const characterRecords=[
        {bytes:new Uint8Array(0x48)},
        {bytes:new Uint8Array(0x48)}
      ];
      const battleRecords=[
        {bytes:new Uint8Array(0x24)},
        {bytes:new Uint8Array(0x24)}
      ];
      for(const character of characterRecords){
        character.bytes[0x2e]=0xff;
        character.bytes[0x31]=0xff;
        character.bytes[0x34]=0xff;
      }
      characterRecords[0].bytes[0x17]=row.attack;
      characterRecords[1].bytes[0x19]=row.defend;
      battleRecords[1].bytes[0]=1;
      battleRecords[0].bytes[4]=0;
      battleRecords[1].bytes[4]=1;
      battleRecords[0].bytes[0x1a]=3;
      battleRecords[1].bytes[0x1c]=3;
      battleRecords[1].bytes[0x1e]=row.status;
      const items:NativeItemAttribute[]=[
        {
          id:0,categoryByte:0x34,baseValue:row.bonus,growthValue:0,
          equipmentEffectCategory:255,secondaryValue:0
        },
        {
          id:1,categoryByte:row.reduction_code||0x36,
          baseValue:row.reduction,growthValue:0,
          equipmentEffectCategory:255,secondaryValue:0
        }
      ];
      if(row.bonus)characterRecords[0].bytes[0x34]=0;
      if(row.reduction)characterRecords[1].bytes[0x34]=1;
      const terrain=new Uint8Array(0x641);
      terrain[0]=row.terrain;
      expect(nativeEffectAccuracy({
        direction:0,actorBattleRecord:battleRecords[0],
        targetBattleRecord:battleRecords[1],
        battleRecords,characterRecords,
        effectId:row.effect,
        effectDefinitions:Array.from({length:5},()=>({
          bytes:new Uint8Array(0x46)
        })),
        items,width:0x641,height:1,terrain,leaderCharacterId:0
      }),JSON.stringify(row)).toBe(row.expected);
    }
  });

  it('preserves 0x43E4D6 and 0x43E515 battle-record lookups',()=>{
    const records=Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    records[4].bytes[0]=7;
    records[0x72].bytes[0]=9;
    expect(nativeFindBattleSlotByCharacter(7,records)).toBe(4);
    expect(nativeFindBattleSlotByCharacter(9,records)).toBe(0x72);
    expect(nativeFindBattleSlotByCharacter(10,records)).toBe(0xff);
    for(const [value,expected] of [[0,1],[1,2],[2,0],[3,2],[4,0]] as const){
      records[1].bytes[0x0f]=value;
      expect(nativeBattlePresentationGroup(records[1])).toBe(expected);
    }
  });
});
