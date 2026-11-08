import {expect,it} from 'vitest';
import {
  nativeAdjustListHeight,
  nativeBuildItemDescription,
  nativeCloseModalOnCommand,nativeCopyColumnLabel,
  nativeDispatchItemDialogMessage,nativeDispatchResultPanelMessage,
  nativeForwardEmbeddedModalMessage,nativeInitializeItemDialog,
  nativeInitializeEmbeddedModal,nativeInitializeModalDialog,
  nativeInitializeDualPanelDialog,
  nativeInitializeResultColumns,nativeInitializeResultList,
  nativeOpenMenuResultDialog,
  nativePositionModalNearCursor,nativeSelectModalResultPanel,
  nativeOpenIndexedDialog,nativeOpenParameterizedDialog,
  nativeOpenSelectorDialog,nativeDrawDialogBackground,
  nativeDispatchDialogMessage,nativeReadDialogSvcmnByte,
  nativeSetValidatedDialogValue,nativeOpenFixedDialog471080
  ,nativeOpenDialogResourceBa,nativeSetDialogPosition,nativeRunFixedDialogBa
} from '../../src/native/functions/modalDialog';
import type {NativeMenuOwnerNode} from '../../src/native/functions/menuOwner';
import {nativeCenterWindow} from '../../src/native/functions/toolbarControl';

function record(size=0x80,offset=0):NativeMenuOwnerNode{
  return {bytes:new Uint8Array(size)};
}

function write(bytes:Uint8Array,offset:number,value:number):void{
  new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
    .setUint32(offset,value,true);
}

function read(bytes:Uint8Array,offset:number):number{
  return new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
    .getUint32(offset,true);
}

it('toggles 0x46EDBA result panels through the native visibility branches',()=>{
  const controller=record();
  write(controller.bytes,0x28,0x11);
  write(controller.bytes,0x78,0x22);
  const calls:string[]=[];
  const host={
    isWindowVisible:(window:number)=>window===0x22,
    updateCharBold:()=>calls.push('bold'),
    showWindow:(window:number,command:number)=>
      calls.push(`show:${window}:${command}`)
  };
  nativeSelectModalResultPanel(controller,0,host);
  nativeSelectModalResultPanel(controller,1,host);
  expect(calls).toEqual([
    'bold','show:34:0','show:17:5',
    'show:17:0','show:34:5'
  ]);
});

it('opens result resource 0x14F and initializes generic modal fields',()=>{
  const controller=record();
  const calls:string[]=[];
  const host={
    openDialog:(_controller:unknown,resource:number,parent:unknown)=>{
      calls.push(`${resource.toString(16)}:${String(parent)}`);return resource;
    }
  };
  expect(nativeOpenMenuResultDialog(controller,'main',host)).toBe(0x14f);
  expect(nativeInitializeModalDialog(
    controller,'parent',0x11,0x22,0x149,0x33,host
  )).toBe(0x149);
  expect(calls).toEqual(['14f:main','149:parent']);
  expect([0xc,0x10,0x14].map(offset=>read(controller.bytes,offset)))
    .toEqual([0x33,0x11,0x22]);
});

it('forwards 0x46EE94 only when the embedded modal declines',()=>{
  const controller=record();
  write(controller.bytes,4,0x55);
  write(controller.bytes,0xc,0x77);
  const calls:string[]=[];
  let modalResult=0;
  const host={
    dispatchModal:(modal:number,window:number,message:number)=>{
      calls.push(`modal:${modal}:${window}:${message}`);return modalResult;
    },
    base:(message:number)=>{
      calls.push(`base:${message}`);return message;
    }
  };
  expect(nativeForwardEmbeddedModalMessage(
    controller,0x100,1,2,host
  )).toBe(0x100);
  modalResult=1;
  expect(nativeForwardEmbeddedModalMessage(
    controller,0x101,1,2,host
  )).toBe(1);
  expect(calls).toEqual([
    'modal:119:85:256','base:256','modal:119:85:257'
  ]);
});

it('closes 0x46F2E7 WM_COMMAND with the low word before base dispatch',()=>{
  const controller=record();
  write(controller.bytes,4,0x55);
  const calls:string[]=[];
  nativeCloseModalOnCommand(controller,0x111,0x12340007,9,{
    endDialog:(window,result)=>calls.push(`end:${window}:${result}`),
    base:(message)=>calls.push(`base:${message}`),
    dispatchModal:()=>0
  });
  nativeCloseModalOnCommand(controller,0x100,1,2,{
    endDialog:()=>calls.push('unexpected'),
    base:(message)=>calls.push(`base:${message}`),
    dispatchModal:()=>0
  });
  expect(calls).toEqual(['end:85:7','base:273','base:256']);
});

it('positions 0x46F9BA after owner restoration with native clamps',()=>{
  const owner=record();
  write(owner.bytes,4,0x55);
  const calls:string[]=[];
  nativePositionModalNearCursor(owner,{},{
    updateCharBold:()=>calls.push('bold'),
    parentWindow:()=>0x44,
    enableWindow:()=>undefined,
    ownerForWindow:()=>undefined,
    isWindow:()=>true,
    lookupMenuController:()=> 'modal',
    isModalMenuController:()=>true,
    allocateRegistry:()=>({head:undefined}),
    initializeRegistry:()=>undefined,
    bind:()=>undefined,
    cursor:(kind:number)=>`cursor:${kind}`,
    setCursor:()=>undefined,
    cursorPosition:()=>({x:900,y:500}),
    windowRect:()=>({left:0,top:0,right:100,bottom:50}),
    screenMetric:(index:number)=>index===0?1000:600,
    setWindowPosition:(window:number,x:number,y:number,flags:number)=>
      calls.push(`position:${window}:${x}:${y}:${flags}`),
    isWindowEnabled:()=>true,
    removeWindowController:()=>undefined,
    setWindowProc:()=>0
  } as any);
  expect(calls).toEqual(['bold','position:85:800:459:13']);
});

it('initializes 0x46F034 item detail fields and resource 0x149',()=>{
  const controller=record();
  const calls:string[]=[];
  const host={
    itemSubtype:(itemId:number)=>itemId===3?1:5,
    openDialog:(_controller:unknown,resource:number,parent:unknown)=>{
      calls.push(`open:${resource.toString(16)}:${String(parent)}`);return 1;
    }
  };
  nativeInitializeItemDialog(controller,3,4,5,'main',host);
  expect([...controller.bytes.slice(0xc,0x10)]).toEqual([3,200,4,5]);
  expect(read(controller.bytes,0x10)).toBe(1);
  nativeInitializeItemDialog(controller,9,4,5,'main',host);
  expect([...controller.bytes.slice(0xe,0x10)]).toEqual([0xff,0xff]);
  expect(calls).toEqual(['open:149:main','open:149:main']);
});

it('dispatches 0x46F0AC image-list and item-selection branches',()=>{
  const controller=record();
  write(controller.bytes,4,0x55);
  write(controller.bytes,0x14,0x77);
  controller.bytes[0xc]=1;
  controller.bytes[0xe]=2;
  controller.bytes[0xf]=3;
  const calls:string[]=[];
  const host={
    dispatchModal:(_modal:number,_window:number,message:number)=>{
      calls.push(`modal:${message}`);return 0;
    },
    initializeImageList:(value:number,index:number)=>
      calls.push(`list:${value}:${index}`),
    commitItemSelection:(selected:number,second:number,third:number)=>
      calls.push(`select:${selected}:${second}:${third}`),
    endDialog:(window:number,result:number)=>
      calls.push(`end:${window}:${result}`),
    base:(message:number)=>{
      calls.push(`base:${message}`);return message;
    }
  };
  nativeDispatchItemDialogMessage(controller,0x2b,0,0x123,host);
  nativeDispatchItemDialogMessage(controller,0x405,0,10,host);
  nativeDispatchItemDialogMessage(controller,0x405,0,300,host);
  expect(calls).toEqual([
    'modal:43','list:291:1','base:43',
    'modal:1029','select:1:2:3','end:85:10','base:1029',
    'modal:1029','end:85:300','base:1029'
  ]);
});

it('adjusts 0x4643DF list height and centers 0x4623A6 popups',()=>{
  const controller=record(0x20);
  write(controller.bytes,0x10,0x55);
  const calls:string[]=[];
  const listHost={
    showScrollBar:(window:number,show:boolean)=>
      calls.push(`scroll:${window}:${show}`),
    clientRect:()=>({left:0,top:0,right:100,bottom:100}),
    rowRect:()=>({left:0,top:0,right:10,bottom:20}),
    windowRect:()=>({left:0,top:0,right:50,bottom:60}),
    resizeWindow:(
      window:number,x:number,y:number,width:number,height:number,flags:number
    )=>calls.push(`size:${window}:${x}:${y}:${width}:${height}:${flags}`)
  };
  expect(nativeAdjustListHeight(controller,10,listHost)).toBe(100);
  expect(calls).toEqual(['scroll:85:false','size:85:0:0:50:160:14']);

  calls.length=0;
  nativeCenterWindow(0x55,0x44,{
    windowRect:(window:number)=>window===0x55
      ?{left:0,top:0,right:100,bottom:50}
      :{left:0,top:0,right:800,bottom:600},
    isVisible:()=>true,
    isIconic:()=>false,
    workArea:()=>({left:0,top:0,right:1000,bottom:800}),
    setWindowPosition:(window:number,x:number,y:number,flags:number)=>
      calls.push(`position:${window}:${x}:${y}:${flags}`)
  });
  expect(calls).toEqual(['position:85:350:275:5']);
});

it('copies 0x40BF82 item description blocks below item 0x44',()=>{
  const output=new Uint8Array(204);
  const block=new Uint8Array(200);
  block[0]=65;block[199]=66;
  nativeBuildItemDescription(output,3,{
    messageBlock:index=>{
      expect(index).toBe(0x99);return block;
    }
  });
  expect(output[0]).toBe(65);
  expect(output[199]).toBe(66);
  expect(output[200]).toBe(0);
  output.fill(0);
  nativeBuildItemDescription(output,0x44,{
    messageBlock:()=>{throw new Error('out-of-range item');}
  });
  expect(output[0]).toBe(0);
});

it('initializes 0x46EEE5 embedded list and parent resize order',()=>{
  const controller=record(0x40);
  write(controller.bytes,4,0x55);
  write(controller.bytes,0x1c,0x55);
  const calls:string[]=[];
  let dialogHeight=100;
  nativeInitializeEmbeddedModal(controller,{
    dialogItem:(_window:number,control:number)=>{
      calls.push(`item:${control}`);return control===0x5cf?0x11:0x22;
    },
    dispatchModal:(_modal,window,message,wParam,lParam)=>
      calls.push(`modal:${window}:${message}:${wParam}:${lParam}`),
    showScrollBar:()=>calls.push('scroll'),
    clientRect:()=>({left:0,top:0,right:100,bottom:100}),
    rowRect:()=>({left:0,top:0,right:10,bottom:20}),
    windowRect:(window:number)=>window===0x22
      ?{left:10,top:20,right:30,bottom:40}
      :window===0x44
        ?{left:0,top:0,right:800,bottom:600}
        :{left:0,top:0,right:200,bottom:dialogHeight},
    screenToClient:()=>({x:5,y:6}),
    resizeWindow:(
      window:number,x:number,y:number,width:number,height:number,flags:number
    )=>{
      if(window===0x55)dialogHeight=height;
      calls.push(`size:${window}:${x}:${y}:${width}:${height}:${flags}`);
    },
    mainWindow:()=>0x44,
    base:()=>0,
    isVisible:()=>true,
    isIconic:()=>false,
    workArea:()=>({left:0,top:0,right:1000,bottom:800}),
    setWindowPosition:(window:number,x:number,y:number,flags:number)=>
      calls.push(`position:${window}:${x}:${y}:${flags}`)
  });
  expect(calls).toEqual([
    'item:1487','modal:85:272:17:1487',
    'scroll','size:85:0:0:200:200:14',
    'item:2','size:34:5:106:0:0:13',
    'size:85:0:0:200:300:14',
    'position:85:300:150:5'
  ]);
});

it('initializes 0x472281 columns and resizes both header controls',()=>{
  expect([...nativeCopyColumnLabel(
    new Uint8Array(8),Uint8Array.from([65,66,0,67])
  )]).toEqual([65,66,0,0,0,0,0,0]);
  const calls:string[]=[];
  nativeInitializeResultColumns(0x56e,0x486c78,[0x5b1,0x3eb],{
    sendMessage:(window:number,message:number,wParam:number,lParam:number)=>{
      calls.push(`send:${window}:${message}:${wParam}:${lParam}`);
      return 0;
    },
    imageList:()=>{
      calls.push('image-list');return 0xabc;
    },
    columnLabels:()=>{
      calls.push('labels');
      return [Uint8Array.from([65,0]),Uint8Array.from([66,0])];
    },
    setColumn:(window:number,index:number,label:Uint8Array,mask:number)=>{
      calls.push(
        `column:${window}:${index}:${String.fromCharCode(label[0]!)}:${mask}`
      );
    },
    childRect:()=>{
      calls.push('child-rect');return {left:10,top:20,right:110,bottom:70};
    },
    setItemRect:()=>calls.push('item-rect'),
    dialogBaseUnits:()=>{
      calls.push('units');return {x:8,y:16};
    },
    isWindow:()=>true,
    resizeControl:(
      window:number,x:number,y:number,width:number,height:number,flags:number
    )=>calls.push(`resize:${window}:${x}:${y}:${width}:${height}:${flags}`)
  });
  expect(calls).toEqual([
    'send:1390:4907:0:262150','image-list','send:1390:4867:0:2748',
    'labels','column:1390:0:A:3','column:1390:1:B:3',
    'child-rect','item-rect','units',
    'resize:1457:9:21:101:49:12','resize:1003:9:21:101:49:12'
  ]);
});

it('initializes 0x46F161 result list in native control order',()=>{
  const controller=record(0x700);
  write(controller.bytes,4,0x55);
  write(controller.bytes,0xc,0x33);
  write(controller.bytes,0x14,0x77);
  const calls:string[]=[];
  const host={
    currency:()=>123,
    setDlgItemInt:(window:number,control:number,value:number,signed:boolean)=>
      calls.push(`int:${window}:${control}:${value}:${signed}`),
    dialogItem:(_window:number,control:number)=>{
      calls.push(`item:${control}`);return control;
    },
    allocateRegistry:()=>({head:undefined}),
    initializeRegistry:()=>calls.push('registry'),
    setWindowProc:()=>0x111,
    allocateNode:(window:number,controller:unknown)=>{
      calls.push(`bind:${window}`);return {window,controller};
    },
    sendMessage:(window:number,message:number,wParam:number,lParam:number)=>{
      calls.push(`send:${window}:${message}:${wParam}:${lParam}`);return 0;
    },
    imageList:()=>0xabc,
    columnLabels:()=>[Uint8Array.from([65,0]),Uint8Array.from([66,0])],
    setColumn:(window:number,index:number,label:Uint8Array,mask:number)=>
      calls.push(`column:${window}:${index}:${String.fromCharCode(label[0]!)}:${mask}`),
    childRect:()=>({left:0,top:0,right:100,bottom:50}),
    setItemRect:()=>calls.push('item-rect'),
    dialogBaseUnits:()=>({x:8,y:16}),
    isWindow:()=>true,
    resizeControl:(
      window:number,x:number,y:number,width:number,height:number,flags:number
    )=>calls.push(`resize:${window}:${x}:${y}:${width}:${height}:${flags}`),
    dispatchModal:(modal:number,window:number,message:number,wParam:number,lParam:number)=>
      calls.push(`modal:${modal}:${window}:${message}:${wParam}:${lParam}`),
    sendToolbarMessage:(message:number,wParam:number,state:Int32Array)=>{
      calls.push(`toolbar:${message}:${wParam}:${state[1]}:${state[7]}`);
      return 1;
    },
    enableWindow:(window:number,enabled:boolean)=>
      calls.push(`enable:${window}:${enabled}`),
    showWindow:(window:number,command:number)=>
      calls.push(`show:${window}:${command}`),
    systemMenu:()=>calls.push('menu') ?? 'menu',
    enableMenuItem:(_menu:unknown,command:number,flags:number)=>{
      calls.push(`menu-enable:${command.toString(16)}:${flags}`);
    },
    parentWindow:()=>0x44,
    windowRect:(window:number)=>window===0x44
      ?{left:0,top:0,right:800,bottom:600}
      :{left:0,top:0,right:200,bottom:100},
    isVisible:()=>true,
    isIconic:()=>false,
    workArea:()=>({left:0,top:0,right:1000,bottom:800}),
    setWindowPosition:(window:number,x:number,y:number,flags:number)=>
      calls.push(`position:${window}:${x}:${y}:${flags}`)
  } as any;
  nativeInitializeResultList(controller,{},host);
  expect(calls).toEqual([
    'int:85:1141:123:false','item:1390','registry','bind:1390',
    'item:1457','item:1003',
    'send:1390:4907:0:262150','send:1390:4867:0:2748',
    'column:1390:0:A:3','column:1390:1:B:3',
    'item-rect','resize:1457:-1:1:101:49:12',
    'resize:1003:-1:1:101:49:12',
    'send:1390:4876:0:0',
    'enable:1390:false','show:1003:0','show:1457:5',
    'modal:119:85:272:1457:1457',
    'toolbar:4103:0:0:51','item:2','enable:2:false',
    'menu','menu-enable:f060:1','position:85:300:250:5'
  ]);
});

it('switches 0x46EBC7 result panels from list notification -0x227',()=>{
  const controller=record();
  write(controller.bytes,4,0x55);
  write(controller.bytes,0x18,0x11);
  write(controller.bytes,0x28,0x33);
  write(controller.bytes,0x68,0x22);
  write(controller.bytes,0x78,0x44);
  const calls:string[]=[];
  const host={
    dispatchModal:(modal:number,window:number,message:number)=>{
      calls.push(`modal:${modal}:${window}:${message}`);return 0;
    },
    sendMessage:(window:number,message:number)=>{
      calls.push(`send:${window}:${message}`);return 1;
    },
    isWindowVisible:(window:number)=>window===0x33,
    updateCharBold:()=>calls.push('bold'),
    showWindow:(window:number,command:number)=>
      calls.push(`show:${window}:${command}`),
    base:(message:number)=>message
  };
  expect(nativeDispatchResultPanelMessage(
    controller,0x4e,0,{hwndFrom:0x99,idFrom:1,code:-0x227},host
  )).toBe(0x4e);
  expect(calls).toEqual([
    'modal:17:85:78','modal:34:85:78','send:153:4875',
    'bold','show:51:0','show:68:5'
  ]);
  calls.length=0;
  expect(nativeDispatchResultPanelMessage(controller,1,2,3,{
    ...host,dispatchModal:(modal:number,window:number,message:number)=>{
      calls.push(`modal:${modal}:${window}:${message}`);return 1;
    }
  })).toBe(1);
  expect(calls).toEqual(['modal:17:85:1']);
});

it('preserves the 0x47008D and 0x4700C4 bounded dialog entries',()=>{
  const calls:string[]=[];
  const host={dialogBox:(resource:number,parent:unknown)=>{
    calls.push(`dialog:${resource}:${String(parent)}`);
    return 0;
  }};
  const selector=record(0x2030);
  nativeOpenSelectorDialog(selector,'p',0x43,host);
  nativeOpenSelectorDialog(selector,'ignored',0x44,host);
  expect(selector.bytes[0x2024]).toBe(0x43);
  const indexed=record(0x30);
  nativeOpenIndexedDialog(indexed,'p',0x67,0x11,0x22,host);
  nativeOpenIndexedDialog(indexed,'ignored',0x68,0x33,0x44,host);
  expect([
    read(indexed.bytes,0x24),indexed.bytes[0x28],indexed.bytes[0x29]
  ]).toEqual([0x67,0x11,0x22]);
  expect(calls).toEqual(['dialog:285:p','dialog:167:p']);
});

it('opens 0x4701FB resource 0x14E and commits the returned handle',()=>{
  const controller=record(0x20);
  const calls:string[]=[];
  expect(nativeOpenParameterizedDialog(controller,1,2,'parent',{
    dialogBox:(resource,parent)=>{
      calls.push(`dialog:${resource}:${String(parent)}`);
      return 0x77;
    }
  })).toBe(0x77);
  expect([
    read(controller.bytes,4),read(controller.bytes,8),read(controller.bytes,0xc),
    read(controller.bytes,0x10),read(controller.bytes,0x14)
  ]).toEqual([0x77,0,1,2,0]);
  expect(calls).toEqual(['dialog:334:parent']);
});

it('draws the 0x4705D4 rectangle through system color 15',()=>{
  const controller=record(0x30);
  write(controller.bytes,0x18,0x10);
  write(controller.bytes,0x1c,0x20);
  write(controller.bytes,0x20,0x30);
  write(controller.bytes,0x24,0x40);
  const calls:string[]=[];
  nativeDrawDialogBackground(controller,'dc','window',{
    systemColor:index=>{calls.push(`color:${index}`);return 0x2a;},
    drawBackground:(_context,_window,color,mode,rect)=>{
      const bytes=rect as Uint8Array;
      calls.push(`draw:${color}:${mode}:${[...bytes]}`);
    },
    drawFrame:()=>{},
    drawFrameExtra:()=>{},
    drawPanel:()=>{}
  });
  expect(calls).toEqual([
    'color:15','draw:42:1:16,0,0,0,32,0,0,0,48,0,0,0,64,0,0,0'
  ]);
});

it('reads 0x470664 SVCMN at dialog index + 3',()=>{
  const controller=record(0x20);
  write(controller.bytes,0x10,0x101);
  const source=new Uint8Array(0x6c);
  source[4]=0x7b;
  expect(nativeReadDialogSvcmnByte(controller,{
    loadSvcmn:()=>source,
    writeSvcmn:()=>{}
  })).toBe(0x7b);
});

it('writes dialog +0x14 only through the 0x47024B SVCMN gate',()=>{
  const controller=record(0x20);
  write(controller.bytes,0x10,1);
  const source=new Uint8Array(0x6c);
  source[4]=1;
  nativeSetValidatedDialogValue(controller,0x55,{
    loadSvcmn:()=>source,
    writeSvcmn:()=>{}
  });
  expect(read(controller.bytes,0x14)).toBe(0x55);
  source[4]=0;
  nativeSetValidatedDialogValue(controller,0x77,{
    loadSvcmn:()=>source,
    writeSvcmn:()=>{}
  });
  expect(read(controller.bytes,0x14)).toBe(0x55);
});

it('opens 0x471080 resource 0x14D through the fixed parent',()=>{
  const calls:string[]=[];
  nativeOpenFixedDialog471080('controller',{
    parentWindow:()=>0x77,
    dialogBox:(resource,parent)=>{
      calls.push(`${resource}:${String(parent)}`);
      return 0;
    }
  });
  expect(calls).toEqual(['333:119']);
});

it('stores parent +0x50 before opening resource 0xBA',()=>{
  const controller=record(0x60);
  const calls:string[]=[];
  expect(nativeOpenDialogResourceBa(
    controller,'instance',0x1234,{
      dialogBox:(instance,resource,parent,procedure,parameter)=>{
        calls.push(
          `${String(instance)}:${resource.toString(16)}:${String(parent)}:`
          +`${procedure.toString(16)}:${read(parameter.bytes,0x50)}:`
          +`${parameter===controller}`
        );
        return 7;
      }
    }
  )).toBe(7);
  expect(calls).toEqual(['instance:ba:4660:47ae9c:4660:true']);
});

it('runs the complete 0x47AF8A fixed dialog lifetime',()=>{
  const global={count:0};
  const toolbar={count:0,values:undefined as Uint32Array|undefined};
  let local:NativeMenuOwnerNode|undefined;
  const calls:string[]=[];
  nativeRunFixedDialogBa('instance',0x1234,global,toolbar,{
    initializeControlExtension:()=>{},
    release:()=>{},
    setVtable:()=>{},
    releaseExtra:()=>{},
    destroyExtension:()=>{},
    remove:()=>{},
    setWindowProc:()=>0,
    releaseRegistry:()=>{},
    dialogBox:(
      instance:unknown,resource:number,parent:unknown,
      procedure:number,parameter:{bytes:Uint8Array}
    )=>{
      local=parameter;
      write(parameter.bytes,4,0x1234);
      write(parameter.bytes,8,0x55);
      calls.push(
        `${String(instance)}:${resource.toString(16)}:${parent}:`
        +`${procedure.toString(16)}:${read(parameter.bytes,0x50)}`
      );
      return 0;
    }
  } as any);
  expect(calls).toEqual(['instance:ba:4660:47ae9c:4660']);
  expect(local).toBeDefined();
  expect(read(local!.bytes,0)).toBe(0x486f00);
  expect(read(local!.bytes,4)).toBe(0x1234);
  expect(read(local!.bytes,8)).toBe(0x55);
  expect(global.count).toBe(0);
  expect(toolbar.count).toBe(11);
  expect([...(toolbar.values??[])]).toEqual(
    [0,1,2,3,4,5,6,7,8,9,10]
  );
});

it('writes 0x4703F5 relative position and invokes window placement',()=>{
  const controller=record(0x24);
  write(controller.bytes,4,0x1234);
  const calls:string[]=[];
  nativeSetDialogPosition(controller,-3,17,{
    setWindowPosition:(window,x,y,width,height,flags)=>
      calls.push(`${window}:${x}:${y}:${width}:${height}:${flags}`)
  });
  expect([read(controller.bytes,0x18),read(controller.bytes,0x1c)])
    .toEqual([0xfffffffd,17]);
  expect(calls).toEqual(['4660:-3:17:0:0:5']);
});

it('dispatches 0x470686 messages through native vtable slots',()=>{
  const calls:string[]=[];
  const host={
    invoke:(_controller:unknown,slot:number,...args:number[])=>{
      calls.push(`${slot}:${args.join(':')}`);
      return slot;
    }
  };
  expect(nativeDispatchDialogMessage('c',5,2,0x12345678,host)).toBe(4);
  expect(nativeDispatchDialogMessage('c',0x115,0x00020003,0,host)).toBe(4);
  expect(nativeDispatchDialogMessage('c',0x214,7,8,host)).toBe(0x28);
  expect(calls).toEqual([
    '44:22136:4660','4:5:2:305419896',
    '48:3:2','4:277:131075:0',
    '40:7:8'
  ]);
});

it('initializes 0x46EC96 dual panels and binds result list',()=>{
  const controller=record(0x80);
  write(controller.bytes,4,0x55);
  write(controller.bytes,0x18,0x11);
  write(controller.bytes,0x28,0x33);
  write(controller.bytes,0x68,0x22);
  write(controller.bytes,0x78,0x44);
  const calls:string[]=[];
  const host={
    mainWindow:()=>0x44,
    windowRect:(window:number)=>window===0x44
      ?{left:0,top:0,right:800,bottom:600}
      :{left:0,top:0,right:200,bottom:100},
    isVisible:()=>true,
    isIconic:()=>false,
    workArea:()=>({left:0,top:0,right:1000,bottom:800}),
    setWindowPosition:(window:number,x:number,y:number,flags:number)=>
      calls.push(`position:${window}:${x}:${y}:${flags}`),
    dialogItem:(_window:number,control:number)=>{
      calls.push(`item:${control}`);return control;
    },
    dispatchModal:(modal:number,_window:number,message:number,wParam:number,lParam:number)=>
      calls.push(`modal:${modal}:${message}:${wParam}:${lParam}`),
    allocateRegistry:()=>({head:undefined}),
    initializeRegistry:()=>calls.push('registry'),
    setWindowProc:()=>0x111,
    allocateNode:(window:number,controller:unknown)=>{
      calls.push(`bind:${window}`);return {window,controller};
    },
    resultColumnLabel:(index:number)=>Uint8Array.from([65+index,0]),
    setColumn:(window:number,index:number,label:Uint8Array,mask:number)=>
      calls.push(`column:${window}:${index}:${String.fromCharCode(label[0]!)}:${mask}`),
    sendMessage:(window:number,message:number)=>
      calls.push(`send:${window}:${message}`),
    isWindowVisible:(window:number)=>window===0x44,
    updateCharBold:()=>calls.push('bold'),
    showWindow:(window:number,command:number)=>
      calls.push(`show:${window}:${command}`)
  } as any;
  nativeInitializeDualPanelDialog(controller,{},host);
  expect(calls).toEqual([
    'position:85:300:250:5',
    'item:1026','modal:17:272:1026:1026',
    'item:1027','modal:34:272:1027:1027',
    'item:1029','registry','bind:1029',
    'column:1029:0:A:1','column:1029:1:B:1',
    'send:1029:4876','bold','show:68:0','show:51:5'
  ]);
});
