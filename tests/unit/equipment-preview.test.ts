import {expect,it} from 'vitest';
import {
  nativeRefreshEquipmentPreview,nativeRefreshEquipmentSlotPage,
  nativeResetEquipmentPreview,nativeSelectEquipmentPreviewSlot
} from '../../src/native/functions/equipmentPreview';
import type {NativeItemAttribute} from '../../src/native/functions/attributes';

function record(
  values:Readonly<Record<number,number>>,length=0x19
):{bytes:Uint8Array} {
  const bytes=new Uint8Array(length);
  for(const [offset,value] of Object.entries(values)){
    bytes[Number(offset)]=value;
  }
  return {bytes};
}

function previewFixture(){
  const character=record({
    0x15:10,0x16:30,0x17:20,0x18:30,0x19:40,0x1c:100,0x20:50,
    0x2b:0,0x2c:7,0x2e:0xff,0x31:9,0x32:2,0x34:0xff
  },0x40);
  const item9=record({0x11:0x11,0x15:20,0x17:1});
  const item10=record({0x11:0x11,0x15:22,0x17:1});
  const items:NativeItemAttribute[]=[
    {id:9,categoryByte:0x11,baseValue:20,growthValue:1,
      equipmentEffectCategory:0,secondaryValue:0},
    {id:10,categoryByte:0x11,baseValue:22,growthValue:1,
      equipmentEffectCategory:0,secondaryValue:0}
  ];
  const classes=Array.from({length:11},(_,id)=>
    record(id===9||id===10?{0x11:0x1d}:{0x11:0x0f})
  );
  const tables={
    itemRecord:(id:number)=>id===10?item10:item9,
    characterRecord:()=>character,
    classGrowth:()=>1
  };
  return {
    state:{
      character,items,classes,tables,classMove:5,selectedSlot:0,
      dialog:'dialog'
    },
    candidate:{bytes:Uint8Array.of(10,0,3)}
  };
}

it('preserves 0x468EBE equipment preview order and differences',()=>{
  const {state,candidate}=previewFixture();
  const calls:string[]=[];
  const host={
    dialogItem:(_dialog:unknown,id:number)=>{
      calls.push(`item:${id}`);return id;
    },
    getInteger:(_window:unknown,id:number,signed:boolean)=>{
      calls.push(`int:${id}:${signed}`);return {value:-1,success:false};
    },
    setInteger:(
      _window:unknown,id:number,value:number,signed:boolean
    )=>{
      calls.push(`set:${id}:${value}:${signed}`);return true;
    },
    windowText:()=>{
      calls.push('get-text');return 'old';
    },
    textBytes:(text:string)=>text.length,
    setWindowText:(window:unknown,text:string)=>{
      calls.push(`text:${String(window)}:${text}`);return true;
    }
  };
  expect(nativeRefreshEquipmentPreview(state,candidate,host)).toBe(1);
  expect(calls).toEqual([
    'int:1137:false','set:1137:7:false',
    'int:1173:false','set:1173:103:false',
    'int:1174:false','set:1174:50:false',
    'int:1179:false','set:1179:10:false',
    'int:1181:false','set:1181:20:false',
    'int:1180:false','set:1180:51:false',
    'int:1159:false','set:1159:30:false',
    'int:1182:false','set:1182:40:false',
    'int:1183:false','set:1183:5:false',
    'item:1016','get-text','text:1016:+3',
    'item:1017','get-text','text:1017:',
    'item:1178','get-text','text:1178:',
    'item:1176','get-text','text:1176:',
    'item:1177','get-text','text:1177:',
    'item:1019','get-text','text:1019:',
    'item:1015','get-text','text:1015:',
    'item:1018','get-text','text:1018:'
  ]);
});

it('routes 0x4698AF through the native FIFO reset candidate',()=>{
  const {state}=previewFixture();
  const host={
    dialogItem:(_dialog:unknown,id:number)=>id,
    getInteger:()=>({value:0,success:true}),
    setInteger:(_window:unknown,id:number)=>id===0x471,
    windowText:()=> '',
    textBytes:()=>0,
    setWindowText:()=>true
  };
  nativeResetEquipmentPreview(state,host);
});

it('redraws old/new slots before the 0x46BE3B preview reset',()=>{
  const {state}=previewFixture();
  state.selectedSlot=0;
  const calls:string[]=[];
  const host={
    dialogItem:(_dialog:unknown,id:number)=>{
      calls.push(`item:${id}`);return id;
    },
    redrawWindow:(window:unknown,flags:number)=>
      calls.push(`redraw:${String(window)}:${flags}`),
    getInteger:(_window:unknown,id:number,signed:boolean)=>{
      calls.push(`int:${id}:${signed}`);return {value:-1,success:false};
    },
    setInteger:(_window:unknown,id:number,value:number,signed:boolean)=>{
      calls.push(`set:${id}:${value}:${signed}`);return true;
    },
    windowText:()=> '',
    textBytes:()=>0,
    setWindowText:()=>true
  };
  nativeSelectEquipmentPreviewSlot(state,1,host);
  expect(state.selectedSlot).toBe(1);
  expect(calls.slice(0,4)).toEqual([
    'item:1391','redraw:1391:5','item:1394','redraw:1394:5'
  ]);
  expect(calls).toContain('int:1137:false');
});

it('refreshes 0x46942A empty and equipped slot pages in native order',()=>{
  const character=record({
    0x2e:0xff,0x31:10,0x32:4,0x33:30,0x34:11,0x35:1
  },0x40);
  const item10=record({0x11:0x12,0x13:7,0x15:20,0x17:1});
  const item11=record({0x11:0x12,0x13:8,0x15:22,0x17:1});
  const items:NativeItemAttribute[]=[
    {id:10,categoryByte:0x12,baseValue:20,growthValue:1,
      equipmentEffectCategory:0,secondaryValue:0},
    {id:11,categoryByte:0x12,baseValue:22,growthValue:1,
      equipmentEffectCategory:0,secondaryValue:0}
  ];
  const state={
    bytes:new Uint8Array(0xcc),character,items,dialog:'dialog',
    tables:{
      itemRecord:(id:number)=>id===11?item11:item10,
      characterRecord:()=>character,
      classGrowth:()=>1
    }
  };
  const calls:string[]=[];
  const text=new Map<number,string>([
    [0x4b6914,'slot-label'],[0x4b6918,'empty-main'],
    [0x4b691c,'empty-effect'],[0x4b6920,'empty-additional'],
    [0x4b6924,'empty-footer']
  ]);
  const encoder=new TextEncoder();
  const host={
    dialogItem:(_dialog:unknown,id:number)=>{
      calls.push(`item:${id}`);return id;
    },
    textAt:(address:number)=>text.get(address)??'',
    bytesAt:(address:number)=>{
      calls.push(`bytes:${address.toString(16)}`);
      return encoder.encode('ITEM');
    },
    formatText:(address:number)=>{
      calls.push(`format:${address.toString(16)}`);
      return encoder.encode(
        address===0x48e740?'%u':
          address===0x486cfc?'none':'%s'
      );
    },
    setWindowText:(window:unknown,value:string)=>
      calls.push(`text:${String(window)}:${value}`)>0,
    setWindowTextBytes:(window:unknown,value:Uint8Array)=>
      calls.push(`text:${String(window)}:${new TextDecoder().decode(value)}`)>0,
    showWindow:(window:unknown,command:number)=>
      calls.push(`show:${String(window)}:${command}`),
    invalidateWindow:(_window:unknown,rect:{left:number})=>
      calls.push(`invalidate:${rect.left}`),
    iconSize:()=>({width:0,height:0,success:false}),
    setWindowPosition:()=>{},
    isWindowVisible:()=>false,
    invalidateControl:()=>{},
    updateWindow:(window:unknown)=>calls.push(`update:${String(window)}`),
    parent:()=>1,
    clientToScreen:()=>true,
    screenToClient:()=>true,
    clientRect:()=>({left:2,top:3,right:12,bottom:13})
  };
  nativeRefreshEquipmentSlotPage(state,0,host);
  expect(calls).toEqual([
    'item:1418','text:1418:slot-label',
    'item:1392','text:1392:empty-main',
    'item:1419','text:1419:empty-effect',
    'item:1416','text:1416:empty-additional',
    'item:1422','show:1422:0',
    'item:1391','format:486cfc','text:1391:none',
    'item:1401','text:1401:empty-footer'
  ]);
  expect(new DataView(state.bytes.buffer).getUint32(0xa0,true)).toBe(0x68);
  calls.length=0;
  nativeRefreshEquipmentSlotPage(state,1,host);
  expect(calls.slice(0,8)).toEqual([
    'item:1420','text:1420:Lv',
    'item:1395','format:48e740','text:1395:4',
    'item:1421','text:1421:Exp',
    'item:1423'
  ]);
  expect(calls).toContain('invalidate:2');
  expect(calls).toContain('update:dialog');
  expect(calls).toContain('show:1423:5');
  expect(calls).toContain('format:486ce0');
  expect(calls).toContain('bytes:4a123a');
  expect(calls.at(-1)).toMatch(/^text:1400:/);
  const progress=new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  );
  expect([
    progress.getUint32(0x50,true),progress.getUint32(0x54,true),
    progress.getUint32(0x58,true)
  ]).toEqual([30,100,0]);
  expect(progress.getUint32(0xb4,true)).toBe(7);
});
