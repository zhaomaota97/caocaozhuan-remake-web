import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {decrementNativeConsumable,grantNativeConsumable,nativeConsumableCount,nativeItemResale,nativeItemRestoreAmount,nativeItemRestoreWriteback,nativeManualItemEligible,nativeManualRestoreDispatch,nativeStatFruitWriteback,nativeStatusItemWriteback} from '../../src/native/functions/items';
import {nativeEffectClassGroup,nativeEffectTargetKind} from '../../src/native/functions/effects';

const read=(path:string)=>JSON.parse(readFileSync(path,'utf8'));

describe('native consumables',()=>{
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
      const result=nativeManualRestoreDispatch({category:row.category,itemId:87,value:30,targetSelected:row.target!==255,
        presentationCompleted:row.success,freeUse:row.free!==0,stock:[row.stock],
        target:{hp:50,maxHp:100,mp:50,maxMp:100}});
      expect({hp:result.hp,mp:result.mp,completed:Number(result.completed),stock:result.stock[0]})
        .toEqual({hp:row.hp,mp:row.mp,completed:row.returned,stock:row.finalStock});
    }
  });
});

describe('native status and stat items',()=>{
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
});
