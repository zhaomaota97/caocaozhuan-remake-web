import {describe,expect,it} from 'vitest';
import {
  NATIVE_ERROR_MESSAGE_FLAGS,NATIVE_ERROR_MESSAGE_TITLE,
  nativeShowErrorMessage,nativeShowResourceConfirm,
  nativeShowResourceNotice
} from '../../src/native/functions/nativeMessages';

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
});
