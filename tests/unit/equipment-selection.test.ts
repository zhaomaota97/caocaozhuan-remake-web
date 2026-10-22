import {expect,it} from 'vitest';
import {
  nativeMoveEquipmentSelection,nativeUpdateEquipmentSelectionPreview
} from '../../src/native/functions/equipmentSelection';
import {NativeSoundState} from '../../src/native/functions/sound';

const encoder=new TextEncoder();

function record(
  values:Readonly<Record<number,number>>,length:number
):{bytes:Uint8Array} {
  const bytes=new Uint8Array(length);
  for(const [offset,value] of Object.entries(values)){
    bytes[Number(offset)]=value;
  }
  return {bytes};
}

function e5Resource(outputSize:number):{
  bytes:Uint8Array;dictionary:Uint8Array;
} {
  const offset=0x11c;
  const bytes=new Uint8Array(offset+outputSize);
  const header=0x110;
  for(let index=0;index<4;index++){
    bytes[header+index]=(outputSize>>>(24-index*8))&255;
    bytes[header+4+index]=(outputSize>>>(24-index*8))&255;
  }
  bytes[header+11]=offset&255;
  bytes[header+10]=(offset>>>8)&255;
  bytes[header+9]=(offset>>>16)&255;
  bytes[header+8]=(offset>>>24)&255;
  return {bytes,dictionary:new Uint8Array()};
}

function fixture(){
  const character=record({
    0x2e:0xff,0x31:0xff,0x34:0xff
  },0x40);
  const common=record({0x06:0,0x11:0},0x12);
  const state={
    bytes:new Uint8Array(0xcc),
    character,items:[],classes:[],classMove:5,selectedSlot:0,
    dialog:'dialog',statusWindow:'status',currentItemId:10,
    tables:{
      itemRecord:()=>record({},0x19),
      characterRecord:()=>character,
      classGrowth:()=>1
    },
    controller:'controller',
    sound:new NativeSoundState({
      stop:()=>{},play:()=>false,wait:()=>{}
    },{bytes:Uint8Array.of(0,0)}),
    resourceView:{
      limit:0x2000,basePointer:0x004a1110,mode:4
    },
    common,
    e5:e5Resource(64*80),
    graphics:{
      count:17,current:0,handles:[],width:Array(17).fill(64),
      height:Array(17).fill(80),flip:Array(17).fill(0),
      bases:Array(17).fill(0),baseAddress:0
    },
    draw:{
      currentSurface:16,deferred:false,
      surfaceWidth:Array(17).fill(64),surfaceHeight:Array(17).fill(80),
      dirty:{x:Array(17).fill(0),y:Array(17).fill(0),
        width:Array(17).fill(0),height:Array(17).fill(0)},
      drawModes:Array(17).fill(0),drawMasks:Array(17).fill(0),
      drawValues:Array(17).fill(0),
      drawParametersA:Array(17).fill(0),
      drawParametersB:Array(17).fill(0)
    },
    blit:{
      currentSurface:16,originX:Array(17).fill(0),
      originY:Array(17).fill(0),
      clipRects:Array.from({length:17},()=>({
        x:0,y:0,right:63,bottom:79
      })),
      drawModes:Array(17).fill(7),drawValues:Array(17).fill(0),
      strides:Array(17).fill(64)
    }
  };
  const surface=new Uint8Array(64*80);
  const calls:string[]=[];
  const host={
    bytesAt:()=>encoder.encode('ITEM'),
    formatText:(address:number)=>encoder.encode(
      address===0x48e740?'%u':address===0x486cfc?'none':'%s'
    ),
    textAt:()=> 'empty',
    dialogItem:(_dialog:unknown,id:number)=>{
      calls.push(`item:${id}`);return id;
    },
    getInteger:()=>({value:-1,success:false}),
    setInteger:(
      _window:unknown,id:number,value:number
    )=>{
      calls.push(`integer:${id}:${value}`);return true;
    },
    windowText:()=> 'old',
    textBytes:(text:string)=>text.length,
    setWindowText:(window:unknown,text:string)=>{
      calls.push(`text:${String(window)}:${text}`);return true;
    },
    setWindowTextBytes:(window:unknown,text:Uint8Array)=>{
      calls.push(`text:${String(window)}:${new TextDecoder().decode(text)}`);
      return true;
    },
    showWindow:(window:unknown,command:number)=>{
      calls.push(`show:${String(window)}:${command}`);
    },
    invalidateWindow:(_window:unknown,rect:{left:number})=>{
      calls.push(`invalidate:${rect.left}`);
    },
    iconSize:()=>({width:0,height:0,success:false}),
    setWindowPosition:()=>{},
    isWindowVisible:()=>false,
    invalidateControl:()=>{},
    updateWindow:(window:unknown)=>calls.push(`update:${String(window)}`),
    parent:()=>1,
    clientToScreen:()=>true,
    screenToClient:()=>true,
    clientRect:()=>({left:0,top:0,right:10,bottom:10}),
    enableWindow:(window:unknown,enabled:boolean)=>
      calls.push(`enable:${String(window)}:${enabled}`),
    sendMessage:(
      _window:unknown,message:number,wParam:number,lParam:unknown
    )=>{
      calls.push(
        `send:${message}:${wParam}:`
        +(typeof lParam==='object'?JSON.stringify(lParam):String(lParam))
      );
      if(message===0x147)return 3;
      if(message===0x146)return 5;
      if(message===0x148)return 77;
      return 1;
    },
    focusedWindow:()=>0x44a,
    invokeControllerSlot54:(controller:unknown)=>
      calls.push(`slot54:${String(controller)}`),
    allocate:()=>0x004a1110,
    writeBytes:(address:number,bytes:Uint8Array)=>
      calls.push(`write:${address.toString(16)}:${bytes.length}`),
    lockSurface:(index:number)=>{
      calls.push(`lock:${index}`);return 0x00500000;
    },
    surfaceBytes:()=>surface,
    surfaceOffset:(_index:number,x:number,y:number)=>y*64+x,
    flush:(_surface:number,x:number,y:number,width:number,height:number)=>
      calls.push(`flush:${x}:${y}:${width}:${height}`)
  };
  return {state,calls,host};
}

it('runs 0x469ECB selection, resource, surface and slot order',()=>{
  const {state,calls,host}=fixture();
  nativeUpdateEquipmentSelectionPreview(state,9,undefined,host);
  expect(state.currentItemId).toBe(77);
  expect(calls.slice(0,8)).toEqual([
    'item:1098','send:327:0:0','send:326:0:0',
    'item:1027','enable:1027:true',
    'item:1028','enable:1028:true',
    'send:328:3:{"type":"itemData"}'
  ]);
  expect(calls).toContain('write:4a1110:5120');
  expect(calls).toContain('lock:16');
  expect(calls).toContain('flush:0:0:64:80');
  expect(calls).toContain('lock:0');
  expect(calls.filter(value=>value.startsWith('item:1392')).length)
    .toBeGreaterThan(0);
  expect(calls.at(-1)).toBe('slot54:controller');
});

it('disables popup controls when 0x469ECB has no selected row',()=>{
  const {state,calls,host}=fixture();
  const sendMessage=host.sendMessage;
  host.sendMessage=((window:unknown,message:number,wParam:number,lParam:unknown)=>{
    sendMessage(window,message,wParam,lParam);
    return -1;
  }) as unknown as typeof host.sendMessage;
  nativeUpdateEquipmentSelectionPreview(state,9,0x44a,host);
  expect(calls[0]).toBe('send:327:0:0');
  expect(calls).toContain('show:status:0');
});

it('preserves 0x469ADC clamping and notification order',()=>{
  const {state,calls,host}=fixture();
  const sendMessage=host.sendMessage;
  host.sendMessage=((window:unknown,message:number,wParam:number,lParam:unknown)=>
    message===0x148
      ?10
      :sendMessage(window,message,wParam,lParam)
  ) as typeof host.sendMessage;
  nativeMoveEquipmentSelection(state,1,host);
  expect(calls.slice(0,3)).toEqual([
    'item:1098','send:327:0:0','send:326:0:0'
  ]);
  expect(calls[3]).toBe('send:334:4:0');
  expect(state.currentItemId).toBe(10);
});
