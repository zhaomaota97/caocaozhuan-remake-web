import {describe,expect,it} from 'vitest';
import {
  nativeRichEditDialogProc,nativeSetRichEditDialogMode
} from '../../src/native/functions/richEditDialog';

describe('native rich-edit dialog',()=>{
  it('preserves 0x4682D6 pane switches and mode storage',()=>{
    const state={bytes:new Uint8Array(0xe00)};
    const calls:string[]=[];
    const host={
      windowAt:(_state:{bytes:Uint8Array},offset:number)=>`w${offset}`,
      isWindowVisible:()=>true,
      updateBold:()=>calls.push('bold'),
      showWindow:(window:unknown,command:number)=>
        calls.push(`${String(window)}:${command}`)
    };
    nativeSetRichEditDialogMode(state,0,host);
    nativeSetRichEditDialogMode(state,1,host);
    expect(calls).toEqual([
      'w3508:0','w92:5','bold',
      'w92:0','w3508:5'
    ]);
    expect(state.bytes[0x58]).toBe(1);
  });

  it('preserves 0x4680E7 initialization and child dispatch order',()=>{
    const state={bytes:new Uint8Array(0xe00)};
    state.bytes[0x50]=1;
    const calls:string[]=[];
    const host={
      initializeBase:()=>calls.push('base'),
      dispatchPrimary:(_window:unknown,message:number,_wParam:number,lParam:unknown)=>{
        calls.push(`primary:${message}:${String(lParam)}`);return 0;
      },
      dispatchSecondary:(_window:unknown,message:number,_wParam:number,lParam:unknown)=>{
        calls.push(`secondary:${message}:${String(lParam)}`);return 0;
      },
      windowAt:(_state:{bytes:Uint8Array},offset:number)=>`w${offset}`,
      isWindowVisible:()=>true,
      updateBold:()=>calls.push('bold'),
      showWindow:(window:unknown,command:number)=>
        calls.push(`${String(window)}:${command}`),
      sendMessage:(_window:unknown,message:number)=>{
        calls.push(`send:${message}`);return 1;
      },
      endDialog:(_window:unknown,result:number)=>
        calls.push(`end:${result}`),
      dialogWindow:()=> 'dialog'
    };
    expect(nativeRichEditDialogProc(
      state,'dialog',0x110,7,0,host
    )).toBe(0);
    nativeRichEditDialogProc(
      state,'dialog',0x4e,0,{hwndFrom:'list',code:-0x227},host
    );
    nativeRichEditDialogProc(state,'dialog',0x111,2,0,host);
    expect(calls).toEqual([
      'base','primary:272:1457','secondary:272:1003',
      'w3508:0','w92:5',
      'primary:78:[object Object]','secondary:78:[object Object]',
      'send:4875','bold','w92:0','w3508:5',
      'primary:273:0','secondary:273:0','end:0'
    ]);
    expect(state.bytes[0x58]).toBe(1);
  });
});
