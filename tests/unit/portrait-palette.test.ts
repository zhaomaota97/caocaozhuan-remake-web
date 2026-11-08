import {describe,expect,it} from 'vitest';
import {nativePortraitRgb,selectPortraitPalette} from '../../src/host/portraitPalette';

describe('native scene portrait palette selection',()=>{
  const entries=[
    {file:'Pmpalet.e5',index:0,value:'baseline'},
    {file:'Spalet.e5',index:0,value:'scene0'},
    {file:'Spalet.e5',index:31,value:'scene31'}
  ];

  it('selects SPALET by scene map id',()=>{
    expect(selectPortraitPalette(entries,0)?.value).toBe('scene0');
    expect(selectPortraitPalette(entries,31)?.value).toBe('scene31');
  });

  it('uses only the captured baseline as a missing-resource fallback',()=>{
    expect(selectPortraitPalette(entries,40)?.value).toBe('baseline');
  });

  it('expands native B,R,G nibble channels as RGB high nibbles',()=>{
    expect([...nativePortraitRgb(Uint8Array.from([
      0,0xab,0xcd,0x12,0x34,0x56
    ]),0)]).toEqual([0xa0,0xc0,0x00]);
    expect([...nativePortraitRgb(Uint8Array.from([
      0,0xab,0xcd,0x12,0x34,0x56
    ]),1)]).toEqual([0x30,0x50,0x10]);
  });
});
