import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {
  nativeCopyMessageBlock,nativeUnitClassLabel,nativeUnitInfoBiography,
  nativeUnitInfoClassDescription,
  nativeEquipmentAdditionalEffectText,nativeEquipmentEffectText,
  nativeEquipmentCompactValueText,
  nativePositionUnitInfoPortrait,
  nativeUnitInfoClassTraits,nativeUnitInfoEquipmentPage,nativeUnitInfoPageResource,
  nativeUnitInfoMoveText,nativeUnitInfoSnapshot,nativeUnitInfoStatusText,
  nativeShowUnitInfoPage4790da
} from '../../src/native/functions/unitInfo';
import {nativeActorSlotForUnit} from '../../src/native/script/additionalHandlers';
import unitInfoMessages from '../../data/mappings/native-unit-info-messages.json';
import equipmentAttributes from '../../data/rules/native-equipment-attributes.json';
import {
  NATIVE_CLASS_GROWTH_RECORD_SIZE,NATIVE_CLASS_GROWTH_TABLE
} from '../../src/native/state/tables';

function record(size:number):{bytes:Uint8Array}{return {bytes:new Uint8Array(size)};}

describe('native unit information snapshot',()=>{
  it('centers and shows the 0x460863 portrait dialog child',()=>{
    const calls:string[]=[];
    nativePositionUnitInfoPortrait({
      dialog:'dialog',portraitWindow:'portrait',
      portraitWidth:64,portraitHeight:80
    },{
      dialogItem:(dialog,controlId)=>{
        calls.push(`item:${String(dialog)}:${controlId}`);
        return 'target';
      },
      setParent:(window,parent)=>
        calls.push(`parent:${String(window)}:${String(parent)}`),
      clientRectInParent:()=>{
        calls.push('rect');return{left:10,top:20,right:100,bottom:120};
      },
      setWindowPosition:(window,x,y,width,height,flags)=>
        calls.push(
          `pos:${String(window)}:${x}:${y}:${width}:${height}:${flags}`
        ),
      moveWindow:(window,x,y,width,height,repaint)=>
        calls.push(
          `move:${String(window)}:${x}:${y}:${width}:${height}:${repaint}`
        ),
      showWindow:(window,command)=>
        calls.push(`show:${String(window)}:${command}`)
    });
    expect(calls).toEqual([
      'item:dialog:1076','parent:portrait:target','item:dialog:1076',
      'rect','pos:target:22:29:66:82:12',
      'move:portrait:0:0:64:80:false','show:portrait:5'
    ]);
  });

  it('resolves the original class-name table by class byte',()=>{
    expect(nativeUnitClassLabel(0)).toBe('群雄');
    expect(nativeUnitClassLabel(1)).toBe('英雄');
    expect(nativeUnitClassLabel(52)).toBe('百姓');
    expect(nativeUnitClassLabel(53)).toBe('');
  });

  it('maps the five tab pages to the original child dialog resources',()=>{
    expect([0,1,2,3,4].map(nativeUnitInfoPageResource))
      .toEqual([178,179,200,205,284]);
    expect(nativeUnitInfoPageResource(-1)).toBe(178);
    expect(()=>nativeUnitInfoPageResource(5)).toThrow(RangeError);
  });

  it('preserves 0x4790DA page hide, control refresh and show order',()=>{
    const calls:string[]=[];
    const state={activePage:1};
    nativeShowUnitInfoPage4790da(state,2,{
      window:page=>`page:${page}`,
      isVisible:()=>true,
      updatePageControls:window=>calls.push(`update:${window}`),
      showWindow:(window,command)=>calls.push(`show:${window}:${command}`)
    });
    expect(calls).toEqual([
      'update:page:1','show:page:1:0','show:page:2:5'
    ]);
    expect(state.activePage).toBe(2);

    calls.length=0;
    state.activePage=-1;
    nativeShowUnitInfoPage4790da(state,-1,{
      window:page=>`page:${page}`,
      isVisible:()=>{throw new Error('initial show must not query visibility');},
      updatePageControls:()=>{throw new Error('initial show must not update controls');},
      showWindow:(window,command)=>calls.push(`show:${window}:${command}`)
    });
    expect(calls).toEqual(['show:page:0:5']);
    expect(state.activePage).toBe(0);
  });

  it('matches actor slots only in runtime mode using +0x0C and unit id',()=>{
    const character=record(0x48);
    character.bytes[0]=23;
    const actors=Array.from({length:0x73},()=>record(0x24));
    actors[7].bytes[0]=23;actors[7].bytes[0x0c]=3;
    actors[9].bytes[0]=23;actors[9].bytes[0x0c]=0;
    const identities=actors.map((actor,slot)=>({
      slot,unitId:(actor.bytes[0]|(actor.bytes[1]<<8))&0xfff,
      statusClass:actor.bytes[0x0c],
      affiliation:actor.bytes[5]%4
    }));
    expect(nativeActorSlotForUnit(23,identities,true)).toBe(7);
    expect(nativeActorSlotForUnit(23,identities,false)).toBe(0xff);
  });

  it('combines native name, class, level, experience, portrait and affiliation',()=>{
    const character=record(0x48);
    character.bytes[0]=7;
    character.bytes.set([0xb2,0xdc,0x31,0xb2,0xd9,0],8);
    character.bytes[4]=2;
    character.bytes[0x2b]=1;
    character.bytes[0x2c]=19;
    character.bytes[0x2d]=42;
    character.bytes.set([41,49,46,40,42],0x21);
    const common=record(0x2a8);
    common.bytes[6]=0;
    common.bytes[0x11]=0;
    const actors=Array.from({length:0x73},(_,slot)=>({
      slot,unitId:slot===4?7:0xffff,statusClass:slot===4?1:0,
      affiliation:slot===4?2:0
    }));
    expect(nativeUnitInfoSnapshot(character,common,actors,true)).toEqual({
      unitId:7,name:'曹操',className:'英雄',level:19,experience:42,
      portraitIndex:9,baseStats:[82,92,98,80,84],
      actorSlot:4,affiliation:2
    });
    expect([...character.bytes.slice(0x37,0x3c)])
      .toEqual([0xb2,0xdc,0xb2,0xd9,0]);
  });

  it('copies the native 200-byte IMSG block for unit biographies',()=>{
    const output=new Uint8Array(201);
    nativeUnitInfoBiography(output,0,{
      messageBlock:index=>index===450
        ?Uint8Array.from([0x41,0x42,0x43])
        :undefined
    });
    expect([...output.slice(0,4)]).toEqual([0x41,0x42,0x43,0]);
    expect(output[200]).toBe(0);
  });

  it('preserves the out-of-range and output-size boundaries',()=>{
    let requested=-1;
    nativeUnitInfoBiography(new Uint8Array(201),0xae,{
      messageBlock:index=>{requested=index;return new Uint8Array(200);}
    });
    expect(requested).toBe(-1);
    expect(()=>nativeCopyMessageBlock(new Uint8Array(200),450,{
      messageBlock:()=>new Uint8Array(200)
    })).toThrow(RangeError);
  });

  it('exports every native unit biography from IMSG.E5',()=>{
    expect(unitInfoMessages.entries).toHaveLength(295);
    expect(unitInfoMessages.entries.find(
      entry=>entry.kind==='unit'&&entry.localId===0
    )).toMatchObject({
      index:450,
      text:expect.stringMatching(/^\u5b57\u5b5f\u5fb7/)
    });
    const magic=unitInfoMessages.entries.filter(
      entry=>entry.kind==='magic'
    );
    expect(magic).toHaveLength(0x44);
    expect(magic.find(entry=>entry.localId===10)).toMatchObject({
      index:160,
      text:expect.stringMatching(/^\u522e\u8d77\u65cb\u98ce/)
    });
  });

  it('copies class descriptions from the native IMSG class block',()=>{
    const output=new Uint8Array(201);
    nativeUnitInfoClassDescription(output,0,{
      messageBlock:index=>index===350
        ?Uint8Array.from([0x43,0x4c,0x41,0x53,0x53])
        :undefined
    });
    expect([...output.slice(0,6)]).toEqual([0x43,0x4c,0x41,0x53,0x53,0]);
  });

  it('matches all captured 0x462005 and 0x462174 equipment text rows',()=>{
    const rows=JSON.parse(readFileSync(
      'tests/fixtures/native-equipment-effect-text.json','utf8'
    )) as Array<{
      itemId:number;level:number;effectText:string;additionalEffectText:string;
    }>;
    expect(rows).toHaveLength(729);
    for(const row of rows){
      const item=equipmentAttributes.find(candidate=>candidate.id===row.itemId);
      expect(
        nativeEquipmentEffectText(row.itemId,row.level,equipmentAttributes),
        `0x462005 item ${row.itemId} level ${row.level}`
      ).toBe(row.effectText);
      expect(
        nativeEquipmentAdditionalEffectText(row.itemId,item),
        `0x462174 item ${row.itemId} level ${row.level}`
      ).toBe(row.additionalEffectText);
    }
  });

  it('preserves no-item and missing-item equipment text boundaries',()=>{
    expect(nativeEquipmentEffectText(0xff,0,equipmentAttributes)).toBe('');
    expect(nativeEquipmentAdditionalEffectText(0xff)).toBe('');
    expect(()=>nativeEquipmentEffectText(0x68,0,equipmentAttributes))
      .toThrow(RangeError);
  });

  it('indexes 0x40681A by item id without reusing the caller list index',()=>{
    const item=equipmentAttributes.find(candidate=>candidate.id===38)!;
    expect(nativeEquipmentEffectText(38,3,[item]))
      .toBe(nativeEquipmentEffectText(38,3,equipmentAttributes));
  });

  it('formats 0x4620FF compact equipment values',()=>{
    expect(nativeEquipmentCompactValueText(0xff,0,equipmentAttributes))
      .toBe('--');
    expect(nativeEquipmentCompactValueText(0,3,[
      {
        id:0,categoryByte:11,equipmentEffectCategory:0,
        baseValue:10,secondaryValue:0,growthValue:2
      }
    ])).toBe('+14');
  });

  it('builds the three 0x476EAB equipment controls from character bytes',()=>{
    const character=record(0x48);
    character.bytes.set([0,2,57,38,1,0,255,255,255],0x2e);
    expect(nativeUnitInfoEquipmentPage(
      character,equipmentAttributes,
      itemId=>itemId===0?'短剑':itemId===38?'铁铠':''
    )).toEqual([
      {
        slot:0,itemId:0,title:'武器∶ 短剑',level:2,experience:57,
        effectText:'攻击力 +20',iconIndex:0
      },
      {
        slot:1,itemId:38,title:'护具∶ 铁铠',level:1,experience:0,
        effectText:'防御力 +10',iconIndex:38
      },
      {
        slot:2,itemId:255,title:'辅助∶ 无',effectText:'',iconIndex:0x68
      }
    ]);
  });

  it('builds class aptitude and equipment controls from 0x477B62',()=>{
    const character=record(NATIVE_CLASS_GROWTH_RECORD_SIZE);
    character.bytes.set(NATIVE_CLASS_GROWTH_TABLE.subarray(
      0,NATIVE_CLASS_GROWTH_RECORD_SIZE
    ));
    expect(nativeUnitInfoClassTraits(0,character)).toEqual({
      className:'群雄',weaponType:'剑',armorType:'铠甲',
      attackRank:'A',spiritRank:'A',defenseRank:'A',
      agilityRank:'A',luckRank:'A',move:6
    });
  });

  it('adds native equipment and actor movement modifiers to control 1008',()=>{
    const character=record(0x48);
    character.bytes[0x2e]=59;
    character.bytes[0x2f]=1;
    const actor=record(0x24);
    actor.bytes[0x1d]=3;
    expect(nativeUnitInfoMoveText(
      character,actor,equipmentAttributes,6
    )).toBe('8');
    actor.bytes[0x1d]=4;
    expect(nativeUnitInfoMoveText(
      character,actor,equipmentAttributes,6
    )).toBe('10 ( +2 )');
    const calls:string[]=[];
    expect(nativeUnitInfoMoveText(
      character,actor,equipmentAttributes,6,{
        dialog:'dialog',activePage:0,
        dialogItem:(_dialog,id)=>`control:${id}`,
        redrawWindow:(window,flags)=>calls.push(`${String(window)}:${flags}`)
      }
    )).toBe('10 ( +2 )');
    expect(calls).toEqual([
      'control:1382:1','control:1383:1','control:1384:1',
      'control:1385:1','control:1386:1'
    ]);
  });

  it('uses the verified native icon byte for all 104 equipment images',()=>{
    const rows=readFileSync('data/mappings/items.csv','utf8')
      .replace(/^\uFEFF/,'')
      .trim()
      .split(/\r?\n/)
      .slice(1);
    expect(rows).toHaveLength(104);
    for(const row of rows){
      const fields=row.split(',');
      const itemId=Number(fields[0]);
      const runtimeHex=fields.at(-1)!;
      const iconIndex=Number.parseInt(runtimeHex.split(/\s+/)[0x13]!,16);
      expect(iconIndex,`native icon byte for item ${itemId}`).toBe(itemId);
    }
  });

  it('matches every captured 0x478A0F status-control string',()=>{
    const rows=JSON.parse(readFileSync(
      'tests/fixtures/native-unit-info-status-text.json','utf8'
    )) as Array<{
      slot:number;stateMask:number;modifierOffset:number;value:number;
      flags:number;text:string;
    }>;
    expect(rows).toHaveLength(69);
    for(const row of rows){
      if(row.slot===0xff){
        expect(nativeUnitInfoStatusText(undefined),'0x478A0F no actor')
          .toBe(row.text);
        continue;
      }
      const actor=record(0x24);
      actor.bytes[0x1e]=row.stateMask;
      actor.bytes[0x0d]=row.flags;
      if(row.modifierOffset>=0)actor.bytes[row.modifierOffset]=row.value;
      expect(
        nativeUnitInfoStatusText(actor),
        `0x478A0F state ${row.stateMask} offset ${row.modifierOffset} `
          +`value ${row.value} flags ${row.flags}`
      ).toBe(row.text);
    }
  });

});
