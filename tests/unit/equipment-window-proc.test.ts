import {expect,it} from 'vitest';
import {
  nativeEquipmentWindowProc,type NativeEquipmentWindowProcHost
} from '../../src/native/functions/equipmentWindowProc';
import {NativeSoundState} from '../../src/native/functions/sound';

function fixture(){
  const extension=new Uint8Array(0x14);
  new DataView(extension.buffer).setUint32(0,0x00488000,true);
  const equipment={
    bytes:new Uint8Array(0xcc),dialog:0x1111,statusWindow:0x3333,
    character:{bytes:new Uint8Array(0x40)},items:[],classes:[],
    classMove:5,selectedSlot:0,currentItemId:1,
    tables:{
      itemRecord:()=>({bytes:new Uint8Array(0x19)}),
      characterRecord:()=>({bytes:new Uint8Array(0x48)}),
      classGrowth:()=>1
    },
    controller:0x4444,
    sound:new NativeSoundState({
      stop:()=>{},play:()=>false,wait:()=>{}
    },{bytes:Uint8Array.of(0,0)}),
    resourceView:{limit:0,basePointer:0x004a1110,mode:4},
    common:{bytes:new Uint8Array(0x12)},
    e5:{bytes:new Uint8Array(0x11c),dictionary:new Uint8Array()},
    graphics:{
      count:1,current:0,handles:[],width:[64],height:[80],
      flip:[0],bases:[0],baseAddress:0
    },
    draw:{
      currentSurface:0,deferred:false,surfaceWidth:[64],
      surfaceHeight:[80],dirty:{x:[0],y:[0],width:[0],height:[0]},
      drawModes:[0],drawMasks:[0],drawValues:[0],
      drawParametersA:[0],drawParametersB:[0]
    },
    blit:{
      currentSurface:0,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:0,bottom:0}],
      drawModes:[7],drawValues:[0],strides:[64]
    },
    partyRecord:()=>({bytes:new Uint8Array(0x48)}),
    imageListRecord:{bytes:new Uint8Array(4)},
    windowSubclass:{} as any
  };
  new DataView(equipment.bytes.buffer).setUint32(4,0x1111,true);
  const state={
    rootWindow:0x1111,ownerWindow:0x2222,
    extension:{bytes:extension},equipment,
    measurement:{bytes:new Uint8Array(0x14)},
    hideDetach:{window:0x3333,parent:0x5555},
    ownerDraw:{
      equipment,initialized:true,
      drawItem:()=>({
        bytes:new Uint8Array(0x30),context:'draw-dc'
      }),
      tiles:[
        {bytes:new Uint8Array(0x38)},
        {bytes:new Uint8Array(0x38)}
      ] as const,
      modeRecord:{bytes:new Uint8Array(4)},
      palette:{bytes:new Uint8Array(4)}
    }
  };
  const calls:string[]=[];
  let capture:unknown=0;
  const host={
    callBaseProcedure:(
      vtable:number,_window:unknown,message:number,
      wParam:number,lParam:number
    )=>{
      calls.push(`base:${vtable.toString(16)}:${message}:${wParam}:${lParam}`);
      return 0;
    },
    invokeEquipmentSlot0:()=>{},
    invokeEquipmentSlot8:(value:number)=>calls.push(`slot8:${value}`),
    invokeEquipmentSlot12:(value:number)=>calls.push(`slot12:${value}`),
    endDialog:(window:number,result:number)=>
      calls.push(`end:${window}:${result}`),
    captureWindow:()=>capture,
    releaseCapture:()=>{
      calls.push('release');
      capture=0;
    },
    focusedWindow:()=>0,
    windowStyle:(window:unknown)=>window===0x1111?0x80000000:0,
    parentWindow:()=>0,
    modalOwner:()=>0,
    setCapture:(window:unknown)=>{
      capture=window;calls.push(`capture:${String(window)}`);
    },
    invokeCaptureSlot4:(value:number)=>calls.push(`slot4:${value}`),
    cursorPosition:()=>({x:1,y:1}),
    windowFromPoint:()=>0x1111,
    isWindowEnabled:()=>true,
    windowRectPixels:()=>({
      left:0,top:0,right:0,bottom:0
    }),
    pointInRect:(rect:{right:number})=>rect.right>0,
    dialogItem:(_dialog:unknown,id:number)=>id,
    clientRect:()=>({left:0,top:0,right:120,bottom:20}),
    getContext:()=> 'dc',
    releaseContext:()=>{},
    verticalResolution:()=>96,
    mulDiv:(value:number,numerator:number,denominator:number)=>
      Math.trunc(value*numerator/denominator),
    refresh:(mode:number)=>calls.push(`refresh:${mode}`),
    drawSurfaceFrame:()=>calls.push('frame'),
    setInk:(value:number,primary:number,secondary:number)=>
      calls.push(`ink:${value}:${primary}:${secondary}`),
    setParent:(window:unknown,parent:unknown)=>
      calls.push(`parent:${String(window)}:${String(parent)}`),
    showWindow:()=>{},
    call:(address:string)=>{
      calls.push(`call:${address}`);return 9;
    },
    ownerDrawHost:()=>({
      dialogItem:()=>0x1111,
      sendMessage:()=>0,
      cursorPosition:()=>({x:0,y:0}),
      isWindowEnabled:()=>true,
      pointInRect:()=>false
    })
  } as unknown as NativeEquipmentWindowProcHost;
  return {state,host,calls,setCapture:(value:unknown)=>{capture=value;}};
}

it('routes 0x46C065 base, commands, close and draw messages',()=>{
  const {state,host,calls}=fixture();
  expect(nativeEquipmentWindowProc(
    state,0x1111,0x111,2,0,host
  )).toBe(0);
  expect(calls).toContain('end:4369:0');
  calls.length=0;
  expect(nativeEquipmentWindowProc(
    state,0x1111,2,0,0,host
  )).toBe(0);
  expect(calls.slice(1)).toEqual([
    'refresh:16','frame','ink:0:31:0','refresh:0','parent:13107:21845'
  ]);
  expect(new DataView(
    state.equipment.bytes.buffer,
    state.equipment.bytes.byteOffset,state.equipment.bytes.byteLength
  ).getUint32(4,true)).toBe(0);
  calls.length=0;
  expect(nativeEquipmentWindowProc(
    state,0x1111,0x2c,0x44a,0,host
  )).toBe(1);
  const measurement=new DataView(state.measurement.bytes.buffer);
  expect(measurement.getInt32(0x0c,true)).toBe(120);
  expect(measurement.getInt32(0x10,true)).toBe(14);
  calls.length=0;
  expect(nativeEquipmentWindowProc(
    state,0x1111,0x2b,0,0,host
  )).toBe(0);
});

it('routes 0x46C065 set-cursor and captured button messages',()=>{
  const {state,host,calls,setCapture}=fixture();
  expect(nativeEquipmentWindowProc(
    state,0x1111,0x20,0,0xffff,host
  )).toBe(0);
  calls.length=0;
  setCapture(0x1111);
  expect(nativeEquipmentWindowProc(
    state,0x1111,0x202,0,0,host
  )).toBe(0);
  expect(calls).toContain('slot8:3');
  expect(calls).toContain('release');
  calls.length=0;
  setCapture(0x1111);
  expect(nativeEquipmentWindowProc(
    state,0x1111,0x205,0,0,host
  )).toBe(0);
  expect(calls).toContain('slot12:3');
});

it('passes 0x46C065 non-zero base dispatch through',()=>{
  const {state,host}=fixture();
  host.callBaseProcedure=(
    _vtable:number,_window:unknown,_message:number,
    _wParam:number,_lParam:number
  )=>1;
  expect(nativeEquipmentWindowProc(
    state,0x1111,0x123,0,0,host
  )).toBe(1);
});
