import {expect,it} from 'vitest';
import {
  nativeInitializeEquipmentDialog,
  nativeInitializeEquipmentDialogController
} from '../../src/native/functions/equipmentDialog';
import {NativeSoundState} from '../../src/native/functions/sound';

function makeFixture(){
  const character={bytes:new Uint8Array(0x40)};
  const common={bytes:new Uint8Array(0x12)};
  const imageListBytes=new Uint8Array(4);
  new DataView(imageListBytes.buffer).setUint32(0,0x700,true);
  const state={
    bytes:new Uint8Array(0xcc),
    character,items:[],classes:[],classMove:5,selectedSlot:0,
    dialog:'dialog' as unknown,statusWindow:'status',currentItemId:10,
    tables:{
      itemRecord:()=>({bytes:new Uint8Array(0x19)}),
      characterRecord:()=>character,
      classGrowth:()=>1
    },
    controller:'controller',
    sound:new NativeSoundState({
      stop:()=>{},play:()=>false,wait:()=>{}
    },{bytes:Uint8Array.of(0,0)}),
    resourceView:{limit:0,basePointer:0x004a1110,mode:4},
    common,
    e5:{bytes:new Uint8Array(0x11c),dictionary:new Uint8Array()},
    graphics:{
      count:1,current:0,handles:[],width:[64],height:[80],
      flip:[0],bases:[0],baseAddress:0
    },
    draw:{
      currentSurface:0,deferred:false,surfaceWidth:[64],
      surfaceHeight:[80],
      dirty:{x:[0],y:[0],width:[0],height:[0]},
      drawModes:[0],drawMasks:[0],drawValues:[0],
      drawParametersA:[0],drawParametersB:[0]
    },
    blit:{
      currentSurface:0,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:0,bottom:0}],
      drawModes:[7],drawValues:[0],strides:[64]
    },
    partyRecord:(index:number)=>{
      const bytes=new Uint8Array(0x48);
      bytes[0x2a]=index===1?0:1;
      return {bytes};
    },
    imageListRecord:{bytes:imageListBytes},
    windowSubclass:{} as any
  };
  const calls:string[]=[];
  const host={
    dialogItem:(_dialog:unknown,id:number)=>{
      calls.push(`item:${id}`);return id;
    },
    textAt:()=> '',
    bytesAt:()=>new Uint8Array(),
    formatText:()=>new Uint8Array(),
    setWindowText:()=>true,
    setWindowTextBytes:()=>true,
    showWindow:(window:unknown,command:number)=>{
      calls.push(`show:${String(window)}:${command}`);
    },
    invalidateWindow:()=>{},
    iconSize:()=>({width:16,height:16,success:true}),
    setWindowPosition:(
      window:number,_x:number,_y:number,width:number,height:number,
      flags:number
    )=>calls.push(`position:${window}:${width}:${height}:${flags}`),
    isWindowVisible:()=>false,
    invalidateControl:()=>{},
    updateWindow:()=>{},
    parent:()=>1,
    clientToScreen:()=>true,
    screenToClient:()=>true,
    clientRect:()=>({left:10,top:20,right:50,bottom:60}),
    getInteger:()=>({value:-1,success:false}),
    setInteger:()=>true,
    windowText:()=> '',
    textBytes:(text:string)=>text.length,
    enableWindow:(window:unknown,enabled:boolean)=>
      calls.push(`enable:${String(window)}:${enabled}`),
    sendMessage:(
      _window:unknown,message:number,wParam:number,lParam:unknown
    )=>{
      calls.push(
        `send:${message}:${wParam}:`
        +(typeof lParam==='object'?JSON.stringify(lParam):String(lParam))
      );
      if(message===0x147)return 0;
      if(message===0x146)return 1;
      if(message===0x148)return 10;
      return 1;
    },
    focusedWindow:()=>0,
    invokeControllerSlot54:()=>{},
    allocate:()=>0,
    writeBytes:()=>{},
    lockSurface:()=>0,
    surfaceBytes:()=>new Uint8Array(5120),
    surfaceOffset:(_index:number,x:number,y:number)=>y*64+x,
    flush:()=>{},
    setParent:(window:unknown,parent:unknown)=>
      calls.push(`parent:${String(window)}:${String(parent)}`),
    setWindowPos:(
      window:unknown,_after:unknown,x:number,y:number,
      width:number,height:number,flags:number
    )=>calls.push(`windowpos:${String(window)}:${x}:${y}:${width}:${height}:${flags}`),
    moveWindow:(
      window:unknown,x:number,y:number,width:number,height:number,
      repaint:boolean
    )=>calls.push(`move:${String(window)}:${x}:${y}:${width}:${height}:${repaint}`),
    getDC:(window:unknown)=>{
      calls.push(`dc:${String(window)}`);return 'dc';
    },
    deviceCaps:()=>96,
    mulDiv:(value:number,numerator:number,denominator:number)=>
      Math.trunc(value*numerator/denominator),
    releaseDC:(window:unknown,dc:unknown)=>
      calls.push(`release:${String(window)}:${String(dc)}`),
    allocateRegistry:()=>({}),
    initializeRegistry:()=>{},
    setWindowProc:(window:number)=>
      0x900+window,
    allocateNode:(window:number,controller:unknown)=>{
      calls.push(`bind:${window}:${controller!==null}`);
      return {window,controller};
    }
  };
  return {state,host,calls};
}

it('initializes 0x469C60 image controls, portrait and party list in order',()=>{
  const {state,host,calls}=makeFixture();
  nativeInitializeEquipmentDialog(state,host);
  expect(calls.slice(0,9)).toEqual([
    'item:1410','bind:1410:true','position:1410:18:18:6',
    'item:1411','bind:1411:true','position:1411:18:18:6',
    'item:1412','bind:1412:true','position:1412:18:18:6'
  ]);
  expect(calls).toContain('parent:status:1076');
  expect(calls).toContain('windowpos:1076:-3:-1:66:82:12');
  expect(calls).toContain('move:status:0:0:64:80:false');
  expect(calls).toContain(
    'send:323:0:{"unitIndex":1,"address":4856752}'
  );
  expect(calls).toContain('send:334:0:0');
  expect(calls).toContain('send:339:4294967295:14');
  expect(calls.at(-1)).toBe('release:1098:dc');
  const data=new DataView(state.bytes.buffer);
  expect(data.getUint32(0x94,true)).toBe(0x900+0x582);
  expect(data.getUint32(0x98,true)).toBe(0x582);
  expect(data.getUint32(0x9c,true)).toBe(0x700);
});

it('initializes and centers the 0x46C43A dialog controller',()=>{
  const {state,host,calls}=makeFixture();
  const extension={bytes:new Uint8Array(0x14)};
  state.dialog=0x1111;
  const controllerHost={
    ...host,
    invokeExtensionSlot28:(record:{bytes:Uint8Array})=>{
      calls.push(`slot28:${record===extension}`);
    },
    windowRect:(window:number)=>window===0x1111
      ?{left:100,top:100,right:300,bottom:200}
      :{left:0,top:0,right:500,bottom:400},
    isIconic:()=>false,
    workArea:()=>({left:0,top:0,right:500,bottom:400}),
    centerWindowPosition:(
      window:number,x:number,y:number,flags:number
    )=>calls.push(`center:${window}:${x}:${y}:${flags}`)
  };
  nativeInitializeEquipmentDialogController({
    rootWindow:0x1111,ownerWindow:0x2222,extension,equipment:state
  },controllerHost);
  expect(calls[0]).toBe('item:1457');
  expect(calls[1]).toBe('slot28:true');
  const data=new DataView(extension.bytes.buffer);
  expect(data.getUint32(0x0c,true)).toBe(0x1111);
  expect(data.getUint32(0x10,true)).toBe(1457);
  expect(new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).getUint32(4,true)).toBe(0x1111);
  expect(calls.at(-1)).toBe('center:4369:150:150:5');
});
