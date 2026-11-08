import {describe,expect,it} from 'vitest';
import itemCategories from '../../data/rules/item-categories.json';
import classMovement from '../../data/rules/class-movement.json';
import fixture from '../fixtures/native-movement-budget-equipment.json';
import {
  nativeMovementBudget,
  type BudgetActor
} from '../../src/native/functions/budget';
import type {EquipmentSlot,ItemCategory} from '../../src/native/functions/equipment';

interface NativeBudgetRow {
  kind:'original-item'|'synthetic-item';
  itemId?:number;
  slot?:number;
  category?:number;
  value?:number;
  slots?:number[];
  native:number;
}

function actor(slots:EquipmentSlot[]):BudgetActor{
  return {
    classId:fixture.classId,
    statusFlags:fixture.statusFlags,
    movementTier:fixture.movementTier,
    equipmentSlots:slots
  };
}

describe('native movement budget probe',()=>{
  it('uses the actor movement-state byte rather than class base movement',()=>{
    const slots=[{itemId:-1},{itemId:-1},{itemId:-1}];
    const stateOnly={...actor(slots),movementTier:3};
    expect(nativeMovementBudget(stateOnly,itemCategories,classMovement)).toBe(6);
    expect(nativeMovementBudget({...stateOnly,movementTier:4},itemCategories,classMovement)).toBe(8);
  });

  it('matches all 487 captured equipment and synthetic rows',()=>{
    expect(fixture.total).toBe(487);
    expect(fixture.matched).toBe(487);
    const items:ItemCategory[]=itemCategories;
    for(const source of fixture.rows as NativeBudgetRow[]){
      let slots:EquipmentSlot[];
      let tables=items;
      if(source.kind==='original-item'){
        slots=[{itemId:-1},{itemId:-1},{itemId:-1}];
        slots[source.slot!]!.itemId=source.itemId!;
      }else{
        const synthetic:ItemCategory={
          id:0x10000,
          categoryByte:source.category!,
          equipmentEffectCategory:
            source.category===0x20
              ||(source.category!<0x12&&(source.category!&1)!==0)
              ?0x20:0xff,
          baseValue:source.category===0x20?source.value!:0,
          secondaryValue:
            source.category!<0x12&&(source.category!&1)!==0
              ?source.value!:0
        };
        tables=[...items,synthetic];
        slots=[{itemId:-1},{itemId:-1},{itemId:-1}];
        for(const slot of source.slots!)slots[slot]!.itemId=synthetic.id;
      }
      expect(
        nativeMovementBudget(actor(slots),tables,classMovement),
        JSON.stringify(source)
      ).toBe(source.native);
    }
  });
});
