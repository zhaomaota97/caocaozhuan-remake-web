import {expect,it} from 'vitest';
import {
  nativeResizeMenuList,
  nativeActivateColumnListSelection,nativeCancelMenuListDialog,
  nativeActivateFirstListItem,nativeFindFirstListItemState,nativeFindMenuListItem,
  nativeFindAndRedrawListItem,nativeCompareMenuListValues,
  nativeFormatMenuComparison,nativeDeleteFoundListItem,
  nativeMenuListOwnerEnabled,nativeMenuListOwnerEnabled2c,
  nativeMenuListSelectionEnabled,nativeQueryMenuListItemCount,
  nativeQueryMenuListTopIndex,nativeRefreshColumnList,
  nativeResetMenuListState,
  nativeSendMenuListIndexedMessage,nativeSetToolbarBitmapFromList,
  nativeSetIndexedToolbarBitmap,nativeAddItemToList,
  nativeCompareItemListRows,
  nativeFindActorName,
  nativeBeginMenuListMouseCapture,
  nativeBuildClassToolbarButtons,nativeBuildConsumableToolbarButtons,
  nativeBuildItemToolbarButtons,nativeBuildCharacterToolbarButtons,
  nativeBuildIndexedItemPoolToolbarButtons,nativeBuildItemPoolToolbarButtons
} from '../../src/native/functions/listController';

it('preserves 0x464239 list resize and empty-list reserve',()=>{
  const record={bytes:new Uint8Array(0x50)};
  const data=new DataView(record.bytes.buffer);
  data.setUint32(0x10,0x31,true);
  data.setUint32(0x48,0x32,true);
  data.setUint32(0x4c,20,true);
  const target=new Int32Array(4);
  const calls:string[]=[];
  const host={
    sendMessage:(window:number,message:number,wParam:number,lParam:unknown)=>{
      calls.push(`send:${window}:${message}:${wParam}:${String(lParam)}`);
      return message===0x1004?0:-1;
    },
    endDialog:()=>{},
    isWindow:()=>true,
    clientRect:()=>({left:2,top:3,right:40,bottom:30}),
    listWindow:()=>0x31,
    lock:()=>calls.push('lock'),
    unlock:()=>calls.push('unlock'),
    lockCount:()=>0,
    setLockCount:()=>{},
    sendToolbar:()=>{calls.push('toolbar');return 1;}
  };
  expect(nativeResizeMenuList(record,target,host)).toBe(1);
  expect([...target]).toEqual([2,30,40,50]);
  expect(calls).toEqual(['send:49:4100:0:0']);
});

it('builds 0x466A73 consumable toolbar buttons in native order',()=>{
  const controller={bytes:new Uint8Array(0x14)};
  new DataView(controller.bytes.buffer).setUint32(0x10,0x1234,true);
  const output=new Uint8Array(0x11*8);
  const stock=Array(0x11).fill(0);
  stock[0]=1;
  stock[16]=2;
  const calls:string[]=[];
  expect(nativeBuildConsumableToolbarButtons(
    controller,output,0x1000,stock,{
      sendMessage:()=>7,
      endDialog:()=>{},
      send:(message,wParam,state)=>{
        calls.push(`bitmap:${message}:${wParam}:${state[7]}`);
        return 1;
      },
      classToolbarRecord:()=>({bytes:new Uint8Array(0x40)})
    }
  )).toBe(2);
  expect([...output.slice(0,8)]).toEqual([0x57,0,0,0,1,0,0,0]);
  expect([...output.slice(0x80,0x88)]).toEqual([0x67,16,0,0,1,0,0,0]);
  expect(calls).toEqual(['bitmap:4103:0:4096','bitmap:4103:0:4224']);
});

it('builds 0x466C87 class toolbar buttons from the native type table',()=>{
  const controller={bytes:new Uint8Array(0x14)};
  new DataView(controller.bytes.buffer).setUint32(0x10,0x1234,true);
  const config={bytes:new Uint8Array(8)};
  config.bytes[7]=4;
  const classRecord={bytes:new Uint8Array(0x40).fill(0xff)};
  classRecord.bytes[0x18]=0x12;
  classRecord.bytes[0x19]=0x23;
  const output=new Uint8Array(0x10*8);
  const calls:string[]=[];
  expect(nativeBuildClassToolbarButtons(
    controller,output,0x2000,config,{
      sendMessage:()=>5,
      endDialog:()=>{},
      send:(message,wParam,state)=>{
        calls.push(`bitmap:${message}:${wParam}:${state[7]}`);
        return 1;
      },
      classToolbarRecord:index=>{
        calls.push(`class:${index}`);
        return classRecord;
      }
    }
  )).toBe(2);
  expect([...output.slice(0,16)]).toEqual([
    0x12,0,0,0,1,0,0,0,
    0x23,1,0,0,1,0,0,0
  ]);
  expect(calls).toEqual([
    'class:2','bitmap:4103:0:8192','bitmap:4103:0:8200'
  ]);
});

it('builds and filters 0x466B2D item toolbar buttons',()=>{
  const controller={bytes:new Uint8Array(0x14)};
  new DataView(controller.bytes.buffer).setUint32(0x10,0x1234,true);
  const config={bytes:new Uint8Array(8)};
  config.bytes[7]=4;
  const classRecord={bytes:new Uint8Array(0x40).fill(0xff)};
  classRecord.bytes[8]=0x10;
  const character={bytes:new Uint8Array(0x2c)};
  const tables={
    itemRecord:()=>({bytes:Uint8Array.of(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3)}),
    characterRecord:()=>character,
    classGrowth:()=>5
  };
  const output=new Uint8Array(0x10*8);
  const calls:string[]=[];
  expect(nativeBuildItemToolbarButtons(
    controller,output,0x3000,config,0,true,character,tables,{
      sendMessage:()=>9,
      endDialog:()=>{},
      send:(message,wParam,state)=>{
        calls.push(`bitmap:${message}:${wParam}:${state[7]}`);
        return 1;
      },
      classToolbarRecord:index=>{
        calls.push(`class:${index}`);
        return classRecord;
      }
    }
  )).toBe(1);
  expect([...output.slice(0,8)]).toEqual([0x10,0,1,0,5,0,0,0]);
  expect(calls).toEqual(['class:2','bitmap:4103:0:12288']);
});

it('builds 0x466D5D character equipment toolbar buttons',()=>{
  const controller={bytes:new Uint8Array(0x14)};
  new DataView(controller.bytes.buffer).setUint32(0x10,0x1234,true);
  const records=Array.from({length:0xae},(_,index)=>{
    const bytes=new Uint8Array(0x48);
    bytes[0x2a]=index===3?0:1;
    if(index===3)bytes.set([5,6,7],0x2e+2*3);
    return {bytes};
  });
  const output=new Uint8Array(0xae*0xc);
  const calls:string[]=[];
  expect(nativeBuildCharacterToolbarButtons(
    controller,output,0x4000,2,undefined,undefined,{
      sendMessage:()=>6,
      endDialog:()=>{},
      send:(message,wParam,state)=>{
        calls.push(`bitmap:${message}:${wParam}:${state[7]}`);
        return 1;
      },
      characterRecord:index=>records[index]!
    }
  )).toBe(1);
  expect([...output.slice(0,12)]).toEqual([
    5,0,6,7,1,0,0,0,3,0,0,0
  ]);
  expect(calls).toEqual(['bitmap:4103:0:16384']);
});

it('builds 0x46677D and 0x4668E1 item-pool toolbar layouts',()=>{
  const controller={bytes:new Uint8Array(0x14)};
  new DataView(controller.bytes.buffer).setUint32(0x10,0x1234,true);
  const common={bytes:new Uint8Array(0x26b).fill(0xff)};
  common.bytes.set([0x10,2,3],0x13);
  const character={bytes:new Uint8Array(0x2c)};
  const item={bytes:Uint8Array.of(
    0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3
  )};
  const tables={
    itemRecord:()=>item,
    characterRecord:()=>character,
    classGrowth:()=>5
  };
  const build=(indexed:boolean)=>{
    const size=indexed?12:8;
    const output=new Uint8Array(200*size);
    const calls:string[]=[];
    const fn=indexed
      ?nativeBuildIndexedItemPoolToolbarButtons
      :nativeBuildItemPoolToolbarButtons;
    expect(fn(controller,output,0x5000,0,true,character,tables,{
      sendMessage:()=>8,
      endDialog:()=>{},
      send:(message,wParam,state)=>{
        calls.push(`bitmap:${message}:${wParam}:${state[7]}`);
        return 1;
      },
      commonRecord:()=>common
    })).toBe(1);
    expect(calls).toEqual(['bitmap:4103:0:20480']);
    return[...output.slice(0,size)];
  };
  expect(build(false)).toEqual([0x10,0,2,3,5,0,0,0]);
  expect(build(true)).toEqual([
    0x10,0,2,3,5,0,0,0,255,255,255,255
  ]);
});

it('bridges list count to toolbar bitmap at 0x473080',()=>{
  const record={bytes:new Uint8Array(0x14)};
  new DataView(record.bytes.buffer).setUint32(0x10,0x1234,true);
  const calls:string[]=[];
  nativeSetToolbarBitmapFromList(record,0x2a,{
    sendMessage:(window,message,wParam,lParam)=>{
      calls.push(`query:${window}:${message}:${wParam}:${lParam}`);
      return 7;
    },
    endDialog:()=>{},
    send:(message,wParam,state)=>{
      calls.push(`bitmap:${message}:${wParam}:${[...state]}`);
      return 1;
    }
  });
  expect(calls).toEqual([
    'query:4660:4100:0:0',
    'bitmap:4103:0:15,7,0,0,-1,32,-1,42'
  ]);
});

it('builds 0x46B6B6 indexed bytes before changing the toolbar bitmap',()=>{
  const record={bytes:new Uint8Array(0x600)};
  new DataView(record.bytes.buffer).setUint32(0x10,0x1234,true);
  const calls:string[]=[];
  nativeSetIndexedToolbarBitmap(record,0,0x1000,{
    sendMessage:(window,message,wParam,lParam)=>{
      calls.push(`query:${window}:${message}:${wParam}:${lParam}`);
      return 3;
    },
    endDialog:()=>{},
    send:(message,wParam,state)=>{
      calls.push(`bitmap:${message}:${wParam}:${state[7]}`);
      return 1;
    }
  });
  const offset=0xa9*8+0x50;
  expect([...record.bytes.slice(offset,offset+8)])
    .toEqual([0,0xa9,0,0,1,0,0,0]);
  expect(calls).toEqual([
    'query:4660:4100:0:0',
    `bitmap:4103:0:${0x1000+offset}`
  ]);
});

it('inserts 0x46BA91 item rows and caches the list count',()=>{
  const record={bytes:new Uint8Array(0x100)};
  const view=new DataView(record.bytes.buffer);
  view.setUint32(0x10,0x1234,true);
  view.setUint32(0x54,0xffffffff,true);
  const item={bytes:Uint8Array.of(5,0,2,3)};
  const common={bytes:new Uint8Array(0x26b).fill(0xff)};
  const calls:string[]=[];
  const host={
    commonRecord:()=>common,
    classRecord:()=>({bytes:new Uint8Array(4)}),
    createDetail:()=>({bytes:new Uint8Array()}),
    initializeDetail:()=>calls.push('init'),
    destroyDetail:()=>calls.push('destroy'),
    suspendPresentation:()=>{},
    openItemDetail:()=>{},
    legacyDialogMode:()=>false,
    alternateDialogMode:()=>false,
    createController:()=>({}),
    createFlashDialog:()=>({}),
    renderLines:()=>{},
    runFlash:()=>{},
    destroyFlash:()=>{},
    openNumeric:()=>0,
    showText:()=>{},
    showFormatted:()=>false,
    sendMessage:(window:number,message:number,wParam:number,lParam:number)=>{
      calls.push(`query:${window}:${message}:${wParam}:${lParam}`);
      return 7;
    },
    endDialog:()=>{},
    send:(message:number,wParam:number,state:Int32Array)=>{
      calls.push(`bitmap:${message}:${state[1]}:${state[7]}`);
      return 1;
    }
  } as any;
  expect(nativeAddItemToList(record,item,0x1000,host)).toBe(0);
  expect([...record.bytes.slice(0x58,0x60)])
    .toEqual([5,0,2,3,1,0,0,0]);
  expect(view.getUint32(0x54,true)).toBe(0xffffffff);
  expect(calls).toEqual([
    'init','destroy','query:4660:4100:0:0',
    'bitmap:4103:7:4184'
  ]);
});

it('preserves all thirteen 0x4671A5 item comparison modes',()=>{
  const definitions=Array.from({length:101},()=>({
    bytes:new Uint8Array(0x19)
  }));
  const leftDefinition=definitions[1]!.bytes;
  leftDefinition[0x11]=0x11;
  leftDefinition[0x12]=10;
  leftDefinition[0x14]=0x18;
  leftDefinition[0x15]=5;
  leftDefinition[0x16]=2;
  leftDefinition[0x17]=1;
  const rightDefinition=definitions[100]!.bytes;
  rightDefinition[0x11]=0x40;
  rightDefinition[0x12]=20;
  rightDefinition[0x14]=0x18;
  rightDefinition[0x15]=10;
  const common={bytes:new Uint8Array(0x27c).fill(0xff)};
  common.bytes.set([1,0,0],0x13);
  common.bytes[0x26b+13]=5;
  const characters=Array.from({length:0xae},()=>({
    bytes:new Uint8Array(0x40)
  }));
  for(const character of characters.slice(0,2)){
    character.bytes[0x31]=1;
  }
  const left={bytes:new Uint8Array(0x10)};
  const right={bytes:new Uint8Array(0x10)};
  left.bytes.set([1,0,3,4]);
  right.bytes.set([100,0,1,9]);
  new DataView(left.bytes.buffer).setInt32(4,20,true);
  new DataView(left.bytes.buffer).setInt32(8,30,true);
  new DataView(right.bytes.buffer).setInt32(4,5,true);
  new DataView(right.bytes.buffer).setInt32(8,10,true);
  const state={definitions,common,characters};
  expect(Array.from({length:13},(_,mode)=>
    nativeCompareItemListRows(left,right,mode,state)
  )).toEqual([
    -99,-4,-5,-47,-47,3,-1000,2,-15,0,1,4,20
  ]);
});

it('finds 0x41EEC0 actor names at record +8',()=>{
  const actors=Array.from({length:0x200},()=>({
    bytes:new Uint8Array(0x20)
  }));
  actors[3]!.bytes.set([0x61,0x62,0x63,0],8);
  expect(nativeFindActorName(Uint8Array.from([0x61,0x62,0x63,0]),actors))
    .toBe(3);
  expect(nativeFindActorName(Uint8Array.from([0x78,0]),actors)).toBe(0xffff);
});

it('preserves 0x4676EF selection message and column refresh order',()=>{
  const controller={bytes:new Uint8Array(0x15)};
  new DataView(controller.bytes.buffer).setUint32(0x10,0x1234,true);
  controller.bytes[0x14]=1;
  const selected={bytes:new Uint8Array(4)};
  new DataView(selected.bytes.buffer).setUint32(0,77,true);
  const calls:string[]=[];
  nativeActivateColumnListSelection(controller,selected,[0],{
    clientWidth:()=>80,
    itemWidth:()=>80,
    send:(window,message,wParam,lParam)=>{
      calls.push(`${window}:${message}:${wParam}:${lParam}`);
      return 80;
    },
    showWindow:(window,visible)=>calls.push(`show:${window}:${visible}`),
    mulDiv:(value,numerator,denominator)=>
      Math.floor(value*numerator/denominator),
    setColumn:(window,column,label,align)=>
      calls.push(`column:${window}:${column}:${label}:${align}`)
  });
  expect(calls).toEqual([
    '4660:4099:1:77',
    '4660:4125:0:0',
    `column:4660:0:\u540d\u79f0:0`
  ]);
});

it('preserves the 0x466548 native column table and repeated fit pass',()=>{
  const controller={bytes:new Uint8Array(0x15)};
  new DataView(controller.bytes.buffer).setUint32(0x10,9,true);
  controller.bytes[0x14]=3;
  const widths=[20,30,50];
  const calls:string[]=[];
  nativeRefreshColumnList(controller,[0,1,2],{
    clientWidth:()=>120,
    itemWidth:index=>widths[index]!,
    send:(_window,message,wParam,_lParam)=>{
      calls.push(`${message}:${wParam}`);
      return message===0x101d?widths[wParam]!:0;
    },
    showWindow:(_window,visible)=>calls.push(`show:${visible}`),
    mulDiv:(value,numerator,denominator)=>
      Math.floor(value*numerator/denominator),
    setColumn:(_window,_column,label,align)=>calls.push(`${label}:${align}`)
  });
  expect(calls).toEqual([
    '4125:0','4125:1','4125:2',
    'show:false','4126:2','4126:1','4126:0','show:true',
    `\u540d\u79f0:0`,
    '4125:0','4125:1','4125:2',
    'show:false','4126:2','4126:1','4126:0','show:true',
    'Lv:1',
    '4125:0','4125:1','4125:2',
    'show:false','4126:2','4126:1','4126:0','show:true',
    'Exp:1'
  ]);
});

it('preserves 0x41C3C0/430/460/4B0 menu-list control flow',()=>{
  const record={bytes:new Uint8Array(0x270)};
  const view=new DataView(record.bytes.buffer);
  view.setUint32(4,0x11,true);
  view.setUint32(0x10,0x22,true);
  view.setUint32(0x50,1,true);
  view.setUint32(0x54,0,true);
  view.setUint32(0x26c,0x33,true);
  const calls:string[]=[];
  const host={
    sendMessage:(window:number,message:number,wParam:number,lParam:number)=>{
      calls.push(`send:${window}:${message}:${wParam}:${lParam}`);
      return 0;
    },
    endDialog:(window:number,result:number)=>
      calls.push(`end:${window}:${result}`)
  };
  nativeQueryMenuListItemCount(record,host);
  nativeSendMenuListIndexedMessage(record,0x12345678,host);
  expect(calls).toEqual([
    'send:34:4100:0:0','send:34:4125:305419896:0'
  ]);
  expect(nativeMenuListSelectionEnabled(record,0)).toBe(true);
  expect(nativeMenuListSelectionEnabled(record,1)).toBe(true);
  view.setUint32(0x26c,0,true);
  view.setUint32(0x50,0,true);
  expect(nativeMenuListSelectionEnabled(record,0)).toBe(false);
  nativeCancelMenuListDialog(record,host);
  expect(calls.at(-1)).toBe('end:17:4294967295');
});

it('guards 0x46400E top-index lookup with the item count',()=>{
  const record={bytes:new Uint8Array(0x14)};
  new DataView(record.bytes.buffer).setUint32(0x10,0x44,true);
  const calls:string[]=[];
  let count=0;
  const host={
    sendMessage:(window:number,message:number,wParam:number,lParam:number)=>{
      calls.push(`${window}:${message}:${wParam}:${lParam}`);
      if(message===0x1004)return count;
      return 6;
    },
    endDialog:()=>{}
  };
  expect(nativeQueryMenuListTopIndex(record,host)).toBe(0);
  expect(calls).toEqual(['68:4100:0:0']);
  calls.length=0;
  count=3;
  expect(nativeQueryMenuListTopIndex(record,host)).toBe(6);
  expect(calls).toEqual(['68:4100:0:0','68:4135:0:0']);
});

it('resets 0x464FEF fields around the heap release',()=>{
  const record={bytes:new Uint8Array(0x24)};
  const data=new DataView(record.bytes.buffer);
  data.setUint32(0x0c,11,true);
  data.setUint32(0x10,22,true);
  record.bytes[0x14]=3;
  data.setUint32(0x18,0x1234,true);
  data.setUint32(0x1c,7,true);
  data.setUint32(0x20,9,true);
  const calls:string[]=[];
  nativeResetMenuListState(record,{
    free:pointer=>{
      calls.push(`free:${pointer}`);
      expect(data.getUint32(0x18,true)).toBe(0x1234);
    }
  });
  expect(calls).toEqual(['free:4660']);
  expect([
    data.getUint32(0x0c,true),data.getUint32(0x10,true),record.bytes[0x14],
    data.getUint32(0x18,true),data.getUint32(0x1c,true),
    data.getUint32(0x20,true)
  ]).toEqual([0,0,0,0,0xffffffff,0]);
});

it('preserves 0x463ECD WS_CHILD root and modal-owner gate',()=>{
  const record={bytes:new Uint8Array(0x24)};
  const data=new DataView(record.bytes.buffer);
  data.setUint32(0x0c,10,true);
  const calls:number[]=[];
  const host={
    windowStyle:(window:unknown)=>window===10?0x40000000:0x80000000,
    parentWindow:()=>20,
    modalOwner:(window:unknown)=>{calls.push(window as number);return 0;}
  };
  expect(nativeMenuListOwnerEnabled(record,host)).toBe(true);
  expect(calls).toEqual([20]);
  data.setUint32(0x20,1,true);
  expect(nativeMenuListOwnerEnabled(record,host)).toBe(false);
});

it('scans and activates the first matching 0x464535/0x464F8E row',()=>{
  const record={bytes:new Uint8Array(0x24)};
  const data=new DataView(record.bytes.buffer);
  data.setUint32(0x10,55,true);
  const calls:string[]=[];
  const count=4,states=[2,2,4,2];
  const host={
    sendMessage:(window:unknown,message:number,wParam:number,lParam:unknown)=>{
      calls.push(
        `send:${String(window)}:${message}:${wParam}:`
        +(typeof lParam==='object'?JSON.stringify(lParam):String(lParam))
      );
      return message===0x1004?count:states[wParam]??2;
    },
    invokeSlot30:(object:{bytes:Uint8Array},value:number)=>{
      calls.push(`slot:${object===record}:${value}`);return 0;
    }
  };
  expect(nativeFindFirstListItemState(record,host)).toBe(2);
  expect(nativeActivateFirstListItem(record,{
    windowStyle:()=>0x80000000,
    parentWindow:()=>0,
    modalOwner:()=>0
  },host)).toBeUndefined();
  expect(calls).toContain(
    'send:55:4139:2:{"state":0,"stateMask":3}'
  );
  expect(calls.at(-1)).toBe('slot:true:4294967295');
});

it('builds 0x463FDA find-info and ignores padding storage',()=>{
  const record={bytes:new Uint8Array(0x14)};
  new DataView(record.bytes.buffer).setUint32(0x10,77,true);
  const calls:unknown[][]=[];
  expect(nativeFindMenuListItem(record,'needle',{
    sendMessage:(...args)=>{
      calls.push(args);return 5;
    }
  })).toBe(5);
  expect(calls).toEqual([[77,0x100d,0xffffffff,{flags:1,text:'needle'}]]);
});

it('checks the 0x46A77F +0x2C owner gate',()=>{
  const record={bytes:new Uint8Array(0x30)};
  const data=new DataView(record.bytes.buffer);
  data.setUint32(4,5,true);
  const host={
    windowStyle:()=>0x80000000,
    parentWindow:()=>0,
    modalOwner:()=>0
  };
  expect(nativeMenuListOwnerEnabled2c(record,host)).toBe(true);
  data.setUint32(0x2c,1,true);
  expect(nativeMenuListOwnerEnabled2c(record,host)).toBe(false);
});

it('preserves 0x46A7E8 mouse-down gate, slot-four dispatch and capture',()=>{
  const record={
    bytes:new Uint8Array(0x30)
  };
  new DataView(record.bytes.buffer).setUint32(4,0x1234,true);
  const calls:string[]=[];
  let hit=1;
  const host={
    windowStyle:()=>0x80000000,
    parentWindow:()=>0,
    modalOwner:()=>0,
    cursorPosition:()=>({x:5,y:5}),
    windowFromPoint:()=>0x1234,
    dialogItem:(_parent:unknown,id:number)=>id,
    isWindowEnabled:()=>true,
    windowRect:(window:number)=>window===[0x590,0x591,0x592][hit]
      ?{left:0,top:0,right:10,bottom:10}
      :{left:20,top:20,right:30,bottom:30},
    pointInRect:(rect:{left:number})=>rect.left===0,
    invokeSlot4:(value:number)=>calls.push(`slot:${value}`),
    setCapture:(window:unknown)=>calls.push(`capture:${String(window)}`)
  };
  expect(nativeBeginMenuListMouseCapture(
    record,0,0x1234,host
  )).toBe(1);
  expect(calls).toEqual(['slot:1','capture:4660']);
  calls.length=0;
  hit=3;
  expect(nativeBeginMenuListMouseCapture(
    record,0,0x1234,host
  )).toBe(0);
  expect(calls).toEqual(['slot:3']);
  calls.length=0;
  expect(nativeBeginMenuListMouseCapture(
    record,0,0xffff,host
  )).toBe(0);
  expect(calls).toEqual([]);
  (host as any).modalOwner=()=>1;
  expect(nativeBeginMenuListMouseCapture(
    record,0,0x1234,host
  )).toBe(0);
  expect(calls).toEqual([]);
});

it('finds and redraws 0x464060 list rows in native order',()=>{
  const record={bytes:new Uint8Array(0x14)};
  new DataView(record.bytes.buffer).setUint32(0x10,0x31,true);
  const calls:string[]=[];
  const host={
    sendMessage:(window:unknown,message:number,wParam:number,lParam:unknown)=>{
      calls.push(
        `send:${String(window)}:${message}:${wParam}:`
        +(typeof lParam==='object'?JSON.stringify(lParam):String(lParam))
      );
      return message===0x100d?4:-1;
    },
    updateWindow:(window:unknown)=>calls.push(`update:${String(window)}`)
  };
  expect(nativeFindAndRedrawListItem(record,'item',host)).toBe(true);
  expect(calls).toEqual([
    'send:49:4109:4294967295:{"flags":1,"text":"item"}',
    'send:49:4117:4:4','update:49'
  ]);
});

it('preserves 0x46CB68 sentinel and virtual comparison order',()=>{
  const object={bytes:new Uint8Array(1)};
  expect(nativeCompareMenuListValues(object,9,4,0xffffffff,{
    invokeSlot54:()=>{throw new Error('sentinel must not dispatch');}
  })).toBe(5);
  const calls:string[]=[];
  expect(nativeCompareMenuListValues(object,9,4,0x1234,{
    invokeSlot54:(_object,first,second)=>{
      calls.push(`${first}:${second}`);return first===0x1234?7:2;
    }
  })).toBe(5);
  expect(calls).toEqual(['4660:4','52:9']);
});

it('maps 0x46CD90 comparison text and state masks',()=>{
  const record={bytes:new Uint8Array(1)};
  for(const [index,text,stateMask] of [
    [255,'--',0x100001e],
    [1,'1',0x100003d],[2,'2',0x100005b],
    [3,'3',0x1000026],[8,'8',0x100001e]
  ] as const){
    expect(nativeFormatMenuComparison(record,2,3,{
      invokeSlot54:()=>index
    })).toEqual({text,stateMask});
  }
});

it('deletes 0x463DFA found rows inside the native lock sequence',()=>{
  const record={bytes:new Uint8Array(0x14)};
  new DataView(record.bytes.buffer).setUint32(0x10,0x22,true);
  const calls:string[]=[];
  const state={lockCount:0};
  expect(nativeDeleteFoundListItem(record,'row',state,{
    lock:(window:unknown)=>calls.push(`lock:${String(window)}`),
    unlock:()=>calls.push('unlock'),
    sendMessage:(window:unknown,message:number,wParam:number,lParam:unknown)=>{
      calls.push(
        `send:${String(window)}:${message}:${wParam}:`
        +(typeof lParam==='object'?JSON.stringify(lParam):String(lParam))
      );
      return message===0x100d?6:-1;
    }
  })).toBe(true);
  expect(state.lockCount).toBe(0);
  expect(calls).toEqual([
    'send:34:4109:4294967295:{"flags":1,"text":"row"}',
    'lock:34','send:34:4104:6:0','send:34:4138:6:0','unlock'
  ]);
});
