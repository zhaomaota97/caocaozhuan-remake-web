import {describe,expect,it} from 'vitest';
import {nativeStatusBarRatio} from '../../src/native/functions/statusBar';

describe('native status bar ratio',()=>{
  it('preserves 0x45111C getter, sentinel and scaling branches',()=>{
    const calls:number[]=[];
    const host={maximum:(kind:0|1)=>{
      calls.push(kind);
      return kind===0?200:50;
    }};
    expect(nativeStatusBarRatio(0,100,host)).toBe(64);
    expect(nativeStatusBarRatio(1,25,host)).toBe(64);
    expect(nativeStatusBarRatio(2,0xff,host)).toBe(128);
    expect(nativeStatusBarRatio(2,50,host)).toBe(64);
    expect(nativeStatusBarRatio(3,50,host)).toBe(64);
    expect(calls).toEqual([0,1]);
  });
});
