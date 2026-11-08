import {describe,expect,it} from 'vitest';
import {NativeShopDialogBridge} from
  '../../src/host/nativeShopDialogBridge';

describe('native shop modal dialog bridge',()=>{
  it.each([
    [327,'0x0046CE1C'],
    [329,'0x0046CEA9'],
    [328,'0x0046CF36']
  ] as const)(
    'initializes and destroys resource %i through %s',
    (resourceId,procedure)=>{
      const bridge=new NativeShopDialogBridge(resourceId);
      const opened=bridge.open();
      expect(opened).toMatchObject({
        resourceId,
        procedure,
        initialized:true,
        controllerBound:true,
        closeRequested:false,
        closed:false,
        comboEnabled:true
      });
      expect(opened.messages).toEqual([0x110]);
      expect(opened.nativeCalls).toEqual(
        resourceId===328
          ?[]
          :resourceId===327
            ?['46aeb8','44f960','469c60','46af6e']
            :['46b931','472a30','46b9dc']
      );

      const closed=bridge.close();
      expect(closed).toMatchObject({
        resourceId,
        procedure,
        initialized:true,
        controllerBound:false,
        closeRequested:true,
        closed:true
      });
      expect(closed.messages).toEqual([0x110,0x111,2]);
      if(resourceId===327){
        expect(closed.nativeCalls).toContain('469e77');
      }
    }
  );

  it.each([327,329] as const)(
    'routes the resource %i list notification through the native page switch',
    resourceId=>{
      const bridge=new NativeShopDialogBridge(resourceId);
      bridge.open();
      expect(bridge.notifyPage(4)).toBe(0);
      expect(bridge.snapshot()).toMatchObject({
        page:4,
        messages:[0x110,0x4e]
      });
    }
  );

  it.each([327,329] as const)(
    'routes resource %i list selection through its native child procedure',
    resourceId=>{
      const bridge=new NativeShopDialogBridge(resourceId);
      bridge.open();
      expect(bridge.notifyListSelection(0x5b1,7)).toBe(1);
      expect(bridge.snapshot()).toMatchObject({
        selectedRow:7,
        messages:[0x110,0x4e]
      });
    }
  );

  it('routes shop row authority through the native affordability slot',()=>{
    const item=new Uint8Array(0x19);
    item[0x12]=5;
    const bridge=new NativeShopDialogBridge(327,{
      itemRecordBytes:()=>item
    });
    bridge.setRows([7],499);
    expect(bridge.nativeRowAffordable(0)).toBe(false);
    bridge.setRows([7],500);
    expect(bridge.nativeRowAffordable(0)).toBe(true);
    expect(bridge.nativeRowAffordable(1)).toBe(false);
  });

  it('records the native list-controller virtual callbacks',()=>{
    const bridge=new NativeShopDialogBridge(327);
    bridge.open();
    bridge.notifyListSelection(0x5b1,2);
    bridge.close();
    expect(bridge.snapshot().controllerCallbacks).toEqual([
      {offset:0x28,args:[]},
      {offset:0x28,args:[]},
      {offset:0x30,args:[2]},
      {offset:0x44,args:[]},
      {offset:0x44,args:[]}
    ]);
  });

  it('routes resource 328 child notifications through slot zero',()=>{
    const bridge=new NativeShopDialogBridge(328);
    bridge.open();
    expect(bridge.notifyEquipmentNotification(
      0,{code:-0x65,item:3}
    )).toBe(0);
    expect(bridge.snapshot()).toMatchObject({
      selectedRow:3,
      equipmentSlotCallbacks:[{
        slot:0,args:[0,{code:-0x65,item:3}]
      }]
    });
  });

  it('routes resource 328 captured mouse buttons through slots 8/12',()=>{
    const bridge=new NativeShopDialogBridge(328);
    bridge.open();
    expect(bridge.notifyEquipmentMouseButton(0x202)).toBe(0);
    expect(bridge.notifyEquipmentMouseButton(0x205)).toBe(0);
    expect(bridge.snapshot().equipmentSlotCallbacks).toEqual([
      {slot:8,args:[3]},
      {slot:12,args:[3]}
    ]);
  });

  it('tracks 0x4698DD ComboBox enablement through 0x46AF6E page switches',()=>{
    const bridge=new NativeShopDialogBridge(327);
    bridge.open();
    expect(bridge.snapshot().comboEnabled).toBe(true);
    (bridge as unknown as {
      dialogCall(address:string,...args:unknown[]):number;
    }).dialogCall('46af6e',undefined,1);
    expect(bridge.snapshot().comboEnabled).toBe(false);
    (bridge as unknown as {
      dialogCall(address:string,...args:unknown[]):number;
    }).dialogCall('46af6e',undefined,0);
    expect(bridge.snapshot().comboEnabled).toBe(true);
  });
});
