import {describe,expect,it} from 'vitest';
import {
  nativeResetPaletteLayers47cf49
} from '../../src/native/functions/paletteLayers';

describe('native palette layer reset 0x47CF49',()=>{
  it('fills every palette array and rebuilds per-layer rectangles',()=>{
    const state={
      count:2,
      widths:Int32Array.of(10,20),
      heights:Int32Array.of(30,40),
      markA:new Uint32Array(2),
      markB:new Uint32Array(2),
      markC:new Uint32Array(2),
      markD:new Uint32Array(2),
      markE:new Uint32Array(2),
      zeroA:new Uint32Array(2).fill(9),
      zeroB:new Uint32Array(2).fill(9),
      four:new Uint32Array(2),
      three:new Uint32Array(2),
      zeroC:new Uint32Array(2).fill(9),
      zeroD:new Uint32Array(2).fill(9),
      clipZero:new Uint32Array(2).fill(9),
      clipHeight:new Int32Array(2),
      clipWidth:new Int32Array(2),
      clipTailZero:new Uint32Array(2).fill(9),
      secondaryHeight:new Int32Array(2),
      secondaryWidth:new Int32Array(2),
      viewWidth:new Int32Array(2),
      viewHeight:new Int32Array(2),
      pairZeros:new Uint32Array(4).fill(9),
      currentPalette:7,
      paletteWindow:'palette-window',
      dword4ba3b8:1,
      dword4ba210:2,
      dword4bc01c:3,
      dword4bc020:4,
      dword4bc024:5
    };
    const calls:string[]=[];
    nativeResetPaletteLayers47cf49(state,{
      setPalette:index=>calls.push(`palette:${index}`),
      drawPaletteLayer:()=>calls.push('draw'),
      showWindow:(window,command)=>{
        calls.push(`show:${String(window)}:${command}`);
      }
    });
    expect(Array.from(state.markA)).toEqual([0x0f,0x0f]);
    expect(Array.from(state.markB)).toEqual([0x10,0x10]);
    expect(Array.from(state.markC)).toEqual([0x1f,0x1f]);
    expect(Array.from(state.markD)).toEqual([0x10,0x10]);
    expect(Array.from(state.markE)).toEqual([0x1f,0x1f]);
    expect(Array.from(state.four)).toEqual([4,4]);
    expect(Array.from(state.three)).toEqual([3,3]);
    expect(Array.from(state.clipZero)).toEqual([0,0]);
    expect(Array.from(state.clipHeight)).toEqual([29,39]);
    expect(Array.from(state.clipWidth)).toEqual([9,19]);
    expect(Array.from(state.secondaryHeight)).toEqual([29,39]);
    expect(Array.from(state.secondaryWidth)).toEqual([9,19]);
    expect(Array.from(state.viewWidth)).toEqual([10,20]);
    expect(Array.from(state.viewHeight)).toEqual([30,40]);
    expect(Array.from(state.pairZeros)).toEqual([0,0,0,0]);
    expect([
      state.dword4ba3b8,state.dword4ba210,state.dword4bc01c,
      state.dword4bc020,state.dword4bc024
    ]).toEqual([0,0,0,0,0]);
    expect(calls).toEqual([
      'palette:0','draw','palette:1','draw',
      'palette:7','show:palette-window:5'
    ]);
  });
});
