import {describe,expect,it} from 'vitest';
import {
  nativePaintDualStatusBars,nativePaintStatusBar,nativeStatusBarRatio
} from '../../src/native/functions/statusBar';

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

  it('preserves 0x45119F gauge, icon, ratio and text order',()=>{
    const calls:string[]=[];
    const host={
      maximum:(kind:0|1)=>kind===0?100:50,
      beginDrawing:()=>calls.push('begin'),
      clearGauge:(...args:number[])=>calls.push(`clear:${args.join(':')}`),
      drawIcon:(offset:number,x:number,y:number)=>
        calls.push(`icon:${offset}:${x}:${y}`),
      drawBar:(...args:number[])=>calls.push(`bar:${args.join(':')}`),
      endDrawing:()=>calls.push('end'),
      moveText:(x:number,y:number)=>calls.push(`move:${x}:${y}`),
      drawMaximum:(kind:number)=>calls.push(`maximum:${kind}`),
      drawValueText:()=>calls.push('value')
    };
    nativePaintStatusBar(0,32,16,'actor',50,host);
    expect(calls).toEqual([
      'begin','clear:32:24:128:8','icon:128:8:8',
      'bar:32:24:95:31','end','move:7:16','maximum:0','value'
    ]);
  });

  it('preserves 0x450ED5 variant swaps and dual icon order',()=>{
    const calls:string[]=[];
    const host={
      maximum:(_kind:0|1)=>100,
      beginDrawing:()=>calls.push('begin'),
      clearGauge:()=>calls.push('clear'),
      drawIcon:(offset:number)=>calls.push(`icon:${offset}`),
      drawBar:(left:number,_top:number,right:number)=>
        calls.push(`bar:${left}:${right}`),
      endDrawing:()=>calls.push('end'),
      moveText:()=>calls.push('move'),
      drawMaximum:(kind:number)=>calls.push(`maximum:${kind}`),
      drawValueText:()=>calls.push('value')
    };
    nativePaintDualStatusBars(0,32,16,'actor',25,75,3,host);
    expect(calls).toEqual([
      'begin','clear','icon:256','bar:32:127',
      'icon:128','bar:32:63','end','move','maximum:0','value'
    ]);
  });
});
