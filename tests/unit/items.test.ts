import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {decrementNativeConsumable,grantNativeConsumable,NATIVE_ITEM_FULL_MESSAGE,nativeAddItem,nativeClearCommonFlagBits,nativeConsumableByteIndex,nativeConsumableCanGainOne,nativeConsumableCount,nativeConsumableStockCount,nativeCountItemSlots,nativeCountOccupiedItemSlots,nativeDecrementConsumableInventory,nativeEquippedItemActionCode,nativeExperienceItemController,nativeFindItemPoolTriple,nativeFindPackedItemPoolTriple,nativeHasAnyConsumableStock,nativeInitializeCommonRecord,nativeInitializeManualItemAction,nativeItemStateAvailable,nativeManualHpController,nativeManualItemDispatch,nativeManualMpController,nativeItemResale,nativeItemRestoreAmount,nativeItemRestoreWriteback,nativeManualItemEligible,nativeManualRestoreStateResult,nativePromotionItemController,nativeReadCommonRecord,nativeRemoveItem,nativeSelectItemPoolSlot,nativeSelectPackedItemSlot,nativeSetCommonFlagBits,nativeSetConsumableStock,nativeSelectedItemCanResell,nativeSelectedItemCanResellAtStoredLevel,nativeSelectedItemRowEnabled,nativeStatFruitController,nativeStatFruitWriteback,nativeStatusItemWriteback,nativeStatusRemovalController,nativeWriteCommonRecord} from '../../src/native/functions/items';
import {nativeSelectedItemAffordable,nativeSelectedItemAffordableAlt} from '../../src/native/functions/items';
import {
  nativeActorRangeTargetSlots,
  nativeEffectAvailable,nativeEffectClassGroup,nativeEffectEligible,
  nativeEffectAccuracyValues,nativeEffectMagnitude,
  nativeEffectRangeTargetSlots,nativeEffectTargetSlots,
  nativeEffectScore,nativeEffectStatusGroup,nativeEffectTargetEligible,nativeEffectTargetKind,
  nativeEffectTargetTerrainEligible,
  nativeAiEffectTargetScore,nativeEvaluateAiEffects,nativeMultiTargetScore,nativeStrategyResourceWriteback
} from '../../src/native/functions/effects';
import {NativeGameRng} from '../../src/native/functions/rng';

const read=(path:string)=>JSON.parse(readFileSync(path,'utf8'));

const manualHostDefaults={
  beginResource:()=>{},
  endResource:()=>{},
  maximumHp:()=>100,
  maximumMp:()=>100
};

describe('native consumables',()=>{
  it('selects 0x46B742/46B41F/467146 item-list definitions',()=>{
    const item={bytes:new Uint8Array(0x19)};
    item.bytes[0x11]=0;
    item.bytes[0x12]=2;
    const entry={bytes:new Uint8Array(8)};
    entry.bytes[0]=3;
    entry.bytes[2]=2;
    new DataView(entry.bytes.buffer).setUint32(4,1,true);
    const calls:string[]=[];
    const host={
      send:(message:number,wParam:number,state:Int32Array)=>{
        calls.push(`send:${message}:${wParam}:${[...state]}`);
        state[3]=0x1234;
        return state[3]!;
      },
      resolveEntry:(pointer:number)=>{
        calls.push(`entry:${pointer}`);return entry;
      },
      itemRecord:(index:number)=>{
        calls.push(`item:${index}`);return item;
      }
    };
    expect(nativeSelectedItemCanResell(0,host)).toBe(true);
    expect(nativeSelectedItemCanResellAtStoredLevel(0,host)).toBe(true);
    expect(nativeSelectedItemRowEnabled(0,host)).toBe(true);
    expect(calls).toContain('entry:4660');
    expect(calls).toContain('item:3');
    expect(nativeSelectedItemCanResell(-1,host)).toBe(false);
  });

  it('checks 0x468877/468C09 item price against the native account limit',()=>{
    const item={bytes:new Uint8Array(0x19)};
    item.bytes[0x11]=0;
    item.bytes[0x12]=2;
    const entry={bytes:new Uint8Array(8)};
    entry.bytes[0]=3;
    new DataView(entry.bytes.buffer).setUint32(4,1,true);
    let limit=200;
    const host={
      send:(_message:number,_wParam:number,state:Int32Array)=>{
        state[3]=0x1234;return state[3]!;
      },
      resolveEntry:()=>entry,
      itemRecord:()=>item,
      accountLimit:()=>limit
    };
    expect(nativeSelectedItemAffordable(0,host)).toBe(true);
    expect(nativeSelectedItemAffordableAlt(0,host)).toBe(true);
    limit=199;
    expect(nativeSelectedItemAffordable(0,host)).toBe(false);
    expect(nativeSelectedItemAffordable(-1,host)).toBe(false);
  });

  it('selects and fills native item-pool slots through 0x40D79C',()=>{
    const record={bytes:new Uint8Array(0x26b)};
    record.bytes.fill(0xff,0x13);
    const calls:string[]=[];
    const detail={bytes:new Uint8Array(0x6c4)};
    const host={
      createDetail:()=>{
        calls.push('create');return detail;
      },
      initializeDetail:()=>calls.push('initialize'),
      destroyDetail:()=>calls.push('destroy'),
      suspendPresentation:()=>calls.push('suspend'),
      openItemDetail:(_detail:unknown,item:number,second:number,third:number)=>
        calls.push(`open:${item}:${second}:${third}`)
    };
    expect(nativeSelectPackedItemSlot(
      record,5|(6<<8)|(7<<16),host
    )).toBe(0);
    expect([...record.bytes.slice(0x13,0x16)]).toEqual([5,6,7]);
    expect(calls).toEqual(['create','initialize','destroy']);

    record.bytes[0x13]=9;
    calls.length=0;
    expect(nativeSelectItemPoolSlot(
      record,0xff,6,7,host
    )).toBe(1);
    expect([...record.bytes.slice(0x16,0x19)]).toEqual([0xff,0xff,0xff]);
    expect(calls).toEqual(['create','initialize','destroy']);

    record.bytes.fill(0,0x13);
    calls.length=0;
    expect(nativeSelectItemPoolSlot(
      record,12,2,3,host
    )).toBe(200);
    expect(calls).toEqual([
      'create','initialize','suspend',
      'open:12:2:3','destroy'
    ]);
  });

  it('finds and counts item-pool triples with signed char results',()=>{
    const record={bytes:new Uint8Array(0x26b)};
    record.bytes.fill(0xff,0x13);
    record.bytes.set([5,6,7],0x13);
    record.bytes.set([5,8,9],0x16);
    record.bytes.set([5,6,7],0x19);
    expect(nativeFindItemPoolTriple(record,5,6,7)).toBe(0);
    expect(nativeFindPackedItemPoolTriple(
      record,5|(6<<8)|(7<<16)
    )).toBe(0);
    expect(nativeFindItemPoolTriple(record,7,6,5)).toBe(200);
    expect(nativeCountOccupiedItemSlots(record)).toBe(3);
    expect(nativeCountItemSlots(record,5)).toBe(3);
    record.bytes.fill(5,0x13,0x13+200*3);
    expect(nativeCountOccupiedItemSlots(record)).toBe(-56);
    expect(nativeCountItemSlots(record,5)).toBe(-56);
  });

  it('maps 0x40D51B equipped items and clears the slot first',()=>{
    const record={bytes:new Uint8Array(0x26b)};
    record.bytes.fill(0xff,0x13);
    record.bytes.set([12,3,1],0x13);
    const item={bytes:new Uint8Array(0x19)};
    item.bytes[0x11]=0;
    expect(nativeEquippedItemActionCode(record,0,{
      itemRecord:()=>item
    })).toBe(0x67);
    expect([...record.bytes.slice(0x13,0x16)]).toEqual([0xff,0xff,0xff]);
    const expected=new Map([
      [0,0x67],[2,0x62],[8,0x62],[4,0x66],[6,0x66],
      [10,0x63],[12,0x63],[14,0x64],[16,0x65]
    ]);
    for(const [value,code] of expected){
      record.bytes.set([12,3,1],0x13);
      item.bytes[0x11]=value;
      expect(nativeEquippedItemActionCode(record,0,{
        itemRecord:()=>item
      })).toBe(code);
    }
    record.bytes.set([12,3,1],0x13);
    item.bytes[0x11]=4;
    expect(nativeEquippedItemActionCode(record,0,{
      itemRecord:()=>item
    })).toBe(0x66);
    record.bytes.set([12,2,1],0x13);
    expect(nativeEquippedItemActionCode(record,0,{
      itemRecord:()=>item
    })).toBe(0xff);
    record.bytes.set([12,3,1],0x13);
    item.bytes[0x11]=3;
    expect(nativeEquippedItemActionCode(record,0,{
      itemRecord:()=>item
    })).toBe(0xff);
  });

  it('preserves item-state, stock-any, gain and common-flag predicates',()=>{
    const record={bytes:new Uint8Array(0x2a8)};
    expect(nativeItemStateAvailable(record,{
      itemStateCode:()=>0xc8
    })).toBe(false);
    expect(nativeItemStateAvailable(record,{
      itemStateCode:()=>0xc7
    })).toBe(true);
    expect(nativeHasAnyConsumableStock(record)).toBe(false);
    record.bytes[0x26b+3]=2;
    expect(nativeHasAnyConsumableStock(record)).toBe(true);
    record.bytes[0x26b+3]=98;
    expect(nativeConsumableCanGainOne(record,90)).toBe(true);
    record.bytes[0x26b+3]=99;
    expect(nativeConsumableCanGainOne(record,90)).toBe(false);
    record.bytes[0]=0x10;record.bytes[1]=0x20;
    nativeSetCommonFlagBits(record,0x0084);
    expect([record.bytes[0],record.bytes[1]]).toEqual([0x94,0x20]);
    nativeClearCommonFlagBits(record,0x0014);
    expect([record.bytes[0],record.bytes[1]]).toEqual([0x80,0x20]);
  });

  it('initializes the native common record and movement configuration',()=>{
    const record={bytes:new Uint8Array(0x2a8)};
    nativeInitializeCommonRecord(record);
    expect([...record.bytes.slice(0,0x13)]).toEqual([
      0,0xf8,1,0,0xff,0,0,0,1,0,0,0,0,0,0,0,1,0,0
    ]);
    expect([...record.bytes.slice(0x13,0x19)]).toEqual(Array(6).fill(0xff));
    expect([...record.bytes.slice(0x26b,0x26b+17)]).toEqual(Array(17).fill(0));
    expect([...record.bytes.slice(0x280,0x294)]).toEqual(Array(20).fill(0xff));
    expect([...record.bytes.slice(0x294,0x2a8)]).toEqual(Array(20).fill(0xff));
    expect(record.bytes[0x27c]).toBe(1);
    expect(record.bytes[8]).toBe(1);
  });

  it('loads the common record and reads stock through the native byte index',()=>{
    const input=readFileSync('public/assets/native-extracted/runtime-game/Sv08d.e5s');
    const source=input.subarray(0x32,0x32+654);
    const record={bytes:new Uint8Array(0x2a8)};
    expect(nativeReadCommonRecord(record,source)).toBe(654);
    const stock=record.bytes.subarray(0x26b,0x26b+17);
    expect([...stock]).toEqual([22,8,5,1,0,5,4,5,1,0,13,0,5,2,4,4,0]);
    expect(nativeConsumableByteIndex(0)).toBe(255);
    expect(nativeConsumableByteIndex(86)).toBe(255);
    expect(nativeConsumableByteIndex(87)).toBe(0);
    expect(nativeConsumableByteIndex(103)).toBe(16);
    expect(nativeConsumableStockCount([...stock],87)).toBe(22);
    expect(nativeConsumableStockCount([...stock],97)).toBe(13);
    expect(()=>nativeConsumableStockCount([...stock],104)).toThrow(/stock index 17/);
    const serialized=new Uint8Array(654);
    expect(nativeWriteCommonRecord(record,serialized)).toBe(654);
    expect(serialized).toEqual(new Uint8Array(source));
    nativeSetConsumableStock(record,87,1);
    nativeSetConsumableStock(record,86,255);
    expect(record.bytes[0x26b]).toBe(1);
    expect(record.bytes[0x26b+1]).toBe(8);
  });

  it('initializes manual item actions and decrements inventory in native layout',()=>{
    const action={bytes:new Uint8Array(0x1000)};
    nativeInitializeManualItemAction(action,100,4,{categoryByte:63},()=>17);
    const view=new DataView(action.bytes.buffer);
    expect([...action.bytes.slice(0,3)]).toEqual([100,63,4]);
    expect(view.getUint32(0x14,true)).toBe(0x004a1140+100*0x19);
    expect(view.getUint32(4,true)).toBe(0x004b2c50+4*0x24);
    expect(view.getUint32(0x0c,true)).toBe(0x004a1b68+17*0x48);
    expect(action.bytes[0x18]).toBe(1);
    const common={bytes:new Uint8Array(0x2a8)};
    common.bytes[0x26b+nativeConsumableByteIndex(100)]=2;
    expect(nativeDecrementConsumableInventory(common,100)).toBe(true);
    expect(common.bytes[0x26b+nativeConsumableByteIndex(100)]).toBe(1);
    expect(nativeDecrementConsumableInventory(common,86)).toBe(false);
    expect(nativeDecrementConsumableInventory(common,101)).toBe(false);
  });

  it('runs HP and MP manual restoration controllers in native order',()=>{
    const action={bytes:new Uint8Array(0x40)};
    action.bytes[0]=100;action.bytes[2]=4;action.bytes[0x18]=1;
    new DataView(action.bytes.buffer).setUint32(4,0x004b2c50+4*0x24,true);
    new DataView(action.bytes.buffer).setUint32(0x0c,0x004a1b68+2*0x48,true);
    const calls:string[]=[];
    const host={...manualHostDefaults,call:(address:string,...args:number[])=>{
      calls.push(`${address}:${args.join(',')}`);
      if(address==='41c4e9')return 1;
      if(address==='45533d')return 4;
      if(address==='45f670')return 7;
      if(address==='43c42e')return 0x1234;
      if(address==='403360')return 0x0908;
      if(address==='472c90')return 10;
      if(address==='472840')return 20;
      return 0;
    }};
    nativeManualHpController(action,true,host);
    expect(action.bytes[3]).toBe(4);
    expect(new DataView(action.bytes.buffer).getUint32(8,true)).toBe(0x004b2c50+4*0x24);
    expect(new DataView(action.bytes.buffer).getUint32(0x10,true)).toBe(0x004a1b68+2*0x48);
    expect(action.bytes[0x19]).toBe(8);
    expect(action.bytes[0x1a]).toBe(9);
    expect(new DataView(action.bytes.buffer).getUint32(0x1c,true)).toBe(1);
    expect(calls).toEqual([
      '41c4e9:100,4,0','43c42e:4,100','41c762:100,4294967295',
      '403360:4','455123:4932176,8,9,4',
      '450984:4,4,4294962636,0,0,0,0,1',
      '472c90:4','43f6cd:4,0,4670'
    ]);
    calls.length=0;
    action.bytes.fill(0,3,4);
    action.bytes.fill(0,8,0x18);
    nativeManualMpController(action,host);
    expect(new DataView(action.bytes.buffer).getUint32(8,true)).toBe(0x004b2c50+4*0x24);
    expect(new DataView(action.bytes.buffer).getUint32(0x10,true)).toBe(0);
    expect(new DataView(action.bytes.buffer).getUint32(0x1c,true)).toBe(1);
    expect(calls).toEqual([
      '45533d:4932176,4,1,4,100','41c4e9:100,4,0','43c42e:4,100',
      '41c762:100,4294967295','403360:4',
      '455123:4932176,8,9,4',
      '450984:4,4,0,4294967244,0,0,0,1',
      '472840:4','43f70e:4,0,72'
    ]);
  });

  it('routes the native dispatcher through controller success, stock and refresh',()=>{
    const action={bytes:new Uint8Array(0x40)};
    const common={bytes:new Uint8Array(0x2a8)};
    common.bytes[0x26b]=2;
    const calls:string[]=[];
    const host={
      ...manualHostDefaults,
      categoryForItem:(itemId:number)=>itemId===87?63:66,
      unitIdAtSlot:()=>7,
      call:(address:string,...args:number[]):number=>{
        calls.push(`${address}:${args.join(',')}`);
        if(address==='45533d')return 4;
        if(address==='45f670')return 7;
        if(address==='41c4e9')return 1;
        if(address==='43c42e')return 30;
        if(address==='403360')return 0x0908;
        if(address==='472c90')return 70;
        return 0;
      }
    };
    expect(nativeManualItemDispatch(action,87,4,0,0,host,common)).toBe(1);
    expect(common.bytes[0x26b]).toBe(1);
    expect(action.bytes[1]).toBe(63);
    expect(calls).toContain('479a01:7');

    calls.length=0;
    common.bytes[0x26b+5]=1;
    const cancelled={bytes:new Uint8Array(0x40)};
    host.call=(address:string,...args:number[])=>{
      calls.push(`${address}:${args.join(',')}`);
      if(address==='45533d')return 255;
      if(address==='45f670')return 7;
      return 0;
    };
    expect(nativeManualItemDispatch(cancelled,92,4,1,0,host,common)).toBe(0);
    expect(common.bytes[0x26b+5]).toBe(1);
    expect(calls).toEqual(['45533d:4932176,4,1,4,92']);
  });

  it('binds an externally selected HP target and preserves cancellation',()=>{
    const action={bytes:new Uint8Array(0x40)};
    action.bytes[0]=100;action.bytes[2]=4;action.bytes[0x18]=1;
    const calls:string[]=[];
    let selected=9;
    const host={...manualHostDefaults,call:(address:string,...args:number[]):number=>{
      calls.push(`${address}:${args.join(',')}`);
      if(address==='45533d')return selected;
      if(address==='45f670')return 7;
      return address==='41c4e9'?1:0;
    }};
    nativeManualHpController(action,false,host);
    expect(action.bytes[3]).toBe(9);
    expect(new DataView(action.bytes.buffer).getUint32(8,true)).toBe(0x004b2c50+9*0x24);
    expect(new DataView(action.bytes.buffer).getUint32(0x10,true)).toBe(0x004a1b68+7*0x48);
    calls.length=0;
    selected=255;
    action.bytes[3]=1;
    nativeManualHpController(action,false,host);
    expect(action.bytes[3]).toBe(255);
    expect(calls).toEqual(['45533d:4932176,4,1,4,100']);
  });

  it('maps effect class and target-kind boundaries',()=>{
    expect(nativeEffectClassGroup(0x26)).toBe(0);
    expect(nativeEffectClassGroup(0x27)).toBe(1);
    expect(nativeEffectClassGroup(0x3f)).toBe(1);
    expect(nativeEffectClassGroup(0x40)).toBe(0);
    expect(nativeEffectClassGroup(0x43)).toBe(0);
    expect(nativeEffectClassGroup(0x44)).toBe(1);
    expect(nativeEffectTargetKind(0,0)).toBe(0);
    expect(nativeEffectTargetKind(0x26,1)).toBe(1);
    expect(nativeEffectTargetKind(0x27,1)).toBe(2);
    expect(nativeEffectTargetKind(0x39,1)).toBe(2);
    expect(nativeEffectTargetKind(0x3a,1)).toBe(1);
  });

  it('preserves native effect target-list relation and origin branches',()=>{
    const occupants=[
      {slot:0,x:5,y:5,hp:10},{slot:35,x:4,y:5,hp:10},
      {slot:3,x:6,y:5,hp:10},{slot:36,x:5,y:4,hp:0}
    ];
    const targetSlots={actorSlot:0,origin:{x:5,y:5},shape:1,
      occupants,width:20,height:20};
    expect(nativeEffectTargetSlots({...targetSlots,targetKind:0})).toEqual([]);
    expect(nativeEffectTargetSlots({...targetSlots,targetKind:1})).toEqual([35]);
    expect(nativeEffectTargetSlots({...targetSlots,targetKind:2})).toEqual([3]);
    expect(nativeEffectTargetSlots({...targetSlots,origin:{x:7,y:7},targetKind:0}))
      .toEqual([0]);
    const occupancy=Uint8Array.from({length:400},()=>0xff);
    expect(nativeEffectTargetSlots({
      ...targetSlots,targetKind:0,occupancy
    })).toEqual([0]);
    occupancy[5*20+5]=0x80;
    expect(nativeEffectTargetSlots({
      ...targetSlots,targetKind:0,occupancy
    })).toEqual([0]);
    occupancy[5*20+5]=35;
    expect(nativeEffectTargetSlots({
      ...targetSlots,targetKind:0,occupancy
    })).toEqual([]);
    const adapterOccupants=[
      {slot:35,x:5,y:5,hp:10},{slot:36,x:6,y:5,hp:10},{slot:3,x:4,y:5,hp:10}
    ];
    expect(nativeActorRangeTargetSlots({actorSlot:0,targetSlot:35,shape:1,
      relation:0,occupants:adapterOccupants,width:20,height:20})).toEqual([36]);
    expect(nativeEffectRangeTargetSlots({actorSlot:0,targetSlot:35,shape:0,
      targetKind:0,occupants,width:20,height:20})).toEqual([35]);
    const rangeOccupants=[
      {slot:0,x:7,y:5,hp:10},{slot:35,x:5,y:5,hp:10},{slot:36,x:6,y:5,hp:10}
    ];
    expect(nativeEffectRangeTargetSlots({actorSlot:0,targetSlot:35,shape:1,
      targetKind:1,occupants:rangeOccupants,width:20,height:20})).toEqual([36]);
  });

  it('preserves the 0x4391DC normal and dynamic effect score paths',()=>{
    const occupants=[
      {slot:0,x:5,y:5,hp:10},{slot:35,x:4,y:5,hp:10},{slot:3,x:6,y:5,hp:10}
    ];
    const normal=nativeEvaluateAiEffects({
      actorSlot:0,actorTargetSlot:35,origin:{x:5,y:5},occupants,width:20,height:20,
      effects:[{effectId:0,targetShape:0,effectShape:0}],
      scoreTarget:(_effect,slot)=>slot===35?10:5
    });
    expect(normal).toEqual({score:20,target:35,effectKind:0});

    const clamped=nativeEvaluateAiEffects({
      actorSlot:0,actorTargetSlot:35,origin:{x:7,y:7},occupants,width:20,height:20,
      effects:[{effectId:0,targetShape:255,effectShape:0}],
      scoreTarget:()=>300
    });
    expect(clamped).toEqual({score:255,target:255,effectKind:0});

    const dynamic=nativeEvaluateAiEffects({
      actorSlot:0,actorTargetSlot:35,origin:{x:5,y:5},occupants,width:20,height:20,
      effects:[{effectId:0,targetShape:255,effectShape:1}],
      scoreTarget:(_effect,slot)=>slot===35?10:0
    });
    expect(dynamic).toEqual({score:20,target:255,effectKind:0});

    const sameSide=nativeEvaluateAiEffects({
      actorSlot:0,actorTargetSlot:255,origin:{x:5,y:5},
      occupants:[
        {slot:3,x:4,y:5,hp:10},
        {slot:35,x:6,y:5,hp:10}
      ],
      width:20,height:20,
      effects:[{effectId:39,targetShape:0,effectShape:0}],
      scoreTarget:(_effect,slot)=>slot===3?5:1
    });
    expect(sameSide).toEqual({score:5,target:3,effectKind:39});

    const multipleTargets=nativeEvaluateAiEffects({
      actorSlot:0,actorTargetSlot:255,origin:{x:5,y:5},
      occupants:[
        {slot:0,x:5,y:5,hp:10},
        {slot:35,x:4,y:5,hp:10},
        {slot:36,x:6,y:5,hp:10}
      ],width:20,height:20,
      effects:[{effectId:10,targetShape:13,effectShape:0}],
      scoreTarget:(_effect,slot)=>slot===35?20:slot===36?10:0
    });
    expect(multipleTargets).toEqual({score:20,target:35,effectKind:10});

    const nativeAggregation=read(
      'analysis/native-ai-effect-aggregation.json'
    );
    expect(nativeAggregation.normal).toMatchObject({
      score:10,calls:2,selectedTarget:1,selectedEffect:10
    });
  });

  it('matches all 1728 native strategy HP/MP resource writes',()=>{
    const evidence=read('docs/reverse-engineering/native-strategy-resource-matrix.json');
    for(const row of evidence.rows){
      expect(nativeStrategyResourceWriteback({
        success:row.success,effectId:row.effect,currentHp:80,maxHp:100,
        currentMp:row.current,maxMp:50,cost:row.cost,
        divisor:row.divisor??undefined,magnitude:row.magnitude
      }),JSON.stringify(row)).toEqual(row.expected);
    }
  });

  it('matches all 512 native elemental accuracy rows',()=>{
    const rows=read('data/mappings/native-skill-accuracy-validation.json');
    for(const row of rows){
      expect(nativeEffectAccuracyValues({
        attack:row.attack,defend:row.defend,effectId:row.effect,
        targetStatus:row.status,terrain:row.terrain,bonus:row.bonus,
        reduction:row.reduction
      }),JSON.stringify(row)).toBe(row.expected);
    }
  });

  it('matches all 652 native effect magnitude and live RNG rows',()=>{
    const rows=read('data/rules/native-combat-magnitude-validation.json');
    for(const row of rows){
      const rng=row.live?new NativeGameRng(row.seed):undefined;
      const actual=nativeEffectMagnitude({
        effectId:row.effect,attack:row.attack,defend:row.defend,level:row.level,
        attackTier:row.attack_tier,defendTier:row.defend_tier,targetHp:row.health,
        targetMp:row.resource,targetClassId:row.target_class,terrain:row.terrain
      },rng);
      expect(actual,JSON.stringify(row)).toBe(row.expected);
      if(rng)expect(rng.state,JSON.stringify(row)).toBe(row.expected_seed);
    }
  });

  it('preserves the 0x423EDC(8) pre-draw before effect 38 magnitude',()=>{
    const rng=new NativeGameRng(0);
    expect(rng.bounded(8)).toBe(0);
    const magnitude=nativeEffectMagnitude({
      effectId:38,attack:55,defend:20,level:1,
      attackTier:3,defendTier:3,targetHp:79,targetMp:5,
      targetClassId:40,terrain:0
    },rng);
    expect(magnitude).toBe(48);
    expect(rng.state).toBe(2802067423);
  });

  it('uses the full 0x43B73F chance and skips jitter on a miss',()=>{
    const rng=new NativeGameRng(987654321);
    const magnitude=nativeEffectMagnitude({
      effectId:10,attack:1,defend:100,level:9,
      attackTier:3,defendTier:3,targetHp:182,targetMp:17,
      targetClassId:40,terrain:0,accuracy:0
    },rng);
    expect({magnitude,rngState:rng.state}).toEqual({
      magnitude:0,rngState:3195974038
    });
  });

  it('preserves the complete 0x43BFAA coefficient switch',()=>{
    const magnitude=(effectId:number,terrain=0)=>nativeEffectMagnitude({
      effectId,attack:60,defend:40,level:30,attackTier:3,defendTier:3,
      targetHp:100,targetMp:50,targetClassId:0,terrain
    });
    expect(magnitude(10)).toBe(30);
    expect(magnitude(15,3)).toBe(42);
    expect(magnitude(16,3)).toBe(54);
    expect(magnitude(35)).toBe(30);
    expect(magnitude(38)).toBe(73);
    expect(magnitude(64)).toBe(42);
  });

  it('dispatches effect target eligibility conditions',()=>{
    const input={effectId:0,actorActionMode:0,actorHp:10,actorMaxHp:20,actorMp:5,
      actorMaxMp:10,actorSlot:0,targetSlot:35,targetTerrainMarker:0,targetFlags:0,
      targetHp:10,targetMaxHp:20,targetMp:5,targetMaxMp:10,
      targetStateBytes:{byte18:0,byte19:0,byte1a:0,byte1b:0,byte1c:0,byte1d:0},
      targetClassFiltered:false,targetClassByte5:1,targetNativeState:0,targetMenuByte1e:1};
    expect(nativeEffectTargetEligible(input)).toBe(true);
    expect(nativeEffectTargetEligible({...input,effectId:5,targetTerrainMarker:5})).toBe(false);
    expect(nativeEffectTargetEligible({...input,effectId:5,targetTerrainMarker:13})).toBe(true);
    expect(nativeEffectTargetEligible({...input,effectId:10,targetTerrainMarker:9})).toBe(true);
    expect(nativeEffectTargetEligible({...input,effectId:15,targetTerrainMarker:4})).toBe(true);
    expect(nativeEffectTargetEligible({...input,effectId:20,actorHp:20})).toBe(false);
    expect(nativeEffectTargetEligible({...input,effectId:31,targetFlags:8})).toBe(false);
    expect(nativeEffectTargetEligible({
      ...input,effectId:33,targetFlags:0x10
    })).toBe(false);
    expect(nativeEffectTargetEligible({
      ...input,effectId:33,targetFlags:0
    })).toBe(true);
    expect(nativeEffectTargetEligible({...input,effectId:35,targetFlags:2})).toBe(false);
    expect(nativeEffectTargetEligible({...input,effectId:0x39,targetSlot:0})).toBe(false);
    expect(nativeEffectTargetEligible({
      ...input,effectId:0x39,targetFlags:0,targetClassByte5:1
    })).toBe(false);
    expect(nativeEffectTargetEligible({
      ...input,effectId:0x39,targetFlags:2,targetClassByte5:1
    })).toBe(true);
    expect(nativeEffectTargetEligible({...input,effectId:40,targetHp:20})).toBe(false);
    expect(nativeEffectTargetEligible({...input,effectId:40,targetHp:19})).toBe(true);
    expect(nativeEffectTargetEligible({...input,effectId:44,targetMp:10})).toBe(false);
    expect(nativeEffectTargetEligible({...input,effectId:44,targetMp:9})).toBe(true);
    expect(nativeEffectTargetEligible({...input,effectId:46,targetMenuByte1e:0})).toBe(false);
    expect(nativeEffectTargetEligible({...input,effectId:46,targetMenuByte1e:1})).toBe(true);
    expect(nativeEffectTargetEligible({...input,effectId:49,
      targetStateBytes:{...input.targetStateBytes,byte1b:4}})).toBe(false);
    expect(nativeEffectTargetEligible({...input,effectId:61,
      targetStateBytes:{...input.targetStateBytes,byte18:3}})).toBe(true);
    expect(nativeEffectStatusGroup({effectId:0x1b,
      targetStateBytes:{...input.targetStateBytes,byte18:3,byte1a:7},
      targetClassFiltered:true})).toBe(7);
    const terrainCheck=(effectId:number,terrain:number)=>
      nativeEffectTargetTerrainEligible({
        effectId,targetSlot:0,battleRecords:[{bytes:new Uint8Array(0x24)}],
        width:1,height:1,terrain:[terrain]
      });
    expect(terrainCheck(0,0)).toBe(true);
    expect(terrainCheck(5,13)).toBe(true);
    expect(terrainCheck(15,4)).toBe(true);
    expect(terrainCheck(20,255)).toBe(true);
    expect(nativeEffectTargetTerrainEligible({
      effectId:66,targetSlot:0xff,battleRecords:[],width:1,height:1,terrain:[]
    })).toBe(true);
  });

  it('preserves effect availability and faction grouping gates',()=>{
    const availability={effectId:65,battleModeValue:0,actorHp:10,hasEffectSource:true};
    expect(nativeEffectAvailable(availability)).toBe(true);
    expect(nativeEffectAvailable({...availability,battleModeValue:1})).toBe(false);
    expect(nativeEffectAvailable({...availability,hasEffectSource:false})).toBe(false);
    expect(nativeEffectAvailable({effectId:62,battleModeValue:0,actorHp:2,hasEffectSource:true})).toBe(false);
    const eligibility={...availability,actorSlot:0,targetSlot:35,effectFactionGroup:0,
      available:true,targetEligible:true};
    expect(nativeEffectEligible(eligibility)).toBe(true);
    expect(nativeEffectEligible({...eligibility,effectFactionGroup:1})).toBe(false);
    expect(nativeEffectEligible({...eligibility,targetEligible:false})).toBe(false);
  });

  it('matches native effect score branches and constants',()=>{
    const base={effectId:0,eligible:true,targetUnitId:35,targetHp:50,targetMaxHp:100,
      targetMp:2,targetMaxMp:10,targetMovementType:0,targetNativeState:2,
      targetClassByte2b:0,targetClassFiltered:false,actorHp:50,actorMaxHp:100,actorMp:12,actorMaxMp:20,
      predictedDamage:10,effectAttackValue:40,targetRelation:true,
      multiTargetBonus:0,random4:7,random5:9};
    expect(nativeEffectScore(base)).toBe(10);
    expect(nativeEffectScore({...base,predictedDamage:100})).toBe(0x4c);
    expect(nativeEffectScore({...base,effectId:20,targetHp:30,actorHp:49,predictedDamage:1})).toBe(16);
    expect(nativeEffectScore({...base,effectId:31,targetHp:80,effectAttackValue:35})).toBe(30);
    expect(nativeEffectScore({...base,effectId:37,targetHp:80,targetMovementType:8,effectAttackValue:60})).toBe(22);
    expect(nativeEffectScore({...base,effectId:39,targetHp:30})).toBe(0x32);
    expect(nativeEffectScore({...base,effectId:44,targetMovementType:3,targetClassFiltered:true})).toBe(12);
    expect(nativeEffectScore({...base,effectId:46,targetMovementType:4})).toBe(30);
    expect(nativeEffectScore({...base,effectId:57,targetMovementType:5})).toBe(17);
    let random4Calls=0,random5Calls=0;
    const lazyRandom={
      ...base,effectId:57,
      random4:()=>{random4Calls++;return 7;},
      random5:()=>{random5Calls++;return 9;}
    };
    expect(nativeEffectScore({...lazyRandom,eligible:false})).toBe(0);
    expect([random4Calls,random5Calls]).toEqual([0,0]);
    expect(nativeEffectScore({...lazyRandom,targetMovementType:0})).toBe(15);
    expect([random4Calls,random5Calls]).toEqual([0,0]);
    expect(nativeEffectScore({...lazyRandom,targetMovementType:5})).toBe(17);
    expect([random4Calls,random5Calls]).toEqual([1,0]);
    expect(nativeEffectScore({...lazyRandom,targetMovementType:4})).toBe(9);
    expect([random4Calls,random5Calls]).toEqual([1,1]);
  });

  it('composes effect availability, target and faction gates in native order',()=>{
    const actor={slot:0,unitId:0,hp:50,maxHp:100,mp:20,maxMp:30,
      actionMode:0,movementType:0,classByte2b:0,classByte5:0,menuByte1e:1,classFiltered:false,
      nativeState:0,stateBytes:{byte18:0,byte19:0,byte1a:0,byte1b:0,byte1c:0,byte1d:0}};
    const target={slot:35,unitId:146,hp:50,maxHp:100,mp:5,maxMp:20,
      actionMode:0,movementType:10,classByte2b:30,classByte5:0,menuByte1e:1,classFiltered:false,
      nativeState:0,stateBytes:{byte18:0,byte19:0,byte1a:0,byte1b:0,byte1c:0,byte1d:0}};
    const context={effectId:0,effectRelation:0,battleModeValue:0,hasEffectSource:true,
      actor,target,targetTerrain:0,targetStatusFlags:0,targetRelation:false,
      predictedDamage:10,effectAttackValue:10,multiTargetBonus:0,random4:0,random5:0};
    expect(nativeAiEffectTargetScore(context)).toBe(10);
    expect(nativeAiEffectTargetScore({...context,targetTerrain:255})).toBe(0);
    expect(nativeAiEffectTargetScore({...context,target:{...target,slot:3}})).toBe(0);
  });

  it('evaluates 0x43BFAA only in native damage-score branches',()=>{
    let calls=0;
    const context={
      effectId:9,effectRelation:0,battleModeValue:0,hasEffectSource:true,
      actor:{slot:15,unitId:15,hp:50,maxHp:100,mp:20,maxMp:30,
        actionMode:0,movementType:0,classByte2b:0,classByte5:0,
        menuByte1e:0,classFiltered:false,nativeState:2,
        stateBytes:{byte18:0,byte19:0,byte1a:0,byte1b:0,byte1c:0,byte1d:0}},
      target:{slot:35,unitId:146,hp:50,maxHp:100,mp:20,maxMp:30,
        actionMode:0,movementType:0,classByte2b:0,classByte5:0,
        menuByte1e:0,classFiltered:false,nativeState:2,
        stateBytes:{byte18:0,byte19:0,byte1a:0,byte1b:0,byte1c:0,byte1d:0}},
      targetTerrain:0,targetStatusFlags:0,targetRelation:false,
      predictedDamage:()=>{calls++;return 10;},
      effectAttackValue:0,multiTargetBonus:0,random4:0,random5:0
    };
    expect(nativeAiEffectTargetScore(context)).toBe(0);
    expect(calls).toBe(0);
    expect(nativeAiEffectTargetScore({...context,effectId:10})).toBe(10);
    expect(calls).toBe(1);
  });

  it('matches all 4200 native multi-target score aggregations',()=>{
    const evidence=JSON.parse(readFileSync(
      'tests/fixtures/native-ai-multi-target-score-validation.json','utf8'
    ));
    for(const row of evidence.rows){
      const input=row.input;
      expect(nativeMultiTargetScore({
        targets:input.targets,baseScore:input.base,category:input.category,
        effectId:input.effect,predictedDamage:input.damage,
        targetCurrentHp:input.hp,targetMaxHp:100,targetState:input.state,
        targetFlags:input.flags,eligibleMask:input.eligible,actorIdentity:1
      }),JSON.stringify(input)).toBe(row.expected);
    }
  });

  it('reads multi-target state, HP and damage per native slot',()=>{
    const stats=new Map([
      [1,{currentHp:10,maxHp:100,state18:3,state19:5,flags1e:0}],
      [2,{currentHp:10,maxHp:100,state18:4,state19:0,flags1e:1}]
    ]);
    const score=nativeMultiTargetScore({
      targets:[1,2,1],baseScore:0,category:2,effectId:0,predictedDamage:0,
      targetCurrentHp:100,targetMaxHp:100,targetState:9,targetFlags:0,
      eligibleMask:3,actorIdentity:255,
      statsForSlot:slot=>stats.get(slot)!
    });
    expect(score).toBe(6);
    expect(nativeMultiTargetScore({
      targets:[1,2],baseScore:0,category:0,effectId:0xff,predictedDamage:0,
      targetCurrentHp:100,targetMaxHp:100,targetState:0,targetFlags:0,
      eligibleMask:3,actorIdentity:255,
      statsForSlot:slot=>stats.get(slot)!,
      predictedDamageForSlot:slot=>slot===1?10:3
    })).toBe(10);
  });

  it('matches 1280 inventory query/decrement and 918 grant boundaries',()=>{
    const inventory=read('docs/reverse-engineering/native-consumable-inventory.json');
    for(const row of inventory.rows){
      const stock=Array(169).fill(0);if(row.id>=87)stock[row.id-87]=row.count;
      expect(nativeConsumableCount(stock,row.id)).toBe(row.before);
      expect(nativeConsumableCount(decrementNativeConsumable(stock,row.id),row.id)).toBe(row.after);
    }
    const grants=read('docs/reverse-engineering/native-consumable-grant.json');
    for(const row of grants.rows){
      const stock=Array(17).fill(0);stock[row.id-87]=row.count;
      const result=grantNativeConsumable(stock,row.id,row.initialMoney,row.price);
      expect({stock:result.stock[row.id-87],money:result.money,returned:result.returned})
        .toEqual({stock:row.stock,money:row.money,returned:row.returned});
    }
  });

  it('matches restoration helper and HP/MP writeback matrices',()=>{
    const amounts=read('docs/reverse-engineering/native-item-restore-amount.json');
    for(const row of amounts.rows)expect(nativeItemRestoreAmount(row.category,row.value,row.current,row.maximum)).toBe(row.amount);
    const controller=read('docs/reverse-engineering/native-item-restore-controller.json');
    for(const row of controller.rows){
      expect(nativeItemRestoreWriteback(row.category,row.value,{hp:row.current,maxHp:row.maximum,mp:row.current,maxMp:row.maximum}))
        .toEqual({hp:row.hp,mp:row.mp});
    }
  });

  it('matches resale and manual restoration inventory timing',()=>{
    const resale=read('docs/reverse-engineering/native-item-resale.json');
    const prices=read('data/rules/native-item-prices.json');
    for(const row of resale.rows)expect(nativeItemResale(prices[row.id],row.level)).toBe(row.value);
    const dispatch=read('docs/reverse-engineering/native-manual-item-dispatch-inventory.json');
    for(const row of dispatch.rows){
      const result=nativeManualRestoreStateResult({category:row.category,itemId:87,value:30,targetSelected:row.target!==255,
        presentationCompleted:row.success,freeUse:row.free!==0,stock:[row.stock],
        target:{hp:50,maxHp:100,mp:50,maxMp:100}});
      expect({hp:result.hp,mp:result.mp,completed:Number(result.completed),stock:result.stock[0]})
        .toEqual({hp:row.hp,mp:row.mp,completed:row.returned,stock:row.finalStock});
    }
  });

  it('runs the real 0x41DC43 dispatcher success and inventory paths',()=>{
    const action={bytes:new Uint8Array(0x40)};
    const common={bytes:new Uint8Array(0x2a8)};
    const calls:string[]=[];
    let eligible=true;
    const host={
      ...manualHostDefaults,
      call:(address:string,...args:number[])=>{
        calls.push(`${address}:${args.join(',')}`);
        if(address==='45533d')return 4;
        if(address==='45f670')return 7;
        if(address==='41c4e9')return eligible?1:0;
        if(address==='43c42e')return 30;
        if(address==='403360')return 0x0506;
        if(address==='472c90')return 50;
        return 0;
      },
      categoryForItem:()=>63,
      unitIdAtSlot:()=>7
    };
    common.bytes[0x26b]=1;
    expect(nativeManualItemDispatch(
      action,87,4,1,0,host,common
    )).toBe(1);
    expect(common.bytes[0x26b]).toBe(0);
    expect(calls.filter(value=>value.startsWith('479a01:'))).toHaveLength(2);

    calls.length=0;
    common.bytes[0x26b]=1;
    expect(nativeManualItemDispatch(
      action,87,4,1,1,host,common
    )).toBe(1);
    expect(common.bytes[0x26b]).toBe(1);

    calls.length=0;
    eligible=false;
    expect(nativeManualItemDispatch(
      action,87,4,1,0,host,common
    )).toBe(0);
    expect(common.bytes[0x26b]).toBe(1);
    expect(calls.some(value=>value.startsWith('479a01:'))).toBe(false);
  });

  it('matches the native 0x57 counter dispatcher oracle',()=>{
    const oracle=read('docs/reverse-engineering/native-counter-item-dispatch.json');
    expect(oracle.total).toBe(320);
    expect(oracle.passed).toBe(320);
    for(const row of oracle.rows){
      const actorHp:Record<number,number>={4:row.current,9:row.current};
      const presentation:number[][]=[];
      const camera:number[][]=[];
      const refresh:number[]=[];
      const action={bytes:new Uint8Array(0x40)};
      const common={bytes:new Uint8Array(0x2a8)};
      common.bytes[0x26b]=row.stock;
      const result=nativeManualItemDispatch(
        action,87,4,row.targetMode,row.freeUse,{
          ...manualHostDefaults,
          call:(address:string,...args:number[])=>{
            if(address==='45533d')return row.selected;
            if(address==='45f670')return 7+(args[0]??0);
            if(address==='41c4e9')return 1;
            if(address==='43c42e'){
              return nativeItemRestoreAmount(
                63,row.value,actorHp[args[0]??4],100
              );
            }
            if(address==='403360'){
              const slot=args[0]??4;
              return (5+slot)|((6+slot)<<8);
            }
            if(address==='455123'){
              camera.push([args[1]??0,args[2]??0]);
              return 0;
            }
            if(address==='450984'){
              presentation.push([
                args[0]??0,args[1]??0,(args[2]??0)|0,args[3]??0,
                args[4]??0,args[5]??0,args[6]??0,args[7]??0
              ]);
              return 0;
            }
            if(address==='472c90')return actorHp[args[0]??4]??0;
            if(address==='43f6cd'){
              actorHp[args[0]??4]=Math.min(100,args[2]??0);
              return actorHp[args[0]??4]!;
            }
            if(address==='479a01'){
              refresh.push(args[0]??0);
              return 0;
            }
            return 0;
          },
          categoryForItem:()=>63,
          unitIdAtSlot:(slot:number)=>7+slot
        },common
      );
      const selected=action.bytes[3];
      expect({
        targetMode:row.targetMode,selected:row.selected,
        freeUse:row.freeUse,stock:row.stock,value:row.value,
        current:row.current,result,actionSelected:selected,
        actionSuccess:new DataView(action.bytes.buffer).getUint32(0x1c,true),
        finalTargetHp:actorHp[9],finalOwnerHp:actorHp[4],
        finalStock:common.bytes[0x26b],presentationFrames:presentation,
        cameraCalls:camera,refreshCalls:refresh,
        observedHp:selected===255?row.current:actorHp[selected]
      }).toEqual({
        targetMode:row.targetMode,selected:row.selected,
        freeUse:row.freeUse,stock:row.stock,value:row.value,
        current:row.current,result:row.result,actionSelected:row.actionSelected,
        actionSuccess:row.actionSuccess,finalTargetHp:row.finalTargetHp,
        finalOwnerHp:row.finalOwnerHp,finalStock:row.finalStock,
        presentationFrames:row.presentationFrames,cameraCalls:row.cameraCalls,
        refreshCalls:row.refreshCalls,observedHp:row.observedHp
      });
    }
  });
});

describe('native status and stat items',()=>{
  it('runs native status removal selection, presentation and flag clear order',()=>{
    const action={bytes:new Uint8Array(0x40)};
    action.bytes[0]=92;action.bytes[1]=65;action.bytes[2]=4;action.bytes[0x18]=1;
    const calls:string[]=[];
    const host={...manualHostDefaults,call:(address:string,...args:number[]):number=>{
      calls.push(`${address}:${args.join(',')}`);
      if(address==='45533d')return 4;
      if(address==='45f670')return 7;
      if(address==='41c4e9')return 1;
      return 0;
    }};
    nativeStatusRemovalController(action,host);
    expect(action.bytes[3]).toBe(4);
    expect(new DataView(action.bytes.buffer).getUint32(0x1c,true)).toBe(1);
    expect(calls).toEqual([
      '45533d:4932176,4,1,4,92','45f670:4','41c4e9:92,4,0',
      '41c762:92,44','418da0:4,8'
    ]);
    calls.length=0;
    host.call=(address:string,...args:number[])=>{
      calls.push(`${address}:${args.join(',')}`);
      return address==='45533d'?255:0;
    };
    nativeStatusRemovalController(action,host);
    expect(calls).toEqual(['45533d:4932176,4,1,4,92']);
  });

  it('runs every native stat-fruit getter, setter and state update branch',()=>{
    const cases=[
      {category:70,setStat:'41dd90',setRank:'41de50',state:0},
      {category:71,setStat:'41de10',setRank:'41ded0',state:2},
      {category:72,setStat:'41ddd0',setRank:'41de90',state:1},
      {category:73,setStat:'45b850',setRank:'41df50',state:3},
      {category:74,setStat:'45b870',setRank:'41df10',state:4}
    ];
    for(const row of cases){
      const action={bytes:new Uint8Array(0x40)};
      action.bytes[0]=98;action.bytes[1]=row.category;action.bytes[2]=4;action.bytes[0x18]=1;
      new DataView(action.bytes.buffer).setUint32(
        0x14,0x004a1140+98*0x19,true
      );
      const calls:string[]=[];
      const host={...manualHostDefaults,call:(address:string,...args:number[])=>{
        calls.push(`${address}:${args.join(',')}`);
        if(address==='45533d')return 4;
        if(address==='45f670')return 7;
        if(address==='41c4e9')return 1;
        if(address==='41dd70'){
          return args[0]===0x004a1140+98*0x19?2:10;
        }
        if(['41de30','41deb0','41de70','41df30','41def0'].includes(address))return 5;
        if(address==='41df90'||address==='41dfb0'||address==='41ddf0'||address==='41ddb0')return 10;
        return 0;
      }};
      nativeStatFruitController(action,host);
      expect(new DataView(action.bytes.buffer).getUint32(0x1c,true)).toBe(1);
      expect(calls).toContain(`${row.setStat}:4,11`);
      expect(calls).toContain(`${row.setRank}:4,6`);
      expect(calls).toContain(`43f98e:4,${row.state},1`);
    }
  });

  it('runs native experience growth before HP and MP refill',()=>{
    const action={bytes:new Uint8Array(0x40)};
    action.bytes[0]=103;action.bytes[1]=75;action.bytes[2]=4;action.bytes[0x18]=1;
    const calls:string[]=[];
    const host={...manualHostDefaults,call:(address:string,...args:number[])=>{
      calls.push(`${address}:${args.join(',')}`);
      if(address==='45533d')return 4;
      if(address==='45f670')return 7;
      if(address==='41c4e9')return 1;
      if(address==='406650')return 99;
      if(address==='41dd70')return 100;
      if(address==='40721b')return 120;
      if(address==='40724a')return 60;
      return 0;
    },maximumHp:()=>120,maximumMp:()=>60};
    nativeExperienceItemController(action,host);
    expect(new DataView(action.bytes.buffer).getUint32(0x1c,true)).toBe(1);
    expect(calls).toEqual([
      '45533d:4932176,4,1,4,103','45f670:4','41c4e9:103,4,0',
      '41c762:103,4294967295','406650:4','41dd70:103',
      '408950:4,199,1','43f6cd:4,103,120',
      '43f70e:4,103,60'
    ]);
  });

  it('runs promotion growth, class replacement and spell scan in native order',()=>{
    const action={bytes:new Uint8Array(0x40)};
    action.bytes[0]=97;action.bytes[1]=76;action.bytes[2]=4;action.bytes[0x18]=1;
    const calls:string[]=[];
    let classId=0;
    const battleView={bytes:new Uint8Array(0x20)};
    const host={
      ...manualHostDefaults,
      battleView:()=>battleView,
      beginResource:()=>{calls.push('begin-resource');},
      endResource:()=>{calls.push('end-resource');},
      maximumHp:()=>120,
      maximumMp:()=>60,
      unitName:()=>Uint8Array.of(0xb2,0xdc,0xb2,0xd9),
      className:()=>Uint8Array.of(0xd6,0xd8,0xb2,0xbd,0xb1,0xf8),
      effectName:()=>Uint8Array.of(0xbb,0xf0,0xb5,0xd8),
      presentFormattedMessage:(format:Uint8Array,mode:number,args:readonly Uint8Array[])=>{
        calls.push(`message:${mode}:${Buffer.from(format).toString('hex')}:${
          args.map(arg=>Buffer.from(arg).toString('hex')).join('|')
        }`);
      },
      call:(address:string,...args:number[]):number=>{
      calls.push(`${address}:${args.join(',')}`);
      if(address==='45533d')return 4;
      if(address==='45f670')return 7;
      if(address==='41c4e9')return 1;
      if(address==='406610'||address==='41df70')return classId;
      if(address==='4095a0')return args[1]===5?5:1;
      if(address==='409500')return 7;
      if(address==='403360')return 0x0205;
      if(address==='43fc48')return 12;
      if(address==='40dff0'){
        classId=args[1]??0;
        return 0;
      }
      if(address==='409580')return args[0]===0&&args[1]===1?5:0;
      if(address==='4065d0')return 15;
      return 0;
      }
    };
    nativePromotionItemController(action,host);
    expect(new DataView(action.bytes.buffer).getUint32(0x1c,true)).toBe(1);
    expect(calls).toContain('41c762:97,4294967295');
    expect(calls).toContain('406e17:4,5,10');
    expect(calls).toContain('406e17:4,6,2');
    expect(calls).toContain('43f6cd:4,0,120');
    expect(calls).toContain('43f70e:4,0,60');
    expect(calls).toContain('45778f:7,11,0,0');
    expect(calls).toContain('40dff0:4,1');
    expect(calls).toContain('47467a:4942256,33,1');
    expect(calls).toContain(`45f710:${0x004af4c0}`);
    expect(calls).toContain('41df70:4');
    expect(calls).toContain(
      'message:2:2573b5c4b1f8d6d6cce1c9fdceaa2573a3a100:b2dcb2d9|d6d8b2bdb1f8'
    );
    expect(calls).toContain(
      'message:2:d1a7bbe1c1cba1b82573a1b9b2dfc2d4a3a100:bbf0b5d8'
    );
    expect(calls).toContain('47fcfd:0,0,2304');
    expect(calls).toContain('4036f9:5,2');
    expect(calls.some(call=>call.startsWith('45137c:240,152,'))).toBe(true);
    expect(calls.some(call=>call.startsWith('44fa1f:'))).toBe(false);
    expect(calls).toContain('begin-resource');
    expect(calls.slice(-3)).toEqual(['43fe2c:4','43fcc9:4','end-resource']);
    expect(calls.indexOf('40dff0:4,1'))
      .toBeLessThan(calls.indexOf(`45f710:${0x004af4c0}`));
  });

  it('matches 13328 eligibility and 2560 status writebacks',()=>{
    for(const row of read('docs/reverse-engineering/native-manual-item-eligibility.json').rows){
      expect(nativeManualItemEligible(row.category,{statusFlags:row.status,classId:row.classId,nativeLevel:row.level},row.mode!==0)).toBe(row.eligible);
    }
    for(const row of read('docs/reverse-engineering/native-status-item-controller.json').rows){
      expect(nativeStatusItemWriteback(row.category,row.status,row.target!==255)).toBe(row.finalStatus);
    }
  });

  it('matches all 1125 stat fruit transitions',()=>{
    const evidence=read('docs/reverse-engineering/native-stat-fruit-controller.json');
    for(const row of evidence.rows){
      expect(nativeStatFruitWriteback(row.category,row.value,Array(5).fill(row.stat),Array(5).fill(row.rank),Array(5).fill(row.state)))
        .toEqual({stats:row.stats,ranks:row.ranks,states:row.states});
    }
  });

  it('inserts items and routes the 0x468448 full-inventory message',()=>{
    const controller={bytes:new Uint8Array(0x10)};
    new DataView(controller.bytes.buffer).setUint32(0xc,0x1234,true);
    const item={bytes:Uint8Array.of(5,0,2,3)};
    const common={bytes:new Uint8Array(0x26b).fill(0xff)};
    const calls:string[]=[];
    const baseHost={
      commonRecord:()=>common,
      classRecord:()=>({bytes:Uint8Array.of(77,0,0,0)}),
      createDetail:()=>({bytes:new Uint8Array()}),
      initializeDetail:()=>calls.push('detail-init'),
      destroyDetail:()=>calls.push('detail-destroy'),
      suspendPresentation:()=>calls.push('suspend'),
      openItemDetail:()=>calls.push('open-detail'),
      legacyDialogMode:()=>true,
      alternateDialogMode:()=>false,
      createController:()=>{throw new Error('unused');},
      createFlashDialog:()=>{throw new Error('unused');},
      renderLines:()=>{},
      runFlash:()=>{},
      destroyFlash:()=>{},
      openNumeric:()=>0,
      showText:(_parent:unknown,text:Uint8Array,first:number,second:number)=>{
        calls.push(`text:${text.length}:${first}:${second}`);
      },
      showFormatted:()=>false
    };
    expect(nativeAddItem(controller,item,baseHost as any)).toBe(0);
    expect([...common.bytes.slice(0x13,0x16)]).toEqual([5,2,3]);
    expect(calls).toEqual(['detail-init','detail-destroy']);

    common.bytes.fill(0);
    calls.length=0;
    expect(nativeAddItem(controller,item,baseHost as any)).toBe(200);
    expect(calls).toEqual([
      `text:${NATIVE_ITEM_FULL_MESSAGE.length}:0:1`
    ]);
  });

  it('removes 0x468CDC item slots only through accepted callbacks',()=>{
    const controller={bytes:new Uint8Array(4)};
    const owner={bytes:new Uint8Array(0x40)};
    const common={bytes:new Uint8Array(0x40).fill(9)};
    owner.bytes.set([5,6,7],0x2e+2*3);
    const calls:string[]=[];
    const host={
      ownerRecord:()=>owner,
      callbackObject:()=>'callback',
      invokeSlot58:(object:unknown,item:Uint8Array)=>{
        calls.push(`${String(object)}:${[...item]}`);
        return calls.length===1?200:199;
      }
    };
    expect(nativeRemoveItem(controller,2,host)).toBe(0);
    expect([...owner.bytes.slice(0x34,0x37)]).toEqual([5,6,7]);
    expect([...common.bytes.slice(0x34,0x37)]).toEqual([9,9,9]);
    expect(nativeRemoveItem(controller,2,host)).toBe(1);
    expect([...owner.bytes.slice(0x34,0x37)]).toEqual([255,0,0]);
    expect([...common.bytes.slice(0x34,0x37)]).toEqual([9,9,9]);
    expect(nativeRemoveItem(controller,2,host)).toBe(1);
    expect(calls).toEqual([
      'callback:5,6,7','callback:5,6,7'
    ]);
  });
});
