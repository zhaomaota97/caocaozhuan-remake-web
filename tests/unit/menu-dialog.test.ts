import {expect,it} from 'vitest';
import {
  nativeDispatchMenuObjectMessage,nativeMenuDialogWindowProc,
  nativeOpenDialog145,nativeOpenDialog147,nativeOpenDialog148,nativeOpenDialog149,
  nativeOpenItemMenuDialog,nativeOpenMenuDialog,
  nativeOpenSaveLoadDialog,nativeOpenStrategyMenuDialog,
  nativePositionMenuPopup,
  nativeCreateMenuDialog,nativeDestroyMenuFlashDialog,
  nativeInitializeMenuFlashDialog,nativeMenuFlashDialogProc,
  nativeReleaseMenuController,nativeRestoreMenuCompanion,
  nativeActivateMenuDialog,nativeCenterMenuDialog,
  nativeDispatchMenuButton,nativeLookupMenuController,
  nativeCloseMenuDialog,nativeFormatMenuItemQuantity,
  nativeInitializeMenuNumeric,nativeRenderMenuFormat,
  nativeRenderMenuLines,
  nativeDispatchMenuMainFlow,
  nativeRunMenuFlashLoop,nativeRunMenuDialogFlow,
  nativeUpdateMenuNumericValue,nativeDispatchMenuNumericMessage,
  nativeInitializeMenuNumericDialog,nativeEndMenuNumericDialog,
  nativeSetFormattedDialogText,
  nativeRunMenu145Dialog,nativeRunStrategyMenuWrapper,
  nativeDrawMenuText,nativeMenuTextMouseAction,nativeWaitForMenuAction,
  type NativeMenuController,
  type NativeMenuObjectHost
} from '../../src/native/functions/menuDialog';
import {createNativeTextState} from '../../src/native/functions/textState';

it('preserves 0x42C56B/42C8B0 mouse-gated DBCS text drawing',()=>{
  const text=createNativeTextState();
  const textView=new DataView(text.bytes.buffer);
  textView.setInt32(0x0c,0,true);
  textView.setInt32(0x10,0x40,true);
  textView.setInt32(0x14,0,true);
  textView.setInt32(0x18,0xff,true);
  const calls:string[]=[];
  let now=0;
  const mouseState={bytes:new Uint8Array(0x40),window:'window'};
  const host={
    timer:{value:0},
    mouseState,
    mouse:{
      pumpOne:()=>calls.push('mouse-pump'),
      activeWindow:()=>'window',
      mainWindow:()=>'window',
      cursorPosition:()=>({x:4,y:5}),
      screenToClient:()=>({x:2,y:3}),
      clientRect:()=>({left:0,top:0,right:20,bottom:20})
    },
    nowMs:()=>now+=60,
    pump:()=>calls.push('pump'),
    text,
    textHost:{
      nativePaceAnimatedFrameCount:(count:number)=>calls.push(`pace:${count}`),
      drawGlyph:(glyph:{code:number;x:number;y:number})=>{
        calls.push(`glyph:${glyph.code}:${glyph.x}:${glyph.y}`);
        return 0;
      }
    }
  };
  expect(nativeMenuTextMouseAction(host)).toBe(0);
  expect(nativeDrawMenuText(
    10,20,Uint8Array.of(0x41,0xa1,0xa2,0x0a,0x42),1,host
  )).toBe(4);
  expect(calls).toContain('glyph:65:10:20');
  expect(calls).toContain('glyph:41378:11:20');
  expect(host.timer.value).toBeGreaterThan(0);
});

it('pumps after each 0x42C600 nonzero mouse-action result',()=>{
  const calls:string[]=[];
  const mouseState={bytes:new Uint8Array(0x40),window:'window'};
  new DataView(mouseState.bytes.buffer).setUint32(0x28,1,true);
  nativeWaitForMenuAction({
    timer:{value:0},
    mouseState,
    mouse:{
      pumpOne:()=>calls.push('mouse-pump'),
      activeWindow:()=>'window',
      mainWindow:()=>'window',
      cursorPosition:()=>({x:4,y:5}),
      screenToClient:()=>({x:2,y:3}),
      clientRect:()=>({left:0,top:0,right:20,bottom:20})
    },
    nowMs:()=>0,
    pump:()=>{
      calls.push('pump');
      if(calls.filter(call=>call==='pump').length===2){
        new DataView(mouseState.bytes.buffer).setUint32(0x28,0,true);
      }
    }
  });
  expect(calls).toEqual([
    'pump','mouse-pump','pump','pump','mouse-pump'
  ]);
});

it('opens 0x145/147/148/149 modal resources with native callbacks',()=>{
  const calls:string[]=[];
  const cases=[
    [nativeOpenDialog145,0x54,0x145,0x0046d00b],
    [nativeOpenDialog147,0x04,0x147,0x0046ce1c],
    [nativeOpenDialog148,0x04,0x148,0x0046cf36],
    [nativeOpenDialog149,0x04,0x149,0x0046cea9]
  ] as const;
  for(const [open,offset,resource,procedure] of cases){
    const controller:NativeMenuController={bytes:new Uint8Array(0x60)};
    expect(open(controller,'instance',0x1234,{
      dialogBox:(instance,actualResource,parent,actualProcedure,parameter)=>{
        const value=new DataView(controller.bytes.buffer)
          .getUint32(offset,true);
        calls.push(
          `${String(instance)}:${actualResource.toString(16)}:`
          +`${String(parent)}:${actualProcedure.toString(16)}:`
          +`${value}:${parameter===controller}`
        );
        return actualResource;
      }
    })).toBe(resource);
  }
  expect(calls).toEqual([
    'instance:145:4660:46d00b:4660:true',
    'instance:147:4660:46ce1c:4660:true',
    'instance:148:4660:46cf36:4660:true',
    'instance:149:4660:46cea9:4660:true'
  ]);
});

it('preserves native menu flash dialog lifecycle calls',()=>{
  const controller:NativeMenuController={bytes:new Uint8Array(0x30)};
  const calls:string[]=[];
  const createHost={
    createDialog:(resource:number,parent:unknown,value:NativeMenuController)=>{
      calls.push(`create:${resource}:${String(parent)}:${value.bytes.length}`);
      return 'dialog';
    }
  };
  expect(nativeCreateMenuDialog(controller,'parent',createHost)).toBe('dialog');
  expect(nativeInitializeMenuFlashDialog(
    controller,'parent',0x1234,createHost
  )).toBe('dialog');
  expect(new DataView(controller.bytes.buffer).getUint32(0x24,true))
    .toBe(0x1234);
  expect(calls).toEqual([
    'create:345:parent:48','create:345:parent:48'
  ]);

  new DataView(controller.bytes.buffer).setUint32(4,0x5678,true);
  const state:{controller:unknown|undefined}={controller:undefined};
  const flashHost={
    attachController:(value:unknown)=>calls.push(`attach:${String(value)}`),
    close:(
      _controller:unknown,_window:unknown,message:number,
      wParam:number,lParam:number
    )=>
      calls.push(`close:${message}:${wParam}:${lParam}`),
    dispatch:()=>{calls.push('dispatch');return 9;}
  };
  expect(nativeMenuFlashDialogProc(
    state,'dialog',0x110,1,2,flashHost
  )).toBe(9);
  expect(nativeMenuFlashDialogProc(
    state,'dialog',2,3,4,flashHost
  )).toBe(0);
  expect(calls.slice(-4)).toEqual([
    'attach:dialog','dispatch','close:2:3:4','attach:undefined'
  ]);
});

it('preserves native menu dialog teardown and companion restoration',()=>{
  const controller:NativeMenuController={bytes:new Uint8Array(0x30)};
  new DataView(controller.bytes.buffer).setUint32(4,0x5678,true);
  const calls:string[]=[];
  const host={
    parentWindow:(window:unknown)=>{calls.push(`parent:${window}`);return 'main';},
    activateWindow:(window:unknown)=>calls.push(`active:${window}`),
    destroyWindow:(window:unknown)=>calls.push(`destroy:${window}`),
    destroyController:(_controller:NativeMenuController,value:number)=>
      calls.push(`controller:${value}`),
    hideWindow:(window:unknown)=>calls.push(`hide:${window}`),
    setParent:(window:unknown,parent:unknown)=>
      calls.push(`set-parent:${window}:${parent}`),
    finish:()=>calls.push('finish')
  };
  nativeDestroyMenuFlashDialog(controller,host);
  nativeReleaseMenuController(controller,host);
  nativeRestoreMenuCompanion(
    controller,'companion','main',host
  );
  expect(calls).toEqual([
    'parent:22136','active:main','destroy:22136',
    'controller:22136','hide:companion',
    'set-parent:companion:main','finish'
  ]);
  expect(new DataView(controller.bytes.buffer).getUint32(4,true)).toBe(0);
});

it('preserves native menu lookup, button dispatch and activation',()=>{
  const calls:string[]=[];
  expect(nativeLookupMenuController(false,7,{
    lookup:()=>99
  })).toBe(0);
  expect(nativeLookupMenuController(true,7,{
    lookup:window=>{calls.push(`lookup:${window}`);return 99;}
  })).toBe(99);
  nativeDispatchMenuButton(0x111,1,{
    invokePrimary:()=>calls.push('primary'),
    dispatchBase:()=>calls.push('base')
  });
  nativeDispatchMenuButton(0x111,2,{
    invokePrimary:()=>calls.push('unexpected'),
    dispatchBase:()=>calls.push('base2')
  });
  const controller:NativeMenuController={bytes:new Uint8Array(0x40)};
  nativeActivateMenuDialog(controller,{
    invokeMode10:()=>calls.push('mode10')
  });
  expect(calls).toEqual(['lookup:7','primary','base','base2','mode10']);
  expect(new DataView(controller.bytes.buffer).getUint32(0x38,true)).toBe(1);
});

it('centers 0x46DB60 menus and clamps below the native anchor',()=>{
  const controller:NativeMenuController={bytes:new Uint8Array(0x40)};
  new DataView(controller.bytes.buffer).setUint32(4,0x55,true);
  const calls:string[]=[];
  nativeCenterMenuDialog(controller,0x44,{
    windowRect:window=>window===0x44
      ?{left:0,top:0,right:100,bottom:80}
      :{left:0,top:0,right:20,bottom:10},
    menuAnchorRect:()=>({left:0,top:0,right:50,bottom:90}),
    setWindowPosition:(window,x,y,flags)=>
      calls.push(`${window}:${x}:${y}:${flags}`)
  });
  expect(calls).toEqual(['85:40:90:5']);
});

it('preserves numeric, close and format menu branches',()=>{
  const controller:NativeMenuController={bytes:new Uint8Array(0x50)};
  new DataView(controller.bytes.buffer).setUint32(4,0x55,true);
  const calls:string[]=[];
  nativeCloseMenuDialog(controller,{
    activateMode:mode=>calls.push(`mode:${mode}`),
    playSound:sound=>calls.push(`sound:${sound}`),
    endDialog:(window,result)=>calls.push(`end:${window}:${result}`)
  });
  expect(calls).toEqual(['mode:2','sound:10','end:85:1']);

  calls.length=0;
  nativeInitializeMenuNumeric(
    controller,0x55,7,30,0,{
      openNumericEditor:(_controller,resource,window,text,value)=>
        calls.push(`${resource}:${String(window)}:${String(text)}:${value}`)
    }
  );
  expect(calls).toEqual(['320:85:undefined:0']);
  expect(new DataView(controller.bytes.buffer).getUint32(0x48,true)).toBe(100);
  expect(controller.bytes[0x4c]).toBe(2);

  new DataView(controller.bytes.buffer).setUint32(0x44,12,true);
  new DataView(controller.bytes.buffer).setUint32(0x3c,1,true);
  calls.length=0;
  nativeFormatMenuItemQuantity(controller,{
    modifyItem:(id,mode)=>calls.push(`item:${id}:${mode}`),
    renderFormat:(address,args)=>calls.push(`format:${address.toString(16)}:${args.join(',')}`)
  });
  expect(calls).toEqual(['item:12:1','format:486d68:12']);
  calls.length=0;
  nativeRenderMenuFormat(0x1234,[5,6],{
    formatText:(address,args)=>`${address.toString(16)}:${args.join(',')}`,
    renderText:text=>calls.push(`text:${text}`)
  });
  expect(calls).toEqual(['text:1234:5,6']);
});

it('draws 0x46D43A menu lines at native 20-pixel intervals',()=>{
  const calls:string[]=[];
  nativeRenderMenuLines(
    Uint8Array.from([65,66,0,67,0]),500,{
      selectSurface:index=>calls.push(`surface:${index}`),
      beginDrawing:()=>calls.push('begin'),
      preparePanel:(surface,x,width,y,first,second)=>
        calls.push(`panel:${surface}:${x}:${width}:${y}:${first}:${second}`),
      setTextColor:color=>calls.push(`color:${color}`),
      drawLine:(y,text)=>{
        const end=text.indexOf(0);
        calls.push(`line:${y}:${String.fromCharCode(...text.subarray(0,end))}`);
        return end+1;
      },
      endDrawing:()=>calls.push('end')
    }
  );
  expect(calls).toEqual([
    'surface:20','begin','panel:113:27:352:64:0:18','color:31',
    'line:31:AB','line:51:C','end','surface:0'
  ]);
});

it('selects flash, numeric and legacy 0x46D9A4 menu flows',()=>{
  const controller:NativeMenuController={bytes:new Uint8Array(0x40)};
  const calls:string[]=[];
  const host={
    legacyDialogMode:()=>false,
    alternateDialogMode:()=>false,
    createController:()=>controller,
    createFlashDialog:(_controller:NativeMenuController,_parent:unknown,parameter:number)=>{
      calls.push(`create:${parameter}`);return 'flash';
    },
    renderLines:()=>calls.push('lines'),
    runFlash:()=>calls.push('run'),
    destroyFlash:()=>calls.push('destroy'),
    openNumeric:(resource:number,_parent:unknown,_text:Uint8Array,direction:number)=>{
      calls.push(`numeric:${resource}:${direction}`);return 7;
    },
    showText:(_parent:unknown,_text:Uint8Array,first:number,second:number)=>
      calls.push(`text:${first}:${second}`),
    showFormatted:(_parent:unknown,_text:Uint8Array,address:number,flag:number)=>{
      calls.push(`format:${address.toString(16)}:${flag}`);return true;
    }
  };
  const text=Uint8Array.from([65,0]);
  expect(nativeDispatchMenuMainFlow('parent',9,text,0,host)).toBe(0);
  expect(calls).toEqual(['create:9','lines','run','destroy']);
  calls.length=0;
  expect(nativeDispatchMenuMainFlow('parent',9,text,2,host)).toBe(7);
  expect(calls).toEqual(['numeric:346:0']);
  calls.length=0;
  expect(nativeDispatchMenuMainFlow('parent',9,text,0,{
    ...host,legacyDialogMode:()=>true
  })).toBe(0);
  expect(calls).toEqual(['text:0:1']);
  calls.length=0;
  expect(nativeDispatchMenuMainFlow('parent',9,text,2,{
    ...host,alternateDialogMode:()=>true
  })).toBe(1);
  expect(calls).toEqual(['format:486e80:1']);
});

it('runs the 0x46D4D7 cursor, close and dispatch message loop',()=>{
  const controller:NativeMenuController={bytes:new Uint8Array(0x30)};
  new DataView(controller.bytes.buffer).setUint32(4,0x55,true);
  const calls:string[]=[];
  const messages=[
    {hwnd:0x55,message:0x200,wParam:1,lParam:0},
    {hwnd:0x55,message:0x200,wParam:0,lParam:0},
    {hwnd:0x55,message:0x113,wParam:0,lParam:0},
    {hwnd:0x55,message:0x201,wParam:0,lParam:0},
    {hwnd:0x55,message:0x200,wParam:2,lParam:0},
    {hwnd:0x55,message:0xa5,wParam:0,lParam:0}
  ];
  nativeRunMenuFlashLoop(controller,{
    setTimer:(window,id,elapsed)=>{
      calls.push(`timer:${String(window)}:${id}:${elapsed}`);return 9;
    },
    cursor:index=>{
      calls.push(`cursor:${index}`);return `c${index}`;
    },
    pressedCursor:()=>{
      calls.push('pressed');return 'pressed';
    },
    setCursor:cursor=>{
      calls.push(`set:${String(cursor)}`);return 'original';
    },
    getMessage:()=>messages.shift(),
    translateMessage:message=>calls.push(`translate:${message.message}`),
    dispatchMessage:message=>calls.push(`dispatch:${message.message}`),
    killTimer:(window,id)=>calls.push(`kill:${String(window)}:${id}`)
  });
  expect(calls).toEqual([
    'timer:85:0:300','cursor:10','set:c10',
    'cursor:11','set:c11','translate:512','dispatch:512',
    'cursor:11','set:c11','translate:512','dispatch:512',
    'cursor:10','set:c10','translate:275','dispatch:275',
    'pressed','set:pressed','translate:513','dispatch:513',
    'cursor:10','set:c10','translate:512','dispatch:512',
    'set:original','kill:85:9'
  ]);
  expect(new DataView(controller.bytes.buffer).getUint32(0x28,true)).toBe(0);
});

it('preserves the 0x46DC1C nested-controller dialog transaction',()=>{
  const controller:NativeMenuController={bytes:new Uint8Array(0x80)};
  new DataView(controller.bytes.buffer).setUint32(0x38,1,true);
  const calls:string[]=[];
  const result=nativeRunMenuDialogFlow(
    controller,0x140,'parent',Uint8Array.from([65,0]),1,{
      dialogParameter:()=>0x1234,
      createFlashDialog:(nested,parent,parameter)=>{
        calls.push(`create:${nested.bytes.length}:${String(parent)}:${parameter}`);
        return 'flash';
      },
      renderLines:text=>calls.push(`lines:${text[0]}`),
      openDialog:(owner,resource,parent)=>{
        calls.push(`open:${owner.bytes.length}:${resource}:${String(parent)}`);
        return 17;
      },
      runFlash:nested=>calls.push(`run:${nested.bytes.length}`),
      destroyFlash:nested=>calls.push(`destroy:${nested.bytes.length}`)
    }
  );
  expect(result).toBe(17);
  expect(calls).toEqual([
    'create:116:parent:4660','lines:65',
    'open:128:320:flash','run:116','destroy:116'
  ]);
  expect(new DataView(controller.bytes.buffer).getUint32(0x3c,true)).toBe(1);
  expect(new DataView(controller.bytes.buffer).getUint32(0x38,true)).toBe(0);
});

it('wraps and reduces 0x46E1AC numeric values before formatting',()=>{
  const controller:NativeMenuController={bytes:new Uint8Array(0x50)};
  const view=new DataView(controller.bytes.buffer);
  view.setUint32(4,0x55,true);
  view.setUint32(0x44,12,true);
  view.setUint32(0x48,100,true);
  controller.bytes[0x41]=1;
  controller.bytes[0x4c]=2;
  const calls:string[]=[];
  const host={
    modifyItem:(id:number,mode:number)=>calls.push(`item:${id}:${mode}`),
    renderFormat:(address:number,args:readonly number[])=>
      calls.push(`format:${address.toString(16)}:${args.join(',')}`),
    setDlgItemText:(window:unknown,control:number,address:number)=>
      calls.push(`text:${String(window)}:${control}:${address.toString(16)}`),
    setDlgItemInt:(window:unknown,control:number,value:number,signed:boolean)=>
      calls.push(`int:${String(window)}:${control}:${value}:${signed}`),
    enableControl:(window:unknown,control:number,enabled:boolean)=>
      calls.push(`enable:${String(window)}:${control}:${enabled}`),
    sendDlgItemMessage:(
      window:unknown,control:number,message:number,
      wParam:number,lParam:number
    )=>{
      calls.push(
        `send:${String(window)}:${control}:${message}:${wParam}:${lParam}`
      );
      return 0;
    }
  };
  nativeUpdateMenuNumericValue(controller,0,0,host);
  expect(calls).toEqual([
    'text:85:1437:4b6928',
    'enable:85:1:false','item:12:0','format:486dc0:12'
  ]);
  expect(controller.bytes[0x40]).toBe(0);
  calls.length=0;
  nativeUpdateMenuNumericValue(controller,999,1,host);
  expect(calls).toEqual([
    'int:85:1437:255:false','send:85:1437:177:2:2',
    'item:12:0','format:486d88:12','enable:85:1:true'
  ]);
  expect(controller.bytes[0x40]).toBe(0xff);
});

it('forwards 0x46DE9C numeric notifications through the base procedure',()=>{
  const controller:NativeMenuController={bytes:new Uint8Array(0x50)};
  const calls:string[]=[];
  const host={
    hideCaret:(window:unknown)=>calls.push(`caret:${String(window)}`),
    getDlgItemInt:()=>({value:5,valid:true}),
    modifyItem:(id:number,mode:number)=>calls.push(`item:${id}:${mode}`),
    renderFormat:(address:number)=>calls.push(`format:${address.toString(16)}`),
    setDlgItemText:()=>calls.push('text'),
    setDlgItemInt:(_window:unknown,_control:number,value:number)=>
      calls.push(`int:${value}`),
    enableControl:(_window:unknown,_control:number,enabled:boolean)=>
      calls.push(`enable:${enabled}`),
    sendDlgItemMessage:()=>{
      calls.push('send');return 0;
    },
    dispatchBase:(_controller:NativeMenuController,message:number)=>
      calls.push(`base:${message}`)
  };
  new DataView(controller.bytes.buffer).setUint32(4,0x55,true);
  new DataView(controller.bytes.buffer).setUint32(0x48,10,true);
  controller.bytes[0x41]=2;
  nativeDispatchMenuNumericMessage(controller,0x4e,0,{
    hwndFrom:'edit',idFrom:0,code:0x100
  },host);
  nativeDispatchMenuNumericMessage(
    controller,0x111,0x300059d,0,host
  );
  expect(calls).toEqual([
    'caret:edit','base:78',
    'int:2','send','item:0:0','format:486d88','enable:true','base:273'
  ]);
});

it('formats control text through 0x461DDC and the native byte formatter',()=>{
  const calls:string[]=[];
  nativeSetFormattedDialogText('control',0x1234,[7],{
    formatText:(address,args)=>{
      calls.push(`format:${address.toString(16)}:${args.join(',')}`);
      return Uint8Array.from([0x25,0x64,0]);
    },
    setWindowText:(window,text)=>
      calls.push(`text:${String(window)}:${String.fromCharCode(...text)}`)
  });
  expect(calls).toEqual(['format:1234:7','text:control:7']);
});

it('initializes and closes 0x46DFA0 numeric dialogs in native order',()=>{
  const controller:NativeMenuController={bytes:new Uint8Array(0x50)};
  const view=new DataView(controller.bytes.buffer);
  view.setUint32(4,0x55,true);
  view.setUint32(0x3c,1,true);
  view.setUint32(0x44,12,true);
  view.setUint32(0x48,100,true);
  controller.bytes[0x41]=2;
  controller.bytes[0x4c]=2;
  const calls:string[]=[];
  const host={
    sendDlgItemMessage:(_window:unknown,control:number,message:number,
      wParam:number,lParam:number)=>{
      calls.push(`send:${control}:${message}:${wParam}:${lParam}`);return 0;
    },
    focusControl:(_window:unknown,control:number)=>
      calls.push(`focus:${control}`),
    modifyItem:(id:number,mode:number)=>calls.push(`item:${id}:${mode}`),
    renderFormat:(address:number)=>calls.push(`format:${address.toString(16)}`),
    setDlgItemText:(_window:unknown,control:number,address:number)=>
      calls.push(`text:${control}:${address.toString(16)}`),
    setDlgItemInt:(_window:unknown,control:number,value:number)=>
      calls.push(`int:${control}:${value}`),
    enableControl:(_window:unknown,control:number,enabled:boolean)=>
      calls.push(`enable:${control}:${enabled}`),
    dialogItem:(_window:unknown,control:number)=>{
      calls.push(`dialog:${control}`);return `control:${control}`;
    },
    formatText:(address:number)=>{
      calls.push(`format-text:${address.toString(16)}`);
      return Uint8Array.from([65,0]);
    },
    setWindowText:(window:unknown,text:Uint8Array)=>
      calls.push(`window-text:${String(window)}:${String.fromCharCode(...text)}`),
    itemCategory:()=>0x63,
    invokeMode10:()=>calls.push('mode10'),
    hideCaret:()=>undefined,
    getDlgItemInt:()=>({value:0,valid:false}),
    dispatchBase:()=>undefined
  };
  nativeInitializeMenuNumericDialog(controller,host);
  expect(calls).toEqual([
    'send:1438:1125:0:2','send:1438:1127:0:1',
    'focus:1437','send:1437:177:2:2',
    'int:1437:1','send:1437:177:2:2',
    'item:12:1','format:486d68',
    'enable:1:true',
    'dialog:1436','format-text:486e88','window-text:control:1436:A',
    'text:1:486e78',
    'format:486e18','enable:1437:false','enable:1436:false','mode10'
  ]);
  expect(controller.bytes[0x40]).toBe(0);
  expect(view.getUint32(0x38,true)).toBe(1);

  view.setUint32(0x3c,0,true);
  calls.length=0;
  nativeEndMenuNumericDialog(controller,{
    commenceEffects:()=>calls.push('effects'),
    playSound:sound=>calls.push(`sound:${sound}`),
    endDialog:(window,result)=>calls.push(`end:${String(window)}:${result}`)
  });
  expect(calls).toEqual(['effects','sound:10','end:85:0']);
});

it('places item and strategy popups at native client 0x10,0x38',()=>{
  const calls:number[][]=[];
  nativePositionMenuPopup(248,293,{
    clientToScreen:(x,y)=>{
      calls.push([x,y]);
      return {x:x+100,y:y+200};
    },
    setWindowPosition:(x,y,width,height,flags)=>{
      calls.push([x,y,width,height,flags]);
    }
  });
  expect(calls).toEqual([
    [16,56],[116,256,248,293,4]
  ]);
});

function objectHost(calls:string[]):NativeMenuObjectHost{
  return {
    initializeCursor:()=>calls.push('initializeCursor'),
    initialize:()=>calls.push('initialize'),
    destroy:()=>calls.push('destroy'),
    endDialog:()=>calls.push('endDialog'),
    updateBold:()=>calls.push('updateBold'),
    base:(_controller,message,wParam,lParam)=>{
      calls.push(`base:${message}:${wParam}:${lParam}`);return 91;
    },
    notify:()=>calls.push('notify'),
    paint:()=>calls.push('paint'),
    ownerDraw:()=>calls.push('ownerDraw'),
    refreshTemporarySurface:window=>
      calls.push(`refreshTemporarySurface:${String(window)}`),
    refresh:window=>calls.push(`refresh:${String(window)}`)
  };
}

it('opens strategy and item resources through 0x46D098',()=>{
  const opened:number[]=[];
  const host={dialogBox:(resource:number)=>{opened.push(resource);return 7;}};
  expect(nativeOpenStrategyMenuDialog('parent',host)).toBe(7);
  expect(nativeOpenItemMenuDialog('parent',host)).toBe(7);
  expect(nativeOpenMenuDialog(0x10011a,'parent',host)).toBe(7);
  expect(opened).toEqual([0x11a,0xf2,0x11a]);
});

it('runs the 0x4664CB and 0x46838C stack modal wrappers',()=>{
  const calls:string[]=[];
  const host={
    initializeControlExtension:()=>calls.push('extension'),
    initializeBase:()=>calls.push('descriptor-base'),
    initializeImage:()=>{},
    destroyImage:()=>{},
    destroyBase:()=>calls.push('descriptor-destroy'),
    destroyOwnerBase:()=>calls.push('owner-destroy'),
    setVtable:()=>{},
    releaseExtra:()=>{},
    destroyExtension:()=>{},
    remove:()=>{},
    setWindowProc:()=>0,
    releaseRegistry:()=>{},
    dialogBox:(...args:unknown[])=>{
      calls.push(
        `dialog:${args.length}:${String(args.length===2?args[1]:args[2])}`
      );
      return args.length===2?0x11a:0x145;
    }
  } as any;
  const global={count:0};
  expect(nativeRunStrategyMenuWrapper(
    7,global,'menu-parent',host
  )).toBe(0x1a);
  nativeRunMenu145Dialog('instance','resource-parent',global,host);
  expect(global.count).toBe(0);
  expect(calls.filter(value=>value.startsWith('dialog:'))).toEqual([
    'dialog:2:menu-parent',
    'dialog:5:resource-parent'
  ]);
});

it('selects 0x151/0x152 from the native save/load mode',()=>{
  const opened:number[]=[];
  const host={dialogBox:(resource:number)=>{opened.push(resource);return resource;}};
  const controller={bytes:new Uint8Array(0x27c)};
  expect(nativeOpenSaveLoadDialog(controller,0,'parent',host)).toBe(0x151);
  expect(new DataView(controller.bytes.buffer).getInt32(0x278,true)).toBe(0);
  expect(new DataView(controller.bytes.buffer).getUint32(0x44,true)).toBe(0);
  expect(nativeOpenSaveLoadDialog(controller,1,'parent',host)).toBe(0x152);
  expect(new DataView(controller.bytes.buffer).getInt32(0x278,true)).toBe(1);
  expect(new DataView(controller.bytes.buffer).getUint32(0x44,true))
    .toBe(0x100000d);
  expect(opened).toEqual([0x151,0x152]);
});

it('preserves 0x46D22E initial, cancel and base dispatch ordering',()=>{
  const calls:string[]=[];
  const controller={bytes:new Uint8Array(0x20)};
  controller.bytes[8]=1;
  new DataView(controller.bytes.buffer).setUint32(4,0x1234,true);
  const host=objectHost(calls);
  expect(nativeDispatchMenuObjectMessage(
    controller,0x110,0,0,host
  )).toBe(0);
  expect(nativeDispatchMenuObjectMessage(
    controller,0x111,2,0,host
  )).toBe(0);
  expect(nativeDispatchMenuObjectMessage(
    controller,0x111,0x507,0,host
  )).toBe(91);
  expect(nativeDispatchMenuObjectMessage(
    controller,2,0,0,host
  )).toBe(0);
  expect(calls).toEqual([
    'initializeCursor','initialize',
    'updateBold','endDialog',
    'refreshTemporarySurface:4660','base:273:1287:0',
    'destroy'
  ]);
});

it('routes native menu notification, paint, owner-draw and refresh',()=>{
  const calls:string[]=[];
  const controller={bytes:new Uint8Array(0x20)};
  new DataView(controller.bytes.buffer).setUint32(4,42,true);
  const host=objectHost(calls);
  nativeDispatchMenuObjectMessage(controller,0x135,1,2,host);
  nativeDispatchMenuObjectMessage(controller,0x136,3,4,host);
  nativeDispatchMenuObjectMessage(controller,0x138,5,6,host);
  nativeDispatchMenuObjectMessage(controller,0x311,0,0,host);
  expect(calls).toEqual(['notify','paint','ownerDraw','refresh:42']);
});

it('initializes 0x46D0F8 controller storage before local dispatch',()=>{
  const controller:NativeMenuController={bytes:new Uint8Array(0x20)};
  const calls:string[]=[];
  const host={
    ensureController:()=>controller,
    initializeController:(
      _controller:NativeMenuController,window:unknown,
      parameter:NativeMenuController
    )=>calls.push(`init:${String(window)}:${String(parameter)}`),
    controllerForWindow:()=>controller,
    dispatch:()=>{
      calls.push(`dispatch:${new DataView(controller.bytes.buffer).getUint32(4,true)}`);
      return 12;
    }
  };
  expect(nativeMenuDialogWindowProc(
    'dialog',0x110,0xabc,0x99,controller,host
  )).toBe(12);
  expect(calls).toEqual(['init:dialog:[object Object]','dispatch:2748']);
});
