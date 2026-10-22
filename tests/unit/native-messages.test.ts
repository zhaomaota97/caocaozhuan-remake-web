import {describe,expect,it} from 'vitest';
import {
  NATIVE_ERROR_MESSAGE_FLAGS,NATIVE_ERROR_MESSAGE_TITLE,
  nativeShowErrorMessage,nativeShowResourceConfirm,
  nativeShowResourceNotice,nativeShowFormattedNativeMessage,
  nativeShowFixedResourceConfirm,nativeShowFixedResourceNotice
} from '../../src/native/functions/nativeMessages';
import {createNativeTextState} from '../../src/native/functions/textState';

describe('native message and confirmation wrappers',()=>{
  it('formats 0x474BD7 text with the native title and flags',()=>{
    const calls:string[]=[];
    expect(nativeShowErrorMessage(
      new TextEncoder().encode('Unable to load %s (%d)'),
      [new TextEncoder().encode('SV08D.E5S'),8],
      {
        mainWindow:()=>'main',
        showMessageBox:(window,text,title,flags)=>{
          calls.push(`${String(window)}:${text}:${title}:${flags}`);
          return 1;
        }
      }
    )).toBe(1);
    expect(calls).toEqual([
      `main:Unable to load SV08D.E5S (8):${NATIVE_ERROR_MESSAGE_TITLE}:${NATIVE_ERROR_MESSAGE_FLAGS}`
    ]);
  });

  it('preserves resource 0x154/0x153 confirmation calls',()=>{
    const calls:string[]=[];
    const host={
      prepare:()=>{calls.push('prepare');return 'state';},
      showConfirm:(
        state:unknown,parent:unknown,param2:unknown,
        text:unknown,resource:number,param4:unknown
      )=>{
        calls.push(
          `${String(state)}:${String(parent)}:${String(param2)}:${String(text)}:${resource}:${String(param4)}`
        );
        return resource===0x154?6:2;
      }
    };
    expect(nativeShowResourceConfirm(
      'parent','param2',undefined,'param4',host
    )).toBe(true);
    nativeShowResourceNotice(
      'parent','param2','text','param4',host
    );
    expect(calls).toEqual([
      'prepare',
      'state:parent:param2:4778056:340:param4',
      'prepare',
      'state:parent:param2:text:339:param4'
    ]);
  });

  it('preserves the 0x474AF0/474B59 fixed confirmation parent',()=>{
    const calls:string[]=[];
    const host={
      confirmParent:()=>{calls.push('parent');return 'fixed';},
      prepare:()=>{calls.push('prepare');return 'state';},
      showConfirm:(
        state:unknown,parent:unknown,param2:unknown,
        text:unknown,resource:number,param4:unknown
      )=>{
        calls.push(
          `${String(state)}:${String(parent)}:${String(param2)}:${String(text)}:${resource}:${String(param4)}`
        );
        return resource===0x154?6:2;
      }
    };
    expect(nativeShowFixedResourceConfirm('p1','p2','p3',host)).toBe(true);
    nativeShowFixedResourceNotice('p1','p2','p3',host);
    expect(calls).toEqual([
      'parent','prepare',
      'state:fixed:p1:p2:340:p3',
      'parent','prepare',
      'state:fixed:p1:p2:339:p3'
    ]);
  });

  it('preserves 0x42F699 formatting, message pump and confirmation order',()=>{
    const calls:string[]=[];
    const host={
      drainMessages:()=>calls.push('drain'),
      flushMessages:()=>calls.push('flush'),
      showNotice:(text:Uint8Array,param2:number,param3:number)=>{
        calls.push(`notice:${text[0]}:${param2}:${param3}`);
      },
      showConfirm:(text:Uint8Array,param2:number,param3:number)=>{
        calls.push(`confirm:${text[0]}:${param2}:${param3}`);
        return false;
      },
      showCentered:(text:Uint8Array)=>{
        calls.push(`centered:${text[0]}`);
      },
      sendLeftButtonUp:()=>calls.push('left-up')
    };
    const state=createNativeTextState(0x400);
    expect(nativeShowFormattedNativeMessage(
      1,state,new TextEncoder().encode('%u'),[7],host
    )).toBe(0);
    expect(calls).toEqual([
      'drain','flush','confirm:55:0:1','left-up'
    ]);
  });
});
