import {expect,it} from 'vitest';
import {
  nativeInitializeAlternateResultList,
  nativeInitializeEquipmentPageList,
  nativeInitializeResultListController,nativeSwitchAlternateEquipmentPage,
  nativeSwitchEquipmentPage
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
    allocateNode:(window:number,controller:unknown)=>{
      calls.push('bind');return {window,controller};
    }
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

it('initializes 0x46B931 alternate result columns without final notify',()=>{
  const calls:string[]=[];
  const state={
    rootWindow:0x1111,ownerWindow:0x2222,
    extension:{window:0,oldWindowProc:0,controller:'list'},
    windowSubclass:{} as any
  };
  nativeInitializeAlternateResultList(state,{
    money:7,byte6:0,byte12:0
  },{
    centerWindowHost:()=>({
      windowRect:()=>({left:0,top:0,right:100,bottom:100}),
      isVisible:()=>true,isIconic:()=>false,
      workArea:()=>({left:0,top:0,right:300,bottom:300}),
      setWindowPosition:()=>calls.push('center')
    }),
    dialogItem:(_dialog:unknown,id:number)=>id,
    setDlgItemInt:()=>{calls.push('money');return true;},
    sendMessage:(_window:number,message:number)=>{
      calls.push(`send:${message}`);return 0;
    },
    imageList:()=>0x700,
    columnLabels:()=>[Uint8Array.of(65),Uint8Array.of(66)],
    setColumn:()=>{},
    childRect:()=>({left:0,top:0,right:100,bottom:20}),
    setItemRect:()=>{},
    dialogBaseUnits:()=>({x:8,y:16}),
    isWindow:()=>false,
    resizeControl:()=>{},
    allocateRegistry:()=>({}),
    initializeRegistry:()=>{},
    setWindowProc:()=>1,
    allocateNode:(window:number,controller:unknown)=>{
      calls.push('bind');return {window,controller};
    }
  } as any);
  expect(calls).toEqual([
    'center','money','bind','send:4907','send:4867'
  ]);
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

it('switches 0x46B9DC alternate equipment pages',()=>{
  const bytes=new Uint8Array(0x700);
  const data=new DataView(bytes.buffer);
  data.setUint32(0,0x1111,true);
  data.setUint32(0x1c,0x2222,true);
  data.setUint32(0x6b0,0x3333,true);
  bytes[8]=1;
  const calls:string[]=[];
  const state={
    bytes,sound:new NativeSoundState({
      stop:()=>{},play:()=>false,wait:()=>{}
    },{bytes:Uint8Array.of(0,0)})
  };
  nativeSwitchAlternateEquipmentPage(state,0,{
    isWindowVisible:()=>true,
    showWindow:(window,command)=>calls.push(`${window}:${command}`)
  });
  expect(calls).toEqual(['13107:0','8738:5']);
  calls.length=0;
  nativeSwitchAlternateEquipmentPage(state,1,{
    isWindowVisible:()=>true,
    showWindow:(window,command)=>calls.push(`${window}:${command}`)
  });
  expect(calls).toEqual(['8738:0','13107:5']);
  expect(bytes[8]).toBe(1);
});

it('initializes the 0x46B32A command, item pool, selection and tab chain',()=>{
  const bytes=new Uint8Array(0x54+200*8);
  const data=new DataView(bytes.buffer);
  data.setUint32(0x10,0x1111,true);
  const common={bytes:new Uint8Array(0x400).fill(0xff)};
  const toolbar={count:0,values:undefined};
  const selection={selected:3};
  const state={
    bytes,outputAddress:0x004a0000,toolbar,selection,
    selectedImageList:{bytes:Uint8Array.of(0,8,0,0)},
    types:Array(6).fill(0) as number[],
    tables:{
      itemRecord:()=>({bytes:new Uint8Array(0x19).fill(0xff)}),
      characterRecord:()=>({bytes:new Uint8Array(0x48)}),
      classGrowth:()=>1
    }
  };
  const calls:string[]=[];
  const host={
    sendMessage:(
      _window:number,message:number,wParam:number,lParam:number
    )=>{
      calls.push(`sendMessage:${message}:${wParam}:${lParam}`);return 0;
    },
    endDialog:()=>{},
    sendToolbar:(message:number,wParam:number)=> {
      calls.push(`toolbar:${message}:${wParam}`);return -1;
    },
    sendList:(window:number,message:number,wParam:number,lParam:number)=>{
      calls.push(`sendMessage:${message}:${wParam}:${lParam}`);
      return 0;
    },
    release:()=>{},
    commonRecord:()=>common,
    clientWidth:()=>60,
    itemWidth:()=>10,
    showWindow:()=>{},
    mulDiv:(
      value:number,numerator:number,denominator:number
    )=>Math.trunc(value*numerator/denominator),
    setColumn:(_window:number,index:number,label:string,align:number)=>
      calls.push(`column:${index}:${label}:${align}`),
    setFocus:(window:number)=>calls.push(`focus:${window}`),
    onSelectionChange:(value:number)=>calls.push(`selection:${value}`)
  };
  nativeInitializeEquipmentPageList(state,host);
  expect(toolbar.count).toBe(6);
  expect(bytes[0x14]).toBe(6);
  expect(selection.selected).toBe(-1);
  expect(calls).toContain('sendMessage:4099:1:2048');
  expect(calls.filter(value=>value.startsWith('column:')).length).toBe(6);
  expect(calls).toContain('selection:0');
  expect(calls.at(-1)).toBe('focus:4369');
  expect(bytes.slice(0x54,0x5c)).toEqual(
    Uint8Array.of(0xff,0,0xff,0xff,1,0,0,0)
  );
});
