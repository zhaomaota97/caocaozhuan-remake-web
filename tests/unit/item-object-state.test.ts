import {expect,it} from 'vitest';
import {
  nativeCancelItemDialog,nativeDestroyActionDialogObject,
  nativeDestroyGlobalItemControl,
  nativeDestroyItemControl,
  nativeDestroyItemDialogObject,nativeDestroyItemOwnerObject,
  nativeDispatchItemObjectCallback,nativeDrawItemBackground,
  nativeDrawItemFrame,nativeDrawItemFrameExtra,
  nativeInitializeItemControl,nativeInitializeItemDialogState,
  nativeInitializeItemControlExtension,nativeInitializeItemDialogObject,
  nativeInitializeItemListControl,nativeInitializeItemListObject,
  nativeInitializeItemListObjectVariant,nativeInitializeItemObjectBase,
  nativeInitializeItemObjectWithControl,nativeInitializeItemStaticControl,
  nativeInitializeActionDialogObject,nativeInitializeStartupMenuDialog,
  nativeInitializeStartupMenuList,nativeDestroyStartupMenuDialog,
  nativeInitializeBattleItemListObject,nativeInitializeBattleObject43e340,
  nativeDestroyBattleObject43e3a0,nativeConstructor475600,
  nativeConstructor475620,nativeConstructor475750,nativeConstructor475770,
  nativeConstructor475810,nativeConstructor475850,
  nativeDestroyFixedMenuControls,nativeInitializeFixedMenuControlChain,
  nativeInitializeFixedMenuControls,nativeConstructor472b40,
  nativeConstructor472940,nativeConstructor473030,nativeConstructor473060,
  nativeDestroyToolbarControl472660,nativeConstructor472e50,
  nativeConstructor472e90,nativeConstructor472ed0,nativeConstructor473010,
  nativeConstructor4730b0,nativeDestroyComposite472b80,
  nativeDestroyComposite4756a0,nativeConstructor4757b0,
  nativeDestroyArray4757f0,nativeDestroyComposite472de0,
  nativeDestroyItemDescriptor472f10,nativeConstructor472ab0,
  nativeConstructor472960,nativeConstructor472cb0,
  nativeDestroyComposite4729c0,nativeConstructor472a50,
  nativeConstructor4728c0,nativeConstructor475700,
  nativeDestroyArray475730,nativeDestroyArray4726a0,
  nativeDestroyComposite472750,nativeDestroyArray472680,
  nativeDestroyComposite4726d0,nativeDestroyItemDescriptor472ef0,
  nativeDestroyItemControl475880,nativeConstructor47b2b0,
  nativeConstructorGlobal47b2b0,nativeConstructAndDestroyGlobal47b2b0,
  nativeConstructor479c45,nativeDestroyComposite472600
} from '../../src/native/functions/itemObjectState';

function dword(bytes:Uint8Array,offset:number):number{
  return new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
    .getUint32(offset,true);
}

it('constructs 0x40E3A0/410/3E0 item objects without duplicating layout',()=>{
  const base={bytes:new Uint8Array(0x20)};
  nativeInitializeItemObjectBase(base);
  expect([0,4,8].map(offset=>dword(base.bytes,offset)))
    .toEqual([0x486590,0,1]);

  const object={bytes:new Uint8Array(0x50)};
  const global={count:0};
  nativeInitializeItemObjectWithControl(object,global);
  expect(dword(object.bytes,0)).toBe(0x4865b8);
  expect(dword(object.bytes,0xc)).toBe(0x4865e0);
  expect([0x18,0x1c,0x20].map(offset=>dword(object.bytes,offset)))
    .toEqual([0,0,0]);
  expect(global.count).toBe(1);

  const control={bytes:new Uint8Array(0x20)};
  nativeInitializeItemControl(control,global);
  expect(dword(control.bytes,0)).toBe(0x4865e0);
  expect(global.count).toBe(2);
  const list={bytes:new Uint8Array(0x20)};
  nativeInitializeItemListControl(list,global);
  expect(dword(list.bytes,0)).toBe(0x486580);
  expect(global.count).toBe(3);
});

it('destroys embedded item control through 0x40E1F0',()=>{
  const record={bytes:new Uint8Array(0x20)};
  new DataView(record.bytes.buffer).setUint32(4,0x1234,true);
  new DataView(record.bytes.buffer).setUint32(8,0x55,true);
  const calls:string[]=[];
  const registry={head:{window:0x55,controller:record}};
  nativeDestroyItemControl(record,{count:1,registry},{
    setVtable:()=>calls.push('vtable'),
    releaseExtra:()=>{},
    destroyExtension:()=>{},
    releaseNode:(node:{window:number})=>calls.push(`remove:${node.window}`),
    setWindowProc:(window:number,procedure:number)=>
      calls.push(`proc:${window}:${procedure}`),
    releaseRegistry:()=>calls.push('registry')
  } as any);
  expect(calls).toEqual(['remove:85','proc:85:4660','registry']);
  expect(dword(record.bytes,4)).toBe(0);
  expect(dword(record.bytes,8)).toBe(0x55);
});

it('initializes 0x40EAB7 dialog fields and ten-byte tail',()=>{
  const record={bytes:new Uint8Array(0x60)};
  record.bytes.fill(0xaa);
  nativeInitializeItemDialogState(record);
  expect([4,8,0xc,0x14,0x20,0x34,0x38,0x3c].map(offset=>dword(record.bytes,offset)))
    .toEqual([0,0,0,0,0,0,0,0]);
  expect(dword(record.bytes,0x10)).toBe(0x9f);
  expect(dword(record.bytes,0x18)).toBe(0x3d8);
  expect(dword(record.bytes,0x1c)).toBe(8);
  expect([record.bytes[0x24],record.bytes[0x25]]).toEqual([0x12,0]);
  expect([...record.bytes.slice(0x40,0x4a)]).toEqual(Array(10).fill(0));
});

it('preserves 0x40E2C0/2F0 callback and cancel side effects',()=>{
  const record={bytes:new Uint8Array(0x10)};
  new DataView(record.bytes.buffer).setUint32(4,0x55,true);
  const calls:string[]=[];
  const host={
    invokeCallback:(offset:number,...values:unknown[])=>
      calls.push(`callback:${offset}:${values.join(',')}`),
    endDialog:(window:number,result:number)=>
      calls.push(`end:${window}:${result}`)
  };
  nativeDispatchItemObjectCallback(record,1,2,3,host);
  nativeCancelItemDialog(record,host);
  expect(calls).toEqual(['callback:4:1,2,3','end:85:255']);
});

it('forwards 0x40E310/340/370 through one system drawing host',()=>{
  const calls:string[]=[];
  const host={
    systemColor:(index:number)=>{calls.push(`color:${index}`);return index;},
    drawBackground:(_context:unknown,_window:unknown,color:number,mode:number)=>
      calls.push(`background:${color}:${mode}`),
    drawFrame:(_context:unknown,_window:unknown,background:number,foreground:number,mode:number)=>
      calls.push(`frame:${background}:${foreground}:${mode}`),
    drawFrameExtra:(_context:unknown,_window:unknown,background:number,foreground:number,mode:number)=>
      calls.push(`extra:${background}:${foreground}:${mode}`),
    drawPanel:()=>{}
  };
  nativeDrawItemBackground('dc','window',host);
  nativeDrawItemFrame('dc','window',host);
  nativeDrawItemFrameExtra('dc','window',host);
  expect(calls).toEqual([
    'color:15','background:15:1',
    'color:8','color:15','frame:15:8:1',
    'color:8','color:15','extra:15:8:1'
  ]);
});

it('constructs the complete 0x40E0B0 item-dialog object hierarchy',()=>{
  const record={bytes:new Uint8Array(0x6c4)};
  const global={count:0};
  const host={
    initializeControlExtension:()=>{}
  } as any;
  nativeInitializeItemDialogObject(record,global,host);
  expect(dword(record.bytes,0)).toBe(0x4864a8);
  expect(dword(record.bytes,0x14)).toBe(0x4864d0);
  expect(dword(record.bytes,0x14+0x40)).toBe(0x486f78);
  expect(dword(record.bytes,0x6a8)).toBe(0x486580);
  expect(global.count).toBe(3);
  expect(dword(record.bytes,0x40)).toBe(0x1000013);
  expect(dword(record.bytes,0x48)).toBe(0x100001e);
});

it('covers 0x40E210/250/463BAD and 472820 standalone constructors',()=>{
  const global={count:0};
  const host={initializeControlExtension:()=>{}} as any;
  const extension={bytes:new Uint8Array(0x30)};
  nativeInitializeItemControlExtension(extension,global);
  expect(dword(extension.bytes,0)).toBe(0x486f78);
  const staticControl={bytes:new Uint8Array(0x60)};
  nativeInitializeItemStaticControl(staticControl,global,host);
  expect(dword(staticControl.bytes,0)).toBe(0x486f20);
  expect(dword(staticControl.bytes,0x40)).toBe(0x486f78);
  const list={bytes:new Uint8Array(0x60)};
  nativeInitializeItemListObjectVariant(list,global,host);
  expect(dword(list.bytes,0)).toBe(0x4864d0);
  expect(dword(list.bytes,0x2c)).toBe(0x1000013);
  const specialized={bytes:new Uint8Array(0x60)};
  nativeInitializeItemListObject(specialized,global,host);
  expect(dword(specialized.bytes,0)).toBe(0x486528);
});

it('preserves the 0x475600/5810/5850 constructor vtable order',()=>{
  const base={bytes:new Uint8Array(0x40)};
  nativeConstructor475600(base);
  expect([0,4,8].map(offset=>dword(base.bytes,offset)))
    .toEqual([0x487410,0,1]);

  const global={count:0};
  const host={initializeControlExtension:()=>{}} as any;
  const staticControl={bytes:new Uint8Array(0x80)};
  nativeConstructor475810(staticControl,global,host);
  expect(dword(staticControl.bytes,0)).toBe(0x487580);
  expect(global.count).toBe(2);

  const derived={bytes:new Uint8Array(0x40)};
  nativeConstructor475850(derived,global);
  expect(dword(derived.bytes,0)).toBe(0x4875e0);
  expect(dword(derived.bytes,8)).toBe(0x486f10);
  expect([0x14,0x18].map(offset=>dword(derived.bytes,offset)))
    .toEqual([0,0]);
  expect(global.count).toBe(3);
});

it('constructs the 0x475620 embedded list hierarchy in native order',()=>{
  const record={bytes:new Uint8Array(0x100)};
  const global={count:0};
  const host={initializeControlExtension:()=>{}} as any;
  nativeConstructor475620(record,global,host);
  expect(dword(record.bytes,0)).toBe(0x487438);
  expect(dword(record.bytes,0xc)).toBe(0x486580);
  expect(dword(record.bytes,0x18)).toBe(0x487488);
  expect(dword(record.bytes,0x68)).toBe(0x4874e8);
  expect(global.count).toBe(5);

  const first={bytes:new Uint8Array(0x80)};
  const second={bytes:new Uint8Array(0x80)};
  nativeConstructor475750(first,{count:0},host);
  nativeConstructor475770(second,{count:0},host);
  expect(dword(first.bytes,0)).toBe(0x487488);
  expect(dword(second.bytes,0)).toBe(0x4874e8);
});

it('preserves native constructor vtables including 0x47B2B0',()=>{
  const global={count:0};
  const host={initializeControlExtension:()=>{}} as any;
  const constructors=[
    [nativeConstructor472b40,0x487090],
    [nativeConstructor47b2b0,0x487678],
    [nativeConstructorGlobal47b2b0,0x487678],
    [nativeConstructor472940,0x486f90],
    [nativeConstructor473030,0x4872e8],
    [nativeConstructor473060,0x487348]
  ] as const;
  for(const [constructor,vtable] of constructors){
    const record={bytes:new Uint8Array(0x80).fill(0xaa)};
    constructor(record,global,host);
    expect(dword(record.bytes,0)).toBe(vtable);
  }
  const reset={bytes:new Uint8Array(0x80).fill(0xaa)};
  nativeConstructor473030(reset,global,host);
  expect(dword(reset.bytes,0x50)).toBe(0);
});

it('constructs and tears down 0x4785D6 global control state',()=>{
  const record={bytes:new Uint8Array(0x60)};
  const global={count:0};
  nativeConstructAndDestroyGlobal47b2b0(
    record,global,{
      initializeControlExtension:()=>{},
      setVtable:()=>{},
      releaseExtra:()=>{},
      destroyExtension:()=>{},
      remove:()=>{},
      setWindowProc:()=>0,
      releaseRegistry:()=>{}
    } as any
  );
  expect(global.count).toBe(0);
  expect(dword(record.bytes,0)).toBe(0x486f00);
});

it('constructs the 0x479C45 toolbar command table',()=>{
  const record={bytes:new Uint8Array(0x60)};
  const toolbar={count:0,values:undefined as Uint32Array|undefined};
  const global={count:0};
  expect(nativeConstructor479c45(
    record,global,toolbar,{
      initializeControlExtension:()=>{},
      release:()=>{}
    } as any
  )).toBe(record);
  expect(dword(record.bytes,0)).toBe(0x487700);
  expect([dword(record.bytes,0x1c),dword(record.bytes,0x54),
    dword(record.bytes,0x58)]).toEqual([0,0,1]);
  expect(toolbar.count).toBe(11);
  expect([...(toolbar.values??[])]).toEqual(
    [0,1,2,3,4,5,6,7,8,9,10]
  );
  expect(global.count).toBe(2);
});

it('destroys a toolbar control through 0x472660',()=>{
  const record={bytes:new Uint8Array(0x60)};
  const global={count:2};
  nativeDestroyToolbarControl472660(record,global,{
    setVtable:()=>{},
    releaseExtra:()=>{},
    destroyExtension:()=>{},
    remove:()=>{},
    setWindowProc:()=>0,
    releaseRegistry:()=>{}
  });
  expect(global.count).toBe(0);
  expect(dword(record.bytes,0)).toBe(0x486f00);
});

it('constructs the 0x472E50/472E90/472ED0 control hierarchy',()=>{
  const global={count:0};
  const embedded={bytes:new Uint8Array(0x60)};
  nativeConstructor472ed0(embedded,global);
  expect(dword(embedded.bytes,0)).toBe(0x487250);
  expect(global.count).toBe(1);

  const middle={bytes:new Uint8Array(0x60)};
  nativeConstructor472e90(middle,global);
  expect(dword(middle.bytes,0)).toBe(0x487220);
  expect(dword(middle.bytes,0xc)).toBe(0x487250);
  expect(dword(middle.bytes,0x38)).toBe(0);

  const outer={bytes:new Uint8Array(0x60)};
  nativeConstructor472e50(outer,global);
  expect(dword(outer.bytes,0)).toBe(0x4871f0);
  expect(dword(outer.bytes,0xc)).toBe(0x487250);
  expect(global.count).toBe(3);
});

it('constructs the 0x473010 and 0x4730B0 list variants',()=>{
  const global={count:0};
  const host={initializeControlExtension:()=>{}} as any;
  const first={bytes:new Uint8Array(0x80).fill(0xaa)};
  const second={bytes:new Uint8Array(0x80).fill(0xaa)};
  nativeConstructor473010(first,global,host);
  nativeConstructor4730b0(second,global,host);
  expect(dword(first.bytes,0)).toBe(0x487288);
  expect(dword(second.bytes,0)).toBe(0x4873a0);
  expect([dword(first.bytes,0x50),dword(second.bytes,0x50)])
    .toEqual([0,0]);
});

it('constructs 0x472AB0 with progress text and copied fields',()=>{
  const record={bytes:new Uint8Array(0x80)};
  const global={count:0};
  const host={
    initializeControlExtension:()=>{},
    initializeBase:()=>{},
    initializeImage:()=>{},
    destroyImage:()=>{},
    destroyBase:()=>{}
  } as any;
  new DataView(record.bytes.buffer).setUint32(0x28,0x11,true);
  new DataView(record.bytes.buffer).setUint32(0x30,0x22,true);
  nativeConstructor472ab0(record,global,host);
  expect(dword(record.bytes,0)).toBe(0x487038);
  expect([dword(record.bytes,0x2c),dword(record.bytes,0x34)])
    .toEqual([0x01000013,0x0100001e]);
  expect(dword(record.bytes,0x54+0x0c)).toBe(0x26);
  expect(global.count).toBe(2);
});

it('constructs the 0x472960 embedded control at +0x2028',()=>{
  const record={bytes:new Uint8Array(0x2040)};
  const global={count:0};
  nativeConstructor472960(record,global,{
    initializeBase:()=>{},
    initializeImage:()=>{},
    destroyImage:()=>{},
    destroyBase:()=>{}
  });
  expect(dword(record.bytes,0)).toBe(0x486fe8);
  expect(dword(record.bytes,0x2028)).toBe(0x486f10);
  expect(global.count).toBe(1);
});

it('constructs the 0x472CB0 nested list/control hierarchy',()=>{
  const record={bytes:new Uint8Array(0xeb0)};
  const global={count:0};
  nativeConstructor472cb0(record,global,{
    initializeControlExtension:()=>{}
  } as any);
  expect([
    dword(record.bytes,0),dword(record.bytes,0x5c),
    dword(record.bytes,0xdb4),dword(record.bytes,0xe8c)
  ]).toEqual([0x4870e8,0x487140,0x487198,0x486580]);
  expect([dword(record.bytes,0x50),dword(record.bytes,0x54)])
    .toEqual([0,0]);
  expect(global.count).toBe(7);
});

it('constructs 0x472A50 around the 0x472AB0 child',()=>{
  const record={bytes:new Uint8Array(0xc0)};
  const global={count:0};
  nativeConstructor472a50(record,global,{
    initializeControlExtension:()=>{},
    initializeBase:()=>{},
    initializeImage:()=>{},
    destroyImage:()=>{},
    destroyBase:()=>{}
  } as any);
  expect([dword(record.bytes,0),dword(record.bytes,0x24)])
    .toEqual([0x487010,0x487038]);
  expect(global.count).toBe(3);
});

it('destroys the 0x472960/0x4729C0 pair at +0x2028',()=>{
  const record={bytes:new Uint8Array(0x2040)};
  const calls:string[]=[];
  const global={count:1};
  nativeDestroyComposite4729c0(record,global,{
    setVtable:()=>{},
    releaseExtra:()=>{},
    destroyExtension:()=>{},
    remove:()=>{},
    setWindowProc:()=>0,
    releaseRegistry:()=>{},
    initializeBase:()=>{},
    initializeImage:()=>{},
    destroyImage:()=>{},
    destroyBase:()=>calls.push('descriptor')
  });
  expect(global.count).toBe(0);
  expect(dword(record.bytes,0x2028)).toBe(0x486f00);
  expect(calls).toEqual(['descriptor']);
});

it('constructs the 0x4728C0 three-child menu object',()=>{
  const record={bytes:new Uint8Array(0x800).fill(0xaa)};
  const global={count:0};
  nativeConstructor4728c0(record,global,{
    initializeControlExtension:()=>{}
  } as any);
  expect([
    dword(record.bytes,0),dword(record.bytes,0xc),
    dword(record.bytes,0x6a0),dword(record.bytes,0x778),
    record.bytes[8]
  ]).toEqual([0,0x4864d0,0x486f90,0x486580,0]);
  expect(global.count).toBe(5);
});

it('preserves the 0x4756A0 and 0x472B80 destruction order',()=>{
  const calls:string[]=[];
  const host={
    setVtable:()=>{},
    releaseExtra:()=>{},
    destroyExtension:()=>{},
    remove:()=>{},
    setWindowProc:()=>0,
    releaseRegistry:()=>{},
    destroyOwnerBase:(node:{bytes:Uint8Array})=>
      calls.push(`owner:${dword(node.bytes,0).toString(16)}`)
  } as any;
  const composite={bytes:new Uint8Array(0xc0)};
  const global={count:5};
  nativeDestroyComposite4756a0(composite,global,host);
  expect(global.count).toBe(0);
  expect([
    dword(composite.bytes,0xc),dword(composite.bytes,0x18),
    dword(composite.bytes,0x68)
  ]).toEqual([0x486f00,0x486f00,0x486f00]);

  const owner={bytes:new Uint8Array(0x80)};
  nativeDestroyComposite472b80(owner,{count:1},host);
  expect(dword(owner.bytes,0x24)).toBe(0x486f00);
  expect(dword(owner.bytes,0xc)).toBe(0x486f00);
  expect(calls).toEqual([]);
});

it('constructs and destroys the 0x4757B0 array at +0x1C',()=>{
  const record={bytes:new Uint8Array(0x40)};
  const calls:string[]=[];
  nativeConstructor4757b0(record,0x1000,{
    initializeRecord:(address,callback)=>
      calls.push(`init:${address.toString(16)}:${callback.toString(16)}`),
    finishConstruction:()=>calls.push('finish-init')
  });
  expect(dword(record.bytes,0)).toBe(0x487548);
  expect(calls).toHaveLength(0x33);
  expect(calls[0]).toBe('init:101c:475850');
  expect(calls[0x31]).toBe('init:1a10:475850');
  expect(calls[0x32]).toBe('finish-init');

  calls.length=0;
  nativeDestroyArray4757f0(0x1000,{
    destroyRecord:(address,callback)=>
      calls.push(`destroy:${address.toString(16)}:${callback.toString(16)}`),
    finishDestruction:()=>calls.push('finish-destroy')
  });
  expect(calls[0]).toBe('destroy:1a10:475880');
  expect(calls[0x31]).toBe('destroy:101c:475880');
  expect(calls[0x32]).toBe('finish-destroy');
});

it('wraps the 0x4757B0 array at outer offset +0x0C',()=>{
  const record={bytes:new Uint8Array(0x80)};
  const calls:string[]=[];
  nativeConstructor475700(record,0x2000,{
    initializeRecord:(address,callback)=>
      calls.push(`init:${address.toString(16)}:${callback.toString(16)}`),
    finishConstruction:()=>calls.push('finish-init')
  });
  expect(dword(record.bytes,0)).toBe(0x487460);
  expect(dword(record.bytes,0xc)).toBe(0x487548);
  expect(calls[0]).toBe('init:2028:475850');
  expect(calls[0x31]).toBe('init:2a1c:475850');

  calls.length=0;
  nativeDestroyArray475730(0x2000,{
    destroyRecord:(address,callback)=>
      calls.push(`destroy:${address.toString(16)}:${callback.toString(16)}`),
    finishDestruction:()=>calls.push('finish-destroy')
  });
  expect(calls[0]).toBe('destroy:2a1c:475880');
  expect(calls[0x31]).toBe('destroy:2028:475880');
});

it('destroys the 0x4726A0 three-element array at +0x90',()=>{
  const calls:string[]=[];
  nativeDestroyArray4726a0(0x3000,{
    destroyRecord:(address,callback)=>
      calls.push(`${address.toString(16)}:${callback.toString(16)}`),
    finishDestruction:()=>calls.push('finish')
  });
  expect(calls).toHaveLength(4);
  expect(calls[0]).toBe('30b8:40e1f0');
  expect(calls[1]).toBe('30a4:40e1f0');
  expect(calls[2]).toBe('3090:40e1f0');
  expect(calls[3]).toBe('finish');
});

it('preserves the 0x472680 array wrapper',()=>{
  const calls:string[]=[];
  nativeDestroyArray472680(0x4000,{
    destroyRecord:(address)=>calls.push(address.toString(16)),
    finishDestruction:()=>calls.push('finish')
  });
  expect(calls).toEqual(['40b8','40a4','4090','finish']);
});

it('preserves the 0x4726D0 nested destruction order',()=>{
  const record={bytes:new Uint8Array(0x2a0)};
  const global={count:8};
  const calls:string[]=[];
  nativeDestroyComposite4726d0(record,0x4000,global,{
    setVtable:()=>{},
    releaseExtra:()=>{},
    destroyExtension:()=>{},
    remove:()=>{},
    setWindowProc:()=>0,
    releaseRegistry:()=>{},
    destroyRecord:(address)=>{
      calls.push(address.toString(16));
      global.count--;
    },
    finishDestruction:()=>calls.push('array-finish')
  });
  expect(global.count).toBe(0);
  expect(calls).toEqual(['4268','4254','4240','array-finish']);
  expect([
    dword(record.bytes,0xc),dword(record.bytes,0xe0),
    dword(record.bytes,0x27c)
  ]).toEqual([0x486f00,0x486f00,0x486f00]);
});

it('preserves 0x472600 array-before-toolbar destruction',()=>{
  const record={bytes:new Uint8Array(0x100)};
  const global={count:2};
  const calls:string[]=[];
  nativeDestroyComposite472600(record,0x4000,global,{
    destroyRecord:(address:number,callback:number)=>
      calls.push(`${address.toString(16)}:${callback.toString(16)}`),
    finishDestruction:()=>calls.push('finish'),
    setVtable:()=>{},
    releaseExtra:()=>{},
    destroyExtension:()=>{},
    remove:()=>{},
    setWindowProc:()=>0,
    releaseRegistry:()=>{}
  });
  expect(calls).toEqual(['4758:40e1f0','4744:40e1f0','4730:40e1f0','finish']);
  expect(global.count).toBe(0);
  expect(dword(record.bytes,8)).toBe(0x486f00);
});

it('preserves the 0x472750 nested destruction order',()=>{
  const record={bytes:new Uint8Array(0x790)};
  const global={count:5};
  nativeDestroyComposite472750(record,global,{
    setVtable:()=>{},
    releaseExtra:()=>{},
    destroyExtension:()=>{},
    remove:()=>{},
    setWindowProc:()=>0,
    releaseRegistry:()=>{}
  });
  expect(global.count).toBe(0);
  expect([
    dword(record.bytes,0xc),dword(record.bytes,0x6a0),
    dword(record.bytes,0x778)
  ]).toEqual([0x486f00,0x486f00,0x486f00]);
});

it('preserves the 0x472DE0 nested destruction order',()=>{
  const record={bytes:new Uint8Array(0xea0)};
  const global={count:7};
  nativeDestroyComposite472de0(record,global,{
    setVtable:()=>{},
    releaseExtra:()=>{},
    destroyExtension:()=>{},
    remove:()=>{},
    setWindowProc:()=>0,
    releaseRegistry:()=>{}
  });
  expect(global.count).toBe(0);
  expect([
    dword(record.bytes,0),dword(record.bytes,0x5c),
    dword(record.bytes,0xdb4),dword(record.bytes,0xe8c)
  ]).toEqual([0x486f00,0x486f00,0x486f00,0x486f00]);
});

it('destroys the 0x472F10 descriptor at +0x0C',()=>{
  const record={bytes:new Uint8Array(0x20)};
  const calls:number[]=[];
  nativeDestroyItemDescriptor472f10(record,{
    initializeBase:()=>{},
    initializeImage:()=>{},
    destroyImage:()=>{},
    destroyBase:value=>calls.push(value.bytes.byteOffset)
  });
  expect(calls).toEqual([0xc]);
});

it('forwards descriptor, +0x20 control and 0x479155 destruction wrappers',()=>{
  const descriptorCalls:number[]=[];
  const descriptor={bytes:new Uint8Array(0x20)};
  nativeDestroyItemDescriptor472ef0(descriptor,{
    initializeBase:()=>{},
    initializeImage:()=>{},
    destroyImage:()=>{},
    destroyBase:value=>descriptorCalls.push(value.bytes.byteOffset)
  });
  expect(descriptorCalls).toEqual([0xc]);

  const control={bytes:new Uint8Array(0x40)};
  const global={count:1};
  nativeDestroyItemControl475880(control,global,{
    setVtable:()=>{},
    releaseExtra:()=>{},
    destroyExtension:()=>{},
    remove:()=>{},
    setWindowProc:()=>0,
    releaseRegistry:()=>{}
  });
  expect(global.count).toBe(0);
  expect(dword(control.bytes,0x20)).toBe(0x486f00);

  const globalControl={count:1};
  nativeDestroyGlobalItemControl(control,globalControl,{
    setVtable:()=>{},
    releaseExtra:()=>{},
    destroyExtension:()=>{},
    remove:()=>{},
    setWindowProc:()=>0,
    releaseRegistry:()=>{}
  });
  expect(globalControl.count).toBe(0);
});

it('preserves fixed menu-control construction and reverse destruction',()=>{
  const records=new Map<number,{bytes:Uint8Array}>([
    [0x4b6cd8,{bytes:new Uint8Array(0x40)}],
    [0x4b6a78,{bytes:new Uint8Array(0x40)}],
    [0x4b74f0,{bytes:new Uint8Array(0x40)}]
  ]);
  const events:string[]=[];
  const global={count:0};
  const lifecycleHost={
    setVtable:()=>{},
    releaseExtra:()=>{},
    destroyExtension:()=>{},
    remove:()=>{},
    setWindowProc:()=>0,
    releaseRegistry:()=>{}
  };
  const host={
    record(address:number){
      events.push(`record:${address.toString(16)}`);
      return records.get(address)!;
    },
    lifecycleGlobal:()=>global,
    lifecycleHost:()=>lifecycleHost
  };
  nativeInitializeFixedMenuControls(host);
  expect(global.count).toBe(3);
  expect([...records.values()].map(record=>dword(record.bytes,0)))
    .toEqual([0x486f10,0x486f10,0x486f10]);
  expect(events).toEqual([
    'record:4b6cd8','record:4b6a78','record:4b74f0'
  ]);

  events.length=0;
  nativeDestroyFixedMenuControls(host);
  expect(global.count).toBe(0);
  expect(events).toEqual([
    'record:4b74f0','record:4b6a78','record:4b6cd8'
  ]);
});

it('registers the fixed-control teardown after construction at 0x476E44',()=>{
  const records=new Map<number,{bytes:Uint8Array}>([
    [0x4b6cd8,{bytes:new Uint8Array(0x40)}],
    [0x4b6a78,{bytes:new Uint8Array(0x40)}],
    [0x4b74f0,{bytes:new Uint8Array(0x40)}]
  ]);
  const calls:string[]=[];
  const host={
    record:(address:number)=>{
      calls.push(`record:${address.toString(16)}`);
      return records.get(address)!;
    },
    lifecycleGlobal:()=>({count:0}),
    lifecycleHost:()=>({
      setVtable:()=>{},
      releaseExtra:()=>{},
      destroyExtension:()=>{},
      remove:()=>{},
      setWindowProc:()=>0,
      releaseRegistry:()=>{}
    }),
    call:(address:string,...args:number[]):number=>{
      calls.push(`call:${address}:${args.join(',')}`);
      return 0;
    },
    appendCallback:(callback:number):boolean=>{
      calls.push(`callback:${callback.toString(16)}`);return true;
    }
  };
  nativeInitializeFixedMenuControlChain(host);
  expect(calls).toEqual([
    'record:4b6cd8','record:4b6a78','record:4b74f0','callback:476e88'
  ]);
});

it('constructs 0x41C260/41C3F0 and destroys only the +0x0C list',()=>{
  const global={count:0};
  const host={initializeControlExtension:()=>{}} as any;
  const main={bytes:new Uint8Array(0x100)};
  nativeInitializeStartupMenuDialog(main,global,host);
  expect(dword(main.bytes,0)).toBe(0x486640);
  expect([4,8].map(offset=>dword(main.bytes,offset))).toEqual([0,1]);
  expect(dword(main.bytes,0xc)).toBe(0x486668);
  expect(dword(main.bytes,0xc+0x40)).toBe(0x486f78);
  expect(dword(main.bytes,0xc+0x28)).toBe(0x1000013);
  expect(dword(main.bytes,0xc+0x2c)).toBe(0x1000013);
  expect(dword(main.bytes,0xc+0x30)).toBe(0x100001e);
  expect(dword(main.bytes,0xc+0x34)).toBe(0x100001e);
  expect(global.count).toBe(2);

  const calls:string[]=[];
  nativeDestroyStartupMenuDialog(main,global,{
    setVtable:(_state:any,address:number)=>
      calls.push(`vtable:${address.toString(16)}`),
    releaseExtra:()=>calls.push('extra'),
    destroyExtension:()=>calls.push('extension'),
    remove:()=>calls.push('remove'),
    setWindowProc:()=>calls.push('proc'),
    releaseRegistry:()=>calls.push('registry')
  });
  expect(calls.slice(0,1)).toEqual(['vtable:486f20']);
  expect(global.count).toBe(0);
});

it('constructs the standalone 0x41C3F0 list without the outer vtable',()=>{
  const global={count:0};
  const list={bytes:new Uint8Array(0x60)};
  nativeInitializeStartupMenuList(
    list,global,{initializeControlExtension:()=>{}} as any
  );
  expect(dword(list.bytes,0)).toBe(0x486668);
  expect(dword(list.bytes,0x2c)).toBe(0x1000013);
  expect(dword(list.bytes,0x34)).toBe(0x100001e);
});

it('constructs the specialized 0x43E410 battle item list object',()=>{
  const global={count:0};
  const record={bytes:new Uint8Array(0x60)};
  nativeInitializeBattleItemListObject(
    record,global,{initializeControlExtension:()=>{}} as any
  );
  expect(dword(record.bytes,0)).toBe(0x486738);
  expect(dword(record.bytes,0x50)).toBe(0);
  expect(dword(record.bytes,0x2c)).toBe(0x1000013);
});

it('constructs and destroys the 0x43E340 composite battle object',()=>{
  const global={count:0};
  const record={bytes:new Uint8Array(0x80)};
  const host={
    initializeControlExtension:()=>{},
    setVtable:()=>{},
    releaseExtra:()=>{},
    destroyExtension:()=>{},
    remove:()=>{},
    setWindowProc:()=>0,
    releaseRegistry:()=>{},
    ownerForWindow:()=>undefined,
    ownerClassName:()=>'',
    resolveChild:()=>undefined,
    releaseChild:()=>{},
    isWindowEnabled:()=>true,
    enableWindow:()=>{},
    isWindow:()=>false,
    lookupMenuController:()=>undefined,
    isModalMenuController:()=>false,
    destroyOwnerBase:()=>{},
    freeOwner:()=>{}
  } as any;
  nativeInitializeBattleObject43e340(record,global,host);
  expect(dword(record.bytes,0)).toBe(0x486710);
  expect(dword(record.bytes,0xc)).toBe(0x4865e0);
  expect(dword(record.bytes,0x24)).toBe(0x486738);
  global.count=3;
  nativeDestroyBattleObject43e3a0(record,global,host);
  expect(global.count).toBe(0);
});

it('destroys aggregate item objects in reverse 0x40E120 order',()=>{
  const record={bytes:new Uint8Array(0x6c4)};
  const global={count:3};
  const calls:string[]=[];
  nativeDestroyItemDialogObject(record,global,{
    setVtable:(state:any,address:number)=>
      calls.push(`vtable:${address.toString(16)}`),
    setWindowProc:()=>0,
    remove:()=>undefined,
    releaseExtra:()=>undefined,
    destroyExtension:()=>undefined,
    releaseRegistry:()=>undefined,
    initializeControlExtension:()=>undefined
  } as any);
  expect(calls).toEqual(['vtable:486f20']);
  expect(global.count).toBe(0);
});

it('routes 0x40E460 owner destruction to the embedded +0x0C object',()=>{
  const record={bytes:new Uint8Array(0x40)};
  new DataView(record.bytes.buffer).setUint32(0xc,0xaa,true);
  const calls:string[]=[];
  nativeDestroyItemOwnerObject(record,{count:1},{
    resolveChild:()=>undefined,
    releaseChild:()=>undefined,
    isWindowEnabled:()=>true,
    removeWindowController:()=>undefined,
    setWindowProc:()=>0
  } as any);
  expect(calls).toEqual([]);
  expect(dword(record.bytes,0xc)).toBe(0x486f00);
});

it('constructs and destroys the 0x45F6B0/720 action-dialog object',()=>{
  const record={bytes:new Uint8Array(0x50)};
  const global={count:0};
  nativeInitializeActionDialogObject(record,global);
  expect(dword(record.bytes,0)).toBe(0x4867c8);
  expect(global.count).toBe(1);
  nativeDestroyActionDialogObject(record,global,{
    resolveChild:()=>undefined,
    releaseChild:()=>undefined,
    isWindowEnabled:()=>true,
    removeWindowController:()=>undefined,
    setWindowProc:()=>0
  } as any);
  expect(global.count).toBe(0);
});
