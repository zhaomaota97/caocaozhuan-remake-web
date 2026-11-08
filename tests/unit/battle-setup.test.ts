import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  nativeCharacterMaxHp,nativeCharacterMaxMp,nativeClassGrowthStat
} from '../../src/native/functions/growth';
import {
  nativeConfigSetByte2b,nativeConfigSetByte2c
} from '../../src/native/functions/recordFields';
import {
  nativeApplyBattleActorClassLevel,nativeExpandScenarioBattleUnits,
  nativeApplyBattleActorPackedPosition,
  nativeClearBattleActorOccupancy,nativeRestoreBattleActorOccupancy,
  nativeFindBattleActorPlacement,nativeLinkScenarioUnitPresentation,
  nativeWriteBattleOccupancy,nativeApplyBattleActorPosition,
  nativeInitializeBattleActor,nativeRestoreBattleActorPresentation,
  nativeSetBattleActorRenderMode,nativeRefreshActorFacingPresentation,
  nativeApplyMapActorRectangle459e79,nativeApplyMapActorRectangle45ade5
} from '../../src/native/functions/battleSetup';
import {nativeQueryObjectClass} from '../../src/native/functions/wrapperFunctions';

function growthTable():Uint8Array{
  const rows=readFileSync('data/mappings/class-growth.csv','utf8')
    .replace(/^\uFEFF/,'').split(/\r?\n/).slice(1).filter(Boolean)
    .map(line=>line.split(',').at(-1)!);
  return Uint8Array.from(rows.flatMap(hex=>hex.trim().split(/\s+/)
    .map(value=>Number.parseInt(value,16))));
}

describe('native battle setup',()=>{
  it('returns the character class byte from 0x41DF70',()=>{
    const object={bytes:new Uint8Array(4)};
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0x2b]=17;
    expect(nativeQueryObjectClass(object,{characterRecord:()=>character})).toBe(17);
  });

  it('routes 0x435829 facing through direction and class-presentation writes',()=>{
    const actors=new Map<number,{slot:number;x:number;y:number;direction:number}>();
    actors.set(0,{slot:0,x:1,y:1,direction:2});
    actors.set(1,{slot:1,x:2,y:1,direction:3});
    const records=new Map<number,{bytes:Uint8Array}>();
    records.set(0,{bytes:new Uint8Array(0x24)});
    records.set(1,{bytes:new Uint8Array(0x24)});
    records.get(0)!.bytes[0x0f]=2;
    const directions:number[][]=[];
    const layers:string[]=[];
    const host={
      actorBySlot:(slot:number)=>actors.get(slot),
      actorRecord:(slot:number)=>records.get(slot)!,
      setActorDirection:(slot:number,direction:number)=>{
        directions.push([slot,direction]);
        records.get(slot)!.bytes[0x0f]=direction;
      },
      renderClassLayer:(
        _actor:{bytes:Uint8Array},offset:number,width:number,height:number
      )=>layers.push(`${offset}:${width}:${height}`)
    };
    nativeRefreshActorFacingPresentation(0,1,host);
    expect(directions).toEqual([[0,1]]);
    expect(records.get(0)!.bytes[0x0d]!&8).toBe(8);
    expect(layers).toEqual(['9216:48:96','18432:48:48']);

    layers.length=0;
    nativeRefreshActorFacingPresentation(0,0xff,host);
    expect(directions).toEqual([[0,1]]);
    expect(layers).toEqual([]);

    records.get(0)!.bytes[0x0f]=0;
    nativeRefreshActorFacingPresentation(0,0,host);
    expect(records.get(0)!.bytes[0x0d]!&8).toBe(0);
    expect(layers).toEqual(['9216:48:96','18432:48:48']);
  });

  it('forwards 0x4350C0 packed position bytes into 0x442B03 order',()=>{
    const width=5,height=5;
    const occupancy=new Uint8Array(width*height).fill(0xff);
    const terrain=new Uint8Array(width*height);
    const movementTable=new Uint8Array(0x1b*0x3c).fill(0xff);
    const battleRecords=Array.from(
      {length:0x73},()=>({bytes:new Uint8Array(0x24)})
    );
    const actor={bytes:new Uint8Array(0x24)};
    actor.bytes[4]=4;
    actor.bytes[6]=1;
    actor.bytes[7]=1;
    actor.bytes[0x0c]=2;
    occupancy[1*width+1]=4;
    const calls:string[]=[];
    const host={
      width,height,occupancy,terrain,movementTable,battleRecords,
      characterRecord:()=>({bytes:new Uint8Array(0x48)}),
      battleView:()=>({
        bytes:new Uint8Array(0x60),x:0,y:0,width,height,
        cellWidth:240,cellHeight:240
      }),
      renderClassLayer:()=>{},
      drawCells:(x:number,y:number,w:number,h:number)=>
        calls.push(`${x}:${y}:${w}:${h}`),
      validateMove:()=>true,
      battlefieldWidth:()=>width,
      battlefieldHeight:()=>height
    };
    expect(nativeApplyBattleActorPackedPosition(
      actor,3|(4<<8),0,0,host
    )).toBe(1);
    expect([actor.bytes[6],actor.bytes[7]]).toEqual([3,4]);
    expect(occupancy[1*width+1]).toBe(0xff);
    expect(occupancy[4*width+3]).toBe(4);
    expect(calls).toEqual(['1:1:1:1','3:4:1:1']);
  });

  it('clears and restores animation occupancy through 0x442AE4/0x442ABB',()=>{
    const width=5,height=5;
    const occupancy=new Uint8Array(width*height).fill(0xff);
    const battleRecords=Array.from(
      {length:0x73},()=>({bytes:new Uint8Array(0x24)})
    );
    const actor={bytes:new Uint8Array(0x24)};
    actor.bytes[4]=4;
    actor.bytes[6]=2;
    actor.bytes[7]=2;
    actor.bytes[0x0c]=2;
    occupancy[2*width+2]=4;
    const clearHost={
      battleRecords,occupancy,width
    };
    nativeClearBattleActorOccupancy(actor,clearHost);
    expect(occupancy[2*width+2]).toBe(0xff);

    const draws:string[]=[];
    nativeRestoreBattleActorOccupancy(actor,{
      ...clearHost,
      battleView:()=>({
        bytes:new Uint8Array(0x60),x:0,y:0,width,height,
        cellWidth:240,cellHeight:240
      }),
      drawCells:(x:number,y:number,w:number,h:number)=>
        draws.push(`${x}:${y}:${w}:${h}`)
    });
    expect(occupancy[2*width+2]).toBe(4);
    expect(draws).toEqual(['2:2:1:1']);

    battleRecords[4]!.bytes[0x0c]=3;
    occupancy[2*width+2]=4;
    nativeRestoreBattleActorOccupancy(actor,{
      ...clearHost,
      battleView:()=>({
        bytes:new Uint8Array(0x60),x:0,y:0,width,height,
        cellWidth:240,cellHeight:240
      }),
      drawCells:()=>{}
    });
    expect(occupancy[2*width+2]).toBe(0xff);
  });

  it('accumulates class growth with native level-block boundaries',()=>{
    const table=growthTable();
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0x2b]=1;
    character.bytes[0x2c]=20;
    character.bytes[0x21]=45;
    expect(nativeClassGrowthStat(character,0,table)).toBe(57);

    character.bytes[0x2b]=2;
    character.bytes[0x2c]=30;
    expect(nativeClassGrowthStat(character,0,table)).toBe(90);
    expect(nativeClassGrowthStat(character,5,table)).toBe(150);
  });

  it('returns 0x40721B/0x40724A maximum resources without mutating the character record',()=>{
    const character={bytes:new Uint8Array(0x48)};
    new DataView(character.bytes.buffer).setUint32(0x1c,100,true);
    character.bytes[0x20]=30;
    character.bytes[0x2e]=0;
    character.bytes[0x2f]=1;
    character.bytes[0x31]=1;
    character.bytes[0x32]=1;
    character.bytes[0x34]=0xff;
    const items=[
      {id:0,categoryByte:29,baseValue:20,growthValue:0,
        equipmentEffectCategory:0,secondaryValue:0},
      {id:1,categoryByte:30,baseValue:10,growthValue:0,
        equipmentEffectCategory:0,secondaryValue:0}
    ];
    expect(nativeCharacterMaxHp(character,{items})).toBe(120);
    expect(nativeCharacterMaxMp(character,{items})).toBe(40);
    expect(new DataView(character.bytes.buffer).getUint32(0x1c,true)).toBe(100);
    expect(character.bytes[0x20]).toBe(30);
  });

  it('applies class, level and all seven raw growth writes in native order',()=>{
    const table=growthTable();
    const actor={bytes:new Uint8Array(0x24)};
    const character={bytes:new Uint8Array(0x48)};
    const runtime={bytes:new Uint8Array(8)};
    new DataView(actor.bytes.buffer).setUint32(0,1,true);
    character.bytes[0x2b]=0;
    character.bytes[0x2c]=1;
    for(let attribute=0;attribute<5;attribute++){
      character.bytes[0x21+attribute]=45;
      character.bytes[0x15+attribute]=10;
    }
    character.bytes[0x20]=5;
    const host={
      characterRecord:()=>character,
      runtimeConfig:()=>runtime,
      classGrowthTable:()=>table,
      equipmentItems:()=>[]
    };
    nativeApplyBattleActorClassLevel(actor,1,15,host);
    expect(character.bytes[0x2b]).toBe(1);
    expect(character.bytes[0x2c]).toBe(15);
    expect([...character.bytes.subarray(0x15,0x1a)]).toEqual([55,55,55,55,55]);
    expect(character.bytes[0x1c]).toBe(75);
    expect(character.bytes[0x20]).toBe(20);
  });

  it('uses runtime mode only above unit 0xAD and preserves both class branches',()=>{
    const table=growthTable();
    const actor={bytes:new Uint8Array(0x24)};
    const character={bytes:new Uint8Array(0x48)};
    const runtime={bytes:new Uint8Array(8)};
    new DataView(actor.bytes.buffer).setUint32(0,0xae,true);
    character.bytes[0x2b]=3;
    character.bytes[0x2c]=1;
    runtime.bytes[6]=2;
    const host={
      characterRecord:()=>character,
      runtimeConfig:()=>runtime,
      classGrowthTable:()=>table,
      equipmentItems:()=>[]
    };
    nativeApplyBattleActorClassLevel(actor,0,31,host);
    expect(character.bytes[0x2b]).toBe(5);
    expect(character.bytes[0x2c]).toBe(31);
    nativeConfigSetByte2b(character,3);
    nativeConfigSetByte2c(character,1);
    runtime.bytes[6]=3;
    nativeApplyBattleActorClassLevel(actor,0,15,host);
    expect(character.bytes[0x2b]).toBe(4);
    expect(character.bytes[0x2c]).toBe(15);
  });

  it('expands scenario records into 0/15/35 slots in native call order',()=>{
    const records=Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    for(const record of records)new DataView(record.bytes.buffer).setUint32(0,0xffff,true);
    const writeUnit=(index:number,unitId:number,flags:number):void=>{
      const view=new DataView(records[index]!.bytes.buffer);
      view.setUint32(0,unitId,true);
      records[index]!.bytes[4]=index;
      records[index]!.bytes[5]=index+1;
      view.setUint32(8,flags,true);
      records[index]!.bytes[0x0c]=index+2;
      records[index]!.bytes[0x0e]=index+3;
      records[index]!.bytes[0x0f]=index+4;
      records[index]!.bytes[0x10]=0;
      records[index]!.bytes[0x11]=1;
      view.setUint32(0x14,255,true);
      view.setUint32(0x18,255,true);
      view.setUint32(0x1c,255,true);
      records[index]!.bytes[0x20]=1;
      records[index]!.bytes[0x21]=1;
    };
    writeUnit(0,1,0);
    writeUnit(1,2,2);
    writeUnit(2,3,5);
    const characters=new Map<number,{bytes:Uint8Array}>([
      [1,{bytes:new Uint8Array(0x48)}],
      [2,{bytes:new Uint8Array(0x48)}],
      [3,{bytes:new Uint8Array(0x48)}]
    ]);
    for(const character of characters.values())character.bytes[0x2a]=1;
    // Enemy expansion loads DATA.E5 unconditionally, even when the same
    // character is currently available to the player's party.
    characters.get(3)!.bytes[0x2a]=0;
    for(const character of characters.values()){
      character.bytes[0x2e]=0xff;
      character.bytes[0x31]=0xff;
      character.bytes[0x34]=0xff;
    }
    const battleRecords=Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    const actors=new Map<number,{bytes:Uint8Array}>();
    for(let slot=0;slot<battleRecords.length;slot++){
      actors.set(slot,battleRecords[slot]!);
    }
    const occupancy=new Uint8Array(25).fill(0xff);
    const view={bytes:new Uint8Array(0x60),x:0,y:0,width:5,height:5,
      cellWidth:240,cellHeight:240};
    const calls:string[]=[];
    const host={
      width:5,height:5,occupancy,terrain:new Uint8Array(25),
      movementTable:(()=>{
        const table=new Uint8Array(0x40*0x3c).fill(0xff);
        table[0x1e]=0;
        return table;
      })(),
      battleRecords,
      nativeLoadDataResource41b51e:()=>{calls.push('data');},
      nativeLoadCharacterSlot41b606:(unitId:number)=>{
        calls.push(`load:${unitId}`);
      },
      battleActorRecord:(slot:number)=>actors.get(slot)!,
      characterRecord:(unitId:number)=>characters.get(unitId)!,
      runtimeConfig:()=>({bytes:new Uint8Array(8)}),
      classGrowthTable:()=>growthTable(),
      equipmentItems:()=>[],
      battleView:()=>view,
      renderClassLayer:(_actor:any,offset:number,width:number,height:number)=>{
        calls.push(`class:${offset}:${width}:${height}`);
      },
      drawCells:()=>{},
      showInvalidActorClass:()=>{},
      validateMove:()=>true,
      battlefieldWidth:()=>5,
      battlefieldHeight:()=>5,
      equipmentTables:()=>({
        itemRecord:()=>({bytes:new Uint8Array(0x19)}),
        characterRecord:(unitId:number)=>characters.get(unitId)!,
        classGrowth:()=>0
      }),
      markEquipmentDiscovered:()=>{},
      refreshUnit:()=>{}
    };
    nativeExpandScenarioBattleUnits(records,host);
    expect(calls).toEqual([
      'data',
      'load:2',
      'load:3'
    ]);
    expect(new DataView(battleRecords[15]!.bytes.buffer).getUint32(0,true)).toBe(2);
    expect(new DataView(battleRecords[35]!.bytes.buffer).getUint32(0,true)).toBe(3);
  });

  it('links scenario presentation modes through the native actor table',()=>{
    const battleRecords=Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    const actor=battleRecords[0]!;
    const mirrorSource=battleRecords[1]!;
    new DataView(actor.bytes.buffer).setUint32(0,5,true);
    new DataView(mirrorSource.bytes.buffer).setUint32(0,6,true);
    actor.bytes[0x0c]=2;
    mirrorSource.bytes[0x0c]=2;
    mirrorSource.bytes[4]=1;
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0x2a]=1;
    const host={
      characterRecord:()=>character,
      validateMove:()=>true,
      battlefieldWidth:()=>20,
      battlefieldHeight:()=>20
    };
    actor.bytes[0x0d]=0x80;
    expect(nativeLinkScenarioUnitPresentation(
      5,0,0,0,0,battleRecords,host
    )).toBe(1);
    expect(actor.bytes[0x0d]).toBe(0);
    expect(actor.bytes[0x0e]).toBe(3);
    expect(nativeLinkScenarioUnitPresentation(
      5,3,6,0,0,battleRecords,host
    )).toBe(1);
    expect(actor.bytes[8]).toBe(1);
    expect(nativeLinkScenarioUnitPresentation(
      5,4,0,7,8,battleRecords,host
    )).toBe(1);
    expect([actor.bytes[9],actor.bytes[10],actor.bytes[8]]).toEqual([7,8,255]);
    character.bytes[0x2a]=0;
    expect(nativeLinkScenarioUnitPresentation(
      5,0,0,0,0,battleRecords,host
    )).toBe(0xffffffff);
    expect(nativeLinkScenarioUnitPresentation(
      5,7,0,0,0,battleRecords,host
    )).toBe(0xffffffff);
  });

  it('writes occupancy bytes with the native slot and status normalization',()=>{
    const actor={bytes:new Uint8Array(0x24)};
    actor.bytes[6]=2;
    actor.bytes[7]=3;
    const records=Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    records[4]!.bytes[0x0c]=3;
    const occupancy=new Uint8Array(4*4);
    nativeWriteBattleOccupancy(actor,4,records,occupancy,4);
    expect(occupancy[3*4+2]).toBe(0xff);
    nativeWriteBattleOccupancy(actor,5,records,occupancy,4);
    expect(occupancy[3*4+2]).toBe(5);
  });

  it('finds the native current/neighbour cell and full-map fallback',()=>{
    const width=5,height=5;
    const occupancy=new Uint8Array(width*height).fill(0xff);
    const terrain=new Uint8Array(width*height);
    terrain[2*width+2]=1;
    terrain[0]=0;
    const movementTable=new Uint8Array(0x40*0x3c).fill(0xff);
    movementTable[0x1e]=0;
    movementTable[0x1f]=0xff;
    const host={width,height,occupancy,terrain,movementTable};
    expect(nativeFindBattleActorPlacement((2<<8)|2,0,host)).toEqual({x:2,y:1});
    const isolated=new Uint8Array(width*height).fill(1);
    isolated[0]=0;
    expect(nativeFindBattleActorPlacement((2<<8)|2,0,{
      ...host,terrain:isolated
    })).toEqual({x:0,y:0});
  });

  it('applies status-1 placement and status-2 occupancy clearing in order',()=>{
    const width=5,height=5;
    const occupancy=new Uint8Array(width*height).fill(0xff);
    const terrain=new Uint8Array(width*height);
    const movementTable=new Uint8Array(0x40*0x3c).fill(0xff);
    movementTable[0x1e]=0;
    const actor={bytes:new Uint8Array(0x24)};
    new DataView(actor.bytes.buffer).setUint32(0,7,true);
    actor.bytes[4]=9;
    actor.bytes[6]=1;
    actor.bytes[7]=1;
    actor.bytes[0x0c]=1;
    const battleRecords=Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0x2b]=0;
    const view={bytes:new Uint8Array(0x60),x:0,y:0,width:5,height:5,
      cellWidth:240,cellHeight:240};
    const calls:string[]=[];
    const host={
      width,height,occupancy,terrain,movementTable,battleRecords,
      characterRecord:()=>character,
      battleView:()=>view,
      renderClassLayer:(_actor:any,offset:number,width:number,height:number)=>{
        calls.push(`class:${offset}:${width}:${height}`);
      },
      drawCells:(x:number,y:number,w:number,h:number)=>{
        calls.push(`cells:${x}:${y}:${w}:${h}`);
      },
      validateMove:()=>true,
      battlefieldWidth:()=>width,
      battlefieldHeight:()=>height
    };
    expect(nativeApplyBattleActorPosition(actor,2,2,8,0,host)).toBe(1);
    expect(actor.bytes[0x0c]).toBe(2);
    expect([actor.bytes[6],actor.bytes[7]]).toEqual([2,2]);
    expect(occupancy[2*width+2]).toBe(9);
    expect(calls).toEqual([
      'class:237312:48:96','class:246528:48:48','cells:2:2:1:1'
    ]);

    actor.bytes[0x0c]=2;
    actor.bytes[6]=1;
    actor.bytes[7]=1;
    occupancy[1*width+1]=9;
    expect(nativeApplyBattleActorPosition(actor,3,3,0,0,host)).toBe(1);
    expect(occupancy[1*width+1]).toBe(0xff);
    expect(occupancy[3*width+3]).toBe(9);
  });

  it('initializes a battle actor and advances character byte 27 only when available',()=>{
    const width=5,height=5;
    const occupancy=new Uint8Array(width*height).fill(0xff);
    const terrain=new Uint8Array(width*height);
    const movementTable=new Uint8Array(0x40*0x3c).fill(0xff);
    movementTable[0x1e]=0;
    const actor={bytes:new Uint8Array(0x24)};
    actor.bytes[4]=9;
    const battleRecords=Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    battleRecords[9]!.bytes[0x0c]=2;
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0x27]=4;
    character.bytes[0x1c]=100;
    character.bytes[0x20]=30;
    character.bytes[0x2e]=0xff;
    character.bytes[0x31]=0xff;
    character.bytes[0x34]=0xff;
    const view={bytes:new Uint8Array(0x60),x:0,y:0,width:5,height:5,
      cellWidth:240,cellHeight:240};
    const calls:string[]=[];
    const host={
      width,height,occupancy,terrain,movementTable,battleRecords,
      characterRecord:()=>character,
      battleView:()=>view,
      renderClassLayer:(_actor:any,offset:number,width:number,height:number)=>{
        calls.push(`class:${offset}:${width}:${height}`);
      },
      drawCells:()=>{},
      showInvalidActorClass:()=>{calls.push('invalid');},
      validateMove:()=>true,
      battlefieldWidth:()=>width,
      battlefieldHeight:()=>height,
      runtimeConfig:()=>({bytes:new Uint8Array(8)}),
      classGrowthTable:()=>growthTable(),
      equipmentItems:()=>[]
    };
    nativeInitializeBattleActor(actor,7,8,2,2,host);
    expect(new DataView(actor.bytes.buffer).getUint32(0,true)).toBe(7);
    expect(actor.bytes[0x0c]).toBe(2);
    expect([actor.bytes[6],actor.bytes[7]]).toEqual([2,2]);
    expect(new DataView(actor.bytes.buffer).getUint32(0x10,true)).toBe(100);
    expect(new DataView(actor.bytes.buffer).getUint32(0x14,true)).toBe(30);
    expect([...actor.bytes.subarray(0x18,0x1e)]).toEqual([3,3,3,3,3,3]);
    expect(actor.bytes[0x1e]).toBe(0);
    expect(character.bytes[0x27]).toBe(5);
    expect(calls).toEqual(['class:237312:48:96','class:246528:48:48']);

    character.bytes[0x2a]=1;
    character.bytes[0x27]=9;
    character.bytes[0x28]=9;
    character.bytes[0x29]=9;
    nativeInitializeBattleActor(actor,7,0,2,2,host);
    expect([character.bytes[0x27],character.bytes[0x28],character.bytes[0x29]])
      .toEqual([0,0,0]);
    nativeSetBattleActorRenderMode(actor,5,host);
    expect(calls).toContain('invalid');
  });

  it('restores UNIT_MOV bank and presentation flag through 0x43FE2C',()=>{
    const actor={bytes:new Uint8Array(0x24)};
    const character={bytes:new Uint8Array(0x48)};
    actor.bytes[4]=9;
    actor.bytes[5]=1;
    actor.bytes[0x0d]=8;
    const calls:string[]=[];
    nativeRestoreBattleActorPresentation(actor,{
      characterRecord:()=>character,
      loadUnitMovementResource:index=>calls.push(`resource:${index}`),
      copyUnitMovementBank:(_actor,bank,size)=>calls.push(`bank:${bank}:${size}`),
      renderClassLayer:(_actor,offset,width,height)=>
        calls.push(`render:${offset}:${width}:${height}`)
    });
    expect(calls).toEqual([
      'resource:108','bank:9:25344',
      'render:237312:48:96','render:246528:48:48'
    ]);
    expect(actor.bytes[0x0d]).toBe(8);
  });

  it('scans and filters map actors for 0x459E79/0x45ADE5',()=>{
    const occupancy=new Uint8Array([1,2,0xff,0xff]);
    const state={mapWidth:2,mapHeight:2,occupancy};
    const calls:unknown[][]=[];
    const host={
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='418c90')return 2;
        if(address==='43fc1a'){
          const pointer=args[0] as number;
          const slot=(pointer-0x004b2c50)/0x24;
          return slot===1?1:2;
        }
        if(address==='45f670')return (args[0] as number)===0x004b2c74?10:20;
        return 0;
      }
    };
    nativeApplyMapActorRectangle459e79(
      state,0,0,9,9,4,3,4,5,6,host
    );
    expect(calls.filter(([address])=>address==='459d8b')).toEqual([
      ['459d8b',10,3,4,5,6]
    ]);
    expect(calls.some(([address])=>address==='435884')).toBe(false);

    calls.length=0;
    nativeApplyMapActorRectangle45ade5(
      state,0,0,1,1,6,7,8,host
    );
    expect(calls.filter(([address])=>address==='45aa5c')).toEqual([
      ['45aa5c',10,7,8,1],['45aa5c',20,7,8,1]
    ]);
  });
});
