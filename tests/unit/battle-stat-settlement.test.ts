import {describe,expect,it} from 'vitest';
import {nativeSettleBattleStats43cddd}
  from '../../src/native/functions/battleStatSettlement';
import type {NativeBattleViewState}
  from '../../src/native/functions/battleView';

function actor(status=2){
  const bytes=new Uint8Array(0x24);
  new DataView(bytes.buffer).setUint32(0,10,true);
  new DataView(bytes.buffer).setUint32(0x10,80,true);
  new DataView(bytes.buffer).setUint32(0x14,30,true);
  bytes[0x0c]=status;
  bytes[5]=0;
  bytes[6]=3;
  bytes[7]=4;
  return {bytes};
}

function view():NativeBattleViewState{
  const bytes=new Uint8Array(0x1b90);
  const data=new DataView(bytes.buffer);
  data.setUint32(0x14,10*0x30,true);
  data.setUint32(0x18,10*0x30,true);
  data.setUint32(0x34,10*0x30,true);
  data.setUint32(0x38,10*0x30,true);
  return {
    bytes,x:0,y:0,width:10,height:10,
    cellWidth:10*0x30,cellHeight:10*0x30
  };
}

describe('native battle stat settlement',()=>{
  it('applies terrain, HP/MP caps and the three experience results',async()=>{
    const record=actor();
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0x2d]=7;
    const events:string[]=[];
    const categories=new Set([0x12,0x13,0x15,0x16,0x17]);
    await nativeSettleBattleStats43cddd(record,{
      characterRecord:()=>({bytes:character.bytes}),
      characterMaxHp:()=>100,
      characterMaxMp:()=>50,
      hasEquipmentCategory:(_character,category)=>categories.has(category),
      equipmentEffectValue:(_character,category)=>
        category===0x12?2
          :category===0x13?5
            :category===0x15?3
              :category===0x16?4:5,
      equipmentAttribute8:()=>10,
      view:view(),mapWidth:10,mapHeight:10,
      terrain:Uint8Array.of(...new Array(100).fill(0x12)),
      showSettlement:(_actor,hp,mp,exp,e0,e1)=>{
        events.push(`show:${hp}:${mp}:${exp}:${e0}:${e1}`);
      },
      gainUnitExperience:(_character,total)=>{
        events.push(`unit:${total}`);
      },
      gainEquipmentExperience:(_character,slot,gain)=>{
        events.push(`equip:${slot}:${gain}`);
      }
    });
    expect(new DataView(record.bytes.buffer).getUint32(0x10,true)).toBe(100);
    expect(new DataView(record.bytes.buffer).getUint32(0x14,true)).toBe(35);
    expect(events).toEqual([
      'show:-20:-5:3:4:5','unit:10','equip:0:4','equip:1:5'
    ]);
  });

  it('returns without writes unless the actor status class is two',async()=>{
    const record=actor(3);
    const events:string[]=[];
    await nativeSettleBattleStats43cddd(record,{
      characterRecord:()=>({bytes:new Uint8Array(0x48)}),
      characterMaxHp:()=>{events.push('hp');return 0;},
      characterMaxMp:()=>{events.push('mp');return 0;},
      hasEquipmentCategory:()=>false,
      equipmentEffectValue:()=>0,
      equipmentAttribute8:()=>0,
      view:view(),mapWidth:10,mapHeight:10,
      terrain:new Uint8Array(100),
      showSettlement:()=>{events.push('show');},
      gainUnitExperience:()=>{events.push('unit');},
      gainEquipmentExperience:()=>{events.push('equip');}
    });
    expect(events).toEqual([]);
    expect(new DataView(record.bytes.buffer).getUint32(0x10,true)).toBe(80);
  });

  it('keeps the no-gain HP write and experience callbacks',async()=>{
    const record=actor();
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0x2d]=7;
    const events:string[]=[];
    await nativeSettleBattleStats43cddd(record,{
      characterRecord:()=>({bytes:character.bytes}),
      characterMaxHp:()=>100,
      characterMaxMp:()=>50,
      hasEquipmentCategory:()=>false,
      equipmentEffectValue:()=>0,
      equipmentAttribute8:()=>0,
      view:view(),mapWidth:10,mapHeight:10,
      terrain:new Uint8Array(100),
      showSettlement:()=>{events.push('show');},
      gainUnitExperience:(_character,total)=>{
        events.push(`unit:${total}`);
      },
      gainEquipmentExperience:(_character,slot,gain)=>{
        events.push(`equip:${slot}:${gain}`);
      }
    });
    expect(events).toEqual(['unit:7','equip:0:0','equip:1:0']);
    expect(new DataView(record.bytes.buffer).getUint32(0x10,true)).toBe(80);
    expect(new DataView(record.bytes.buffer).getUint32(0x14,true)).toBe(30);
  });
});
