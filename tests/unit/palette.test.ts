import {describe,expect,it} from 'vitest';
import {
  nativeBlendIndexedAndDraw,nativeBlendIndexedPixels,nativeBuildPaletteLookup,
  nativeBuildDefaultPalette,
  nativeDarkenedColorPixel,
  nativeFlashColorPixel,nativePaletteColorIndex,nativeStatusColorPixel
} from '../../src/native/functions/palette';
import blendFixture from '../../docs/reverse-engineering/native-item-blend-frames.json';

describe('native palette transforms',()=>{
  const palette=Array.from({length:768},(_,index)=>index%16);
  const lookup=nativeBuildPaletteLookup(palette);

  it('builds the 4096-entry native lookup',()=>{
    expect(lookup).toHaveLength(4096);
    expect(nativePaletteColorIndex([5,5,5],palette)).toBeGreaterThanOrEqual(10);
  });

  it('builds the 0x47CD4F fallback PALETTEENTRY array',()=>{
    const entries=nativeBuildDefaultPalette();
    expect(entries).toHaveLength(1024);
    expect([...entries.slice(0,8)]).toEqual([
      0,0,0,0,7,0,0,0
    ]);
    expect([...entries.slice(16*4,32*4)]).toEqual([
      0,0,0,0, 0xa0,0,0,0, 0,0,0xa0,0, 0xa0,0,0,0,
      0,0,0xa0,0, 0xa0,0,0,0, 0,0,0xa0,0, 0xa0,0,0xa0,0,
      0x80,0x80,0x80,0, 0xff,0,0,0, 0,0xff,0,0, 0xff,0xff,0,0,
      0,0,0xff,0, 0xff,0,0xff,0, 0,0xff,0xff,0, 0xff,0xff,0xff,0
    ]);
    expect([...entries.slice(0x3a*4,0x40*4)]).toEqual([
      0,0,63,0, 63,0,0,0, 0,63,0,0,
      63,0,0,0, 0,0,63,0, 0,63,0,0
    ]);
  });

  it('preserves transparency and native status/darken channel order',()=>{
    expect(nativeStatusColorPixel(0,palette,lookup)).toBe(0);
    expect(nativeDarkenedColorPixel(0,4,palette,lookup)).toBe(0);
    expect(nativeFlashColorPixel(0,4,palette,lookup)).toBe(0);
    expect(nativeStatusColorPixel(50,palette,lookup)).not.toBe(50);
    expect(nativeDarkenedColorPixel(50,4,palette,lookup)).not.toBe(50);
    expect(nativeFlashColorPixel(50,4,palette,lookup)).not.toBe(50);
  });

  it('preserves 0x42FD5A transparency and full-opacity destination branches',()=>{
    const source=Uint8Array.from([0,12,0,12]);
    const destination=Uint8Array.from([3,4,5,6]);
    const output=new Uint8Array(4);
    nativeBlendIndexedPixels({
      width:2,height:2,source,destination,output,opacity:16,invert:true,
      palette,lookup
    });
    expect([...output]).toEqual([3,4,5,6]);
    nativeBlendIndexedPixels({
      width:2,height:2,source,destination,output,opacity:0,invert:true,
      palette,lookup
    });
    expect(output[0]).toBe(destination[0]);
    expect(output[2]).toBe(destination[2]);
  });

  it('matches every captured 0x42FD5A item blend frame',()=>{
    const source=Uint8Array.from(blendFixture.source);
    const destination=Uint8Array.from(blendFixture.background);
    for(const row of blendFixture.rows){
      const output=new Uint8Array(256);
      nativeBlendIndexedPixels({
        width:256,height:1,source,destination,output,
        opacity:row.frame,invert:true,palette:blendFixture.palette,
        lookup:blendFixture.lookup
      });
      expect([...output]).toEqual(row.pixels);
    }
  });

  it('preserves the 0x43030E blend-then-draw call order',()=>{
    const source=Uint8Array.from([0,12]);
    const destination=Uint8Array.from([3,4]);
    const output=new Uint8Array(2);
    let drawn:Uint8Array|undefined;
    const result=nativeBlendIndexedAndDraw({
      width:2,height:1,source,destination,output,
      opacity:11,invert:false,palette,lookup,sampleOpacity:6
    },value=>{drawn=value;});
    expect(drawn).toBe(output);
    expect([...result]).toEqual([...output]);
  });
});
