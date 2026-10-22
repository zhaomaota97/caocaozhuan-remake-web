import {describe,expect,it} from 'vitest';
import {
  nativeBlendIndexedAndDraw,nativeBlendIndexedPixels,nativeBuildPaletteLookup,
  nativeBuildDefaultPalette,
  nativeDarkenedColorPixel,
  nativeFlashColorPixel,nativePaletteColorIndex,nativeStatusColorPixel,
  nativeLoadPaletteResource,nativeUploadDisplayPalette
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
    expect([...entries.slice(0x3a*4,0x40*4)]).toEqual([
      0,0,63,0, 63,0,63,0, 0,63,0,0,
      63,63,0,0, 0,63,63,0, 63,63,63,0
    ]);
  });

  it('preserves the verified 0x47E867 channel and range order',()=>{
    const makeState=(mode:number)=>({
      currentSurface:0,drawModes:[mode],shifts:[4],
      platformMode:0,colorDepth:8,
      dibPalette:new Uint8Array(1024).fill(0xa5),
      logicalPalette:new Uint8Array(1024).fill(0xa5)
    });
    const source=new Uint8Array(768);
    for(let index=0;index<768;index+=3){
      source[index]=1;source[index+1]=2;source[index+2]=3;
    }
    const events:string[]=[];
    const host={
      selectPalette:()=>events.push('select'),
      uploadPalette:()=>events.push('upload'),
      animatePalette:(start:number,count:number,entries:Uint8Array)=>
        events.push(`animate:${start}:${count}:${entries.length}`),
      redraw:()=>events.push('redraw')
    };
    const state=makeState(7);
    nativeUploadDisplayPalette(state,0,256,source,host);
    expect([...state.dibPalette.slice(10*4,10*4+4)])
      .toEqual([0x20,0x10,0x30,0xa5]);
    expect([...state.logicalPalette.slice(10*4,10*4+4)])
      .toEqual([0x30,0x10,0x20,0xa5]);
    expect([...state.logicalPalette.slice(9*4,9*4+4)])
      .toEqual([0xa5,0xa5,0xa5,0xa5]);
    expect([...state.logicalPalette.slice(246*4,246*4+4)])
      .toEqual([0xa5,0xa5,0xa5,0xa5]);
    expect(events).toEqual(['select','animate:10:236:944']);
    const nonMode7=makeState(3);
    nativeUploadDisplayPalette(nonMode7,8,4,source,host);
    expect([...nonMode7.logicalPalette.slice(12*4,12*4+4)])
      .toEqual([0x20,0x30,0x10,0xa5]);
    expect([...nonMode7.logicalPalette.slice(11*4,11*4+4)])
      .toEqual([0xa5,0xa5,0xa5,0xa5]);
  });

  it('preserves 0x41E050 container, shift and short-tail order',()=>{
    const state={
      drawMode:0,
      paletteBytes:new Uint8Array(768).fill(0xa5),
      lookupBytes:new Uint8Array(4096).fill(0xa5)
    };
    const events:string[]=[];
    nativeLoadPaletteResource(state,3,1,{
      setPixelMode:mode=>events.push(`mode:${mode}`),
      openPalette:mode=>{events.push(`open:${mode}`);return true;},
      readPalette:index=>{
        events.push(`read:${index}`);
        return Uint8Array.from([0x12,0x34,0x56,0x78,0x9a,0xbc]);
      },
      closePalette:()=>events.push('close')
    });
    expect(events).toEqual(['mode:7','open:1','read:3','close']);
    expect(state.drawMode).toBe(7);
    expect([...state.paletteBytes.slice(0,8)]).toEqual([
      1,3,5,7,9,11,0x0a,0x0a
    ]);
    expect(state.lookupBytes.some(value=>value!==0xa5)).toBe(true);
    events.length=0;
    nativeLoadPaletteResource(state,9,3,{
      setPixelMode:mode=>events.push(`mode:${mode}`),
      openPalette:mode=>{events.push(`open:${mode}`);return false;},
      readPalette:()=>{throw new Error('must not read');},
      closePalette:()=>{throw new Error('must not close');}
    });
    expect(events).toEqual(['mode:7','open:3']);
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
