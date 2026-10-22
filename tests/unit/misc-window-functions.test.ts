import {expect,it} from 'vitest';
import {
  nativeCdAudioPosition,nativeCreateSelectionWindow,
  nativeQueryWindowSize,nativeRedrawUnitInfoPages,
  nativeRequestSelectionWindowCommand,nativeShowConfirmMessage
} from '../../src/native/functions/miscWindowFunctions';

it('queries 0x470431 window size with zero fallback',()=>{
  const output={width:9,height:9};
  expect(nativeQueryWindowSize({window:'window'},output,{
    isWindow:()=>true,
    windowRect:()=>({left:10,top:20,right:90,bottom:70})
  })).toBe(output);
  expect(output).toEqual({width:80,height:50});
  nativeQueryWindowSize({window:'gone'},output,{
    isWindow:()=>false,windowRect:()=>({left:0,top:0,right:1,bottom:1})
  });
  expect(output).toEqual({width:0,height:0});
});

it('reads 0x47454C CD-audio first position digit',()=>{
  const bytes=new Uint8Array(0x20);
  new DataView(bytes.buffer).setUint32(4,0x1234,true);
  expect(nativeCdAudioPosition({bytes},{
    getPlayingPosition:(device,digits)=>{
      expect(device).toBe(0x1234);
      digits.set([7,1,2,3]);return true;
    }
  })).toBe(7);
  expect(nativeCdAudioPosition({bytes},{
    getPlayingPosition:()=>false
  })).toBe(0xffffffff);
});

it('formats 0x474C11 confirmations and accepts only result four',()=>{
  const calls:string[]=[];
  const host={
    mainWindow:()=> 'main',
    titleAt:(address:number)=>{
      calls.push(`title:${address.toString(16)}`);return 'continue?';
    },
    showMessageBox:(
      window:unknown,text:string,title:string,flags:number
    )=>{
      calls.push(`box:${String(window)}:${text}:${title}:${flags}`);
      return 4;
    }
  };
  expect(nativeShowConfirmMessage(
    Uint8Array.from([0x25,0x64]),[12],host
  )).toBe(true);
  expect(calls).toEqual([
    'title:48e8ac','box:main:12:continue?:8245'
  ]);
});

it('redraws 0x47963C controls and sends 0x47993A command',()=>{
  const calls:string[]=[];
  nativeRedrawUnitInfoPages('dialog',{
    dialogItem:(_dialog,id)=>id,
    redrawWindow:(window,flags)=>calls.push(`redraw:${String(window)}:${flags}`)
  });
  nativeRequestSelectionWindowCommand({window:'selection'},{
    sendMessage:(window,message,wParam,lParam)=>
      calls.push(`send:${String(window)}:${message}:${wParam}:${lParam}`)
  });
  expect(calls).toEqual([
    'redraw:1376:1','redraw:1380:1','redraw:1381:1',
    'send:selection:273:1:0'
  ]);
});

it('creates and hides the 0x479B59 selection window once',()=>{
  const state:{window?:unknown;selectedSlot:number}={selectedSlot:9};
  const calls:string[]=[];
  const host={
    isWindow:(window:unknown)=>window!==undefined,
    createDialog:(
      _instance:unknown,resource:number,_parent:unknown,
      procedure:number,parameter:number
    )=>{
      calls.push(`create:${resource}:${procedure.toString(16)}:${parameter}`);
      return 'selection';
    },
    showWindow:(window:unknown,command:number)=>
      calls.push(`show:${String(window)}:${command}`)
  };
  expect(nativeCreateSelectionWindow(state,host)).toBe(1);
  expect(state).toEqual({window:'selection',selectedSlot:0});
  expect(calls).toEqual(['create:166:479164:0','show:selection:0']);
  nativeCreateSelectionWindow(state,host);
  expect(calls).toEqual([
    'create:166:479164:0','show:selection:0','show:selection:0'
  ]);
});
