import {describe,expect,it} from 'vitest';
import {selectPortraitPalette} from '../../src/host/portraitPalette';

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
});
