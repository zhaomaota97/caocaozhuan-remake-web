import {expect,it} from 'vitest';
import {
  nativeInitializeResultListController,nativeSwitchEquipmentPage
} from '../../src/native/functions/equipmentWindowStates';
import {NativeSoundState} from '../../src/native/functions/sound';

it('initializes 0x46AEB8 result list before money and column updates',()=>{
  const calls:string[]=[];
  const extension={
    window:0,oldWindowProc:0,controller:'list-controller'
  };
  const state={
    rootWindow:0x1111,ownerWindow:0x2222,extension,
    windowSubclass:{} as any
  };
  const host={
    centerWindowHost:()=>({
      windowRect:(window:number)=>window===0x1111
        ?{left:20,top:20,right:220,bottom:120}
        :{left:0,top:0,right:500,bottom:400},
      isVisible:()=>true,isIconic:()=>false,
      workArea:()=>({left:0,top:0,right:500,bottom:400}),
      setWindowPosition:(window:number,x:number,y:number)=>
        calls.push(`center:${window}:${x}:${y}`)
    }),
    dialogItem:(_dialog:unknown,id:number)=>{
      calls.push(`item:${id}`);return id;
    },
    setDlgItemInt:(
      _dialog:unknown,id:number,value:number,signed:boolean
    )=>{
      calls.push(`int:${id}:${value}:${signed}`);return true;
    },
    sendMessage:(
      _window:number,message:number,wParam:number,lParam:number
    )=>{
      calls.push(`send:${message}:${wParam}:${lParam}`);return 1;
    },
    imageList:()=>0x700,
    columnLabels:()=>[Uint8Array.of(65),Uint8Array.of(66)],
    setColumn:(
      _window:number,index:number,label:Uint8Array,mask:number
    )=>calls.push(`column:${index}:${label[0]}:${mask}`),
    childRect:()=>({left:0,top:0,right:100,bottom:20}),
    setItemRect:()=>{},
    dialogBaseUnits:()=>({x:8,y:16}),
    isWindow:()=>true,
    resizeControl:(
      window:number,x:number,y:number,width:number,height:number,
      flags:number
    )=>calls.push(`resize:${window}:${x}:${y}:${width}:${height}:${flags}`),
    allocateRegistry:()=>({}),
    initializeRegistry:()=>{},
    setWindowProc:(window:number)=>{
      calls.push(`proc:${window}`);return 0x900;
    },
    bind:()=>calls.push('bind')
  };
  nativeInitializeResultListController(
    state,{money:1234,byte6:0,byte12:0},host
  );
  expect(calls.slice(0,6)).toEqual([
    'center:4369:150:150','int:1141:1234:false',
    'item:1389','proc:1389','bind','item:1457'
  ]);
  expect(calls).toContain('column:0:65:3');
  expect(calls).toContain('column:1:66:3');
  expect(calls.at(-1)).toBe('send:4876:0:0');
});

it('switches 0x46AF6E pages and records the native mode byte',()=>{
  const bytes=new Uint8Array(0x100);
  const data=new DataView(bytes.buffer);
  data.setUint32(0,0x1111,true);
  data.setUint32(0x1c,0x2222,true);
  data.setUint32(0xf0,0x3333,true);
  bytes[8]=1;
  const calls:string[]=[];
  const popup={
    bytes:new Uint8Array(0x30),statusWindow:0x4444
  };
  new DataView(popup.bytes.buffer).setUint32(4,0x1111,true);
  const popupHost={
    dialogItem:(_dialog:unknown,id:number)=>id,
    enableWindow:(_window:unknown,enabled:boolean)=>
      calls.push(`enable:${enabled}`),
    showWindow:(_window:unknown,command:number)=>
      calls.push(`popup-show:${command}`),
    sendMessage:()=>0,
    clientRectInParent:()=>({left:0,top:0,right:1,bottom:1}),
    invalidate:()=>{},
    updateWindow:()=>{}
  };
  const state={
    bytes,
    popup,
    sound:new NativeSoundState({
      stop:()=>{},play:()=>false,wait:()=>{}
    },{bytes:Uint8Array.of(0,0)}),
    popupHost
  };
  nativeSwitchEquipmentPage(state,0,{
    isWindowVisible:()=>true,
    showWindow:(window:unknown,command:number)=>
      calls.push(`show:${String(window)}:${command}`)
  });
  expect(bytes[8]).toBe(0);
  expect(calls).toContain('show:8738:5');
  expect(calls).toContain('show:13107:0');
  calls.length=0;
  nativeSwitchEquipmentPage(state,1,{
    isWindowVisible:()=>true,
    showWindow:(window:unknown,command:number)=>
      calls.push(`show:${String(window)}:${command}`)
  });
  expect(bytes[8]).toBe(1);
  expect(calls).toContain('popup-show:0');
  expect(calls).toContain('show:8738:0');
  expect(calls).toContain('show:13107:5');
});
