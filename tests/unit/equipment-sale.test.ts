import {expect,it} from 'vitest';
import {
  nativeSellEquipmentRow,nativeSellSelectedEquipment
} from '../../src/native/functions/equipmentSale';
import {NativeSoundState} from '../../src/native/functions/sound';

function fixture(){
  const listBytes=new Uint8Array(0x400);
  listBytes[0x14]=1;
  new DataView(listBytes.buffer).setUint32(0x10,0x1111,true);
  const common={bytes:new Uint8Array(0x400)};
  const configBytes=new Uint8Array(0x20);
  configBytes[7]=2;
  const state={
    window:0x1111,row:Uint8Array.of(10,0,3),common,
    config:{money:100,byte6:0,byte12:0},
    configRecord:{bytes:configBytes},
    listRecord:{bytes:listBytes},
    capture:{counter:0},update:{lockCount:0},
    reference:{references:2},
    toolbarRecord:{bytes:new Uint8Array(0x800)},
    toolbarAddress:0x004a0000
  };
  const item={bytes:new Uint8Array(0x19)};
  item.bytes[0x11]=0x11;item.bytes[0x12]=4;
  const classRecord={bytes:new Uint8Array(0x20)};
  new DataView(classRecord.bytes.buffer).setUint32(4,0x1234,true);
  return {state,item,classRecord};
}

function host(fixtureResult:ReturnType<typeof fixture>,accepted:number){
  const calls:string[]=[];
  const value={
    classify:true,
    legacyDialogMode:()=>false,
    alternateDialogMode:()=>false,
    createController:()=>({bytes:new Uint8Array(0x100)}),
    createFlashDialog:()=>{},
    renderLines:()=>{},
    runFlash:()=>{},
    destroyFlash:()=>{},
    openNumeric:(_r:number,_p:unknown,text:Uint8Array,direction:number)=>{
      calls.push(`numeric:${text[0]}:${direction}`);return accepted;
    },
    showText:()=>{},
    showFormatted:()=>false,
    capturedWindow:()=>0x1111,
    toolbarWindow:()=>0x1111,
    releaseCapture:()=>calls.push('capture-release'),
    lock:(window:unknown)=>calls.push(`lock:${String(window)}`),
    unlock:()=>calls.push('unlock'),
    classRecord:()=>fixtureResult.classRecord,
    itemRecord:()=>fixtureResult.item,
    bytesAt:(address:number)=>{
      calls.push(`bytes:${address.toString(16)}`);return Uint8Array.of(65);
    },
    formatText:(address:number,args:readonly unknown[])=>{
      calls.push(`format:${address.toString(16)}:${args.length}`);
      return Uint8Array.of(1);
    },
    sendMessage:(
      _window:unknown,message:number,wParam:number,_lParam:unknown
    )=>{
      calls.push(`send:${message}:${wParam}`);
      if(message===0x100d)return 2;
      if(message===0x101d)return 10;
      return 0;
    },
    endDialog:()=>{},
    sendToolbar:()=>-1,
    clientWidth:()=>10,
    itemWidth:()=>10,
    showWindow:()=>{},
    mulDiv:(
      a:number,b:number,c:number
    )=>Math.trunc(a*b/c),
    setDlgItemInt:(
      _window:unknown,id:number,amount:number,signed:boolean
    )=>{
      calls.push(`money:${id}:${amount}:${signed}`);return true;
    },
    postMessage:(
      _window:unknown,message:number,wParam:number,lParam:number
    )=>calls.push(`post:${message}:${wParam}:${lParam}`),
    onReferenceZero:()=>calls.push('reference-zero')
  };
  return {host:value,calls};
}

it('formats and rejects a 0x46B043 sale without mutation',()=>{
  const f=fixture();
  const {host:hostValue,calls}=host(f,0);
  nativeSellEquipmentRow(f.state,f.state.row,hostValue);
  expect(calls.slice(0,4)).toEqual([
    'bytes:4a123a','format:486dd8:3',
    'capture-release','numeric:1:0'
  ]);
  expect(f.state.config.money).toBe(100);
  expect(f.state.reference.references).toBe(1);
  expect(calls.some(value=>value.startsWith('post:'))).toBe(false);
});

it('commits an accepted 0x46B043 sale in native update order',()=>{
  const f=fixture();
  f.state.row=Uint8Array.of(10,200,3);
  const {host:hostValue,calls}=host(f,1);
  nativeSellEquipmentRow(f.state,f.state.row,hostValue);
  expect(calls).toContain('lock:4369');
  expect(calls).toContain('send:4109:4294967295');
  expect(calls).toContain('unlock');
  expect(f.state.config.money).toBe(700);
  expect(calls).toContain('money:1141:700:false');
  expect(calls).toContain('post:1029:0:200');
  expect(f.state.reference.references).toBe(1);
});

it('queries and sells the selected 0x46B3DA row only when slot 20 accepts',()=>{
  const f=fixture();
  const {host:base,calls}=host(f,0);
  let queried=0;
  const entryHost={
    ...base,
    send:(message:number,wParam:number,state:Int32Array)=>{
      calls.push(`toolbar-state:${message}:${wParam}`);
      state[3]=0x004a123a;
      return 0;
    },
    rowAt:(pointer:number)=>{
      queried=pointer;return f.state.row;
    },
    invokeSelectionSlot20:()=>1
  };
  const entryState={
    sale:f.state,
    sound:new NativeSoundState({
      stop:()=>{},play:()=>false,wait:()=>{}
    },{bytes:Uint8Array.of(0,0)})
  };
  nativeSellSelectedEquipment(entryState,7,entryHost);
  expect(queried).toBe(0x004a123a);
  expect(calls[0]).toBe('toolbar-state:4101:0');
  expect(calls).toContain('format:486dd8:3');
  expect(f.state.reference.references).toBe(1);
});
