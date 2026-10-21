import {describe,expect,it} from 'vitest';
import {
  nativeBuildPaletteLookup,nativeDarkenedColorPixel,nativeFlashColorPixel,nativePaletteColorIndex,
  nativeStatusColorPixel
} from '../../src/native/functions/palette';

describe('native palette transforms',()=>{
  const palette=Array.from({length:768},(_,index)=>index%16);
  const lookup=nativeBuildPaletteLookup(palette);

  it('builds the 4096-entry native lookup',()=>{
    expect(lookup).toHaveLength(4096);
    expect(nativePaletteColorIndex([5,5,5],palette)).toBeGreaterThanOrEqual(10);
  });

  it('preserves transparency and native status/darken channel order',()=>{
    expect(nativeStatusColorPixel(0,palette,lookup)).toBe(0);
    expect(nativeDarkenedColorPixel(0,4,palette,lookup)).toBe(0);
    expect(nativeFlashColorPixel(0,4,palette,lookup)).toBe(0);
    expect(nativeStatusColorPixel(50,palette,lookup)).not.toBe(50);
    expect(nativeDarkenedColorPixel(50,4,palette,lookup)).not.toBe(50);
    expect(nativeFlashColorPixel(50,4,palette,lookup)).not.toBe(50);
  });
});
