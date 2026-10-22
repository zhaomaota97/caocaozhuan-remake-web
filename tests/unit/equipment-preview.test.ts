import {expect,it} from 'vitest';
import {
  nativeRefreshEquipmentPreview,nativeResetEquipmentPreview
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
