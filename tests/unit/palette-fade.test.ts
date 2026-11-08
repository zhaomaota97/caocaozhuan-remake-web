import {expect,it} from 'vitest';
import {
  nativeClearPalette41e222,nativeFadeInPalette41e405,
  nativeFadeOutPalette41e231,nativePaletteSelector40709a,
  nativePaletteSelector41de30,nativePaletteSelector41de70,
  nativePaletteSelector41deb0,nativePaletteSelector41def0,
  nativePaletteSelector41df30,nativePrepareAndFade41e5c2,
  nativeShadePalette41e405,
  type NativePaletteFadeHost,NativePaletteFadeState
} from '../../src/native/functions/paletteFade';
import type {NativeSurfaceDrawState}
  from '../../src/native/functions/windowDrawingState';

function paletteState(depth:number):NativePaletteFadeState{
  const draw:NativeSurfaceDrawState={
    currentSurface:0,deferred:false,
    surfaceWidth:[320],surfaceHeight:[200],
    dirty:{x:[0],y:[0],width:[0],height:[0]},
    drawModes:[0],drawMasks:[0],drawValues:[0],
    drawParametersA:[0],drawParametersB:[0]
  };
  return {
    palette:new Uint8Array(0x300),
    upload:{
      currentSurface:0,drawModes:[7],shifts:[0],
      platformMode:1,colorDepth:depth,
      dibPalette:new Uint8Array(0x300),
      logicalPalette:new Uint8Array(0x300)
    },
    draw,timer:{value:0}
  };
}

function host(
  depth:number,events:string[]
):NativePaletteFadeHost{
  let now=0;
  return {
    selectPalette:()=>events.push('select'),
    uploadPalette:()=>events.push('upload'),
    animatePalette:(start,count)=>
      events.push(`animate:${start}:${count}`),
    redraw:()=>events.push('redraw'),
    pumpOne:()=>{now+=10;events.push('pump');},
    displayDepth:()=>depth,
    nowMs:()=>now,
    prepareWindow:()=>events.push('prepare'),
    finishWindow:()=>events.push('finish')
  };
}

it('preserves 0x40709A signed selector and the five wrapper indexes',()=>{
  const record={bytes:new Uint8Array(0x30)};
  record.bytes[0x21]=0x7f;
  record.bytes[0x22]=0x80;
  record.bytes[0x23]=4;
  record.bytes[0x24]=5;
  record.bytes[0x25]=6;
  expect(nativePaletteSelector40709a(record,0,1)).toBe(-2);
  expect(nativePaletteSelector40709a(record,1,0)).toBe(-128);
  nativePaletteSelector41de30(record,0);
  nativePaletteSelector41de70(record,0);
  nativePaletteSelector41deb0(record,0);
  nativePaletteSelector41def0(record,0);
  nativePaletteSelector41df30(record,0);
});

it('clears palette entries through 0x41E222/231 without pumping',()=>{
  const state=paletteState(8);
  state.palette.fill(0x40);
  const events:string[]=[];
  nativeClearPalette41e222(state,host(8,events));
  expect(events.slice(0,3)).toEqual([
    'upload','animate:10:236'
  ]);
  expect(state.upload.logicalPalette.slice(40,44)).toEqual(
    Uint8Array.from([0,0,0,0])
  );
});

it('fades to black through 0x41E231 on an eight-bit display',()=>{
  const state=paletteState(8);
  state.palette.fill(10);
  const events:string[]=[];
  nativeFadeOutPalette41e231(state,1,host(8,events));
  expect(
    events.filter(value=>value==='upload')
  ).toHaveLength(11);
  expect(events).toContain('animate:10:236');
  expect(events.filter(value=>value==='pump').length).toBeGreaterThan(0);
});

it('fades in and restores the full palette through 0x41E405',()=>{
  const state=paletteState(16);
  state.palette.set([10,20,30],30);
  const events:string[]=[];
  nativeFadeInPalette41e405(state,host(16,events));
  expect(state.draw.drawModes[0]).toBe(7);
  expect(
    events.filter(value=>value==='upload')
  ).toHaveLength(11);
  expect(state.upload.logicalPalette.slice(40,43)).toEqual(
    Uint8Array.from([20,30,10])
  );
  expect(events.at(-1)).toBe('finish');
});

it('shares the exact 0x41E405 palette range and integer scaling',()=>{
  const source=new Uint8Array(0x300).fill(255);
  const destination=new Uint8Array(0x300).fill(7);
  nativeShadePalette41e405(destination,source,9);
  expect(destination.slice(0,0x0a*3).every(value=>value===7)).toBe(true);
  expect(destination.slice(0x0a*3,0xf6*3).every(value=>value===229)).toBe(true);
  expect(destination.slice(0xf6*3).every(value=>value===7)).toBe(true);
});

it('prepares the window before 0x41E5C2 staged fade-out',()=>{
  const state=paletteState(16);
  const events:string[]=[];
  nativePrepareAndFade41e5c2(state,host(16,events));
  expect(events[0]).toBe('prepare');
  expect(
    events.filter(value=>value==='upload')
  ).toHaveLength(11);
});
