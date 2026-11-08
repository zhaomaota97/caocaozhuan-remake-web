import cursorManifest from '../../data/mappings/native-cursor-manifest.json';
import {
  NATIVE_CURSOR_MODES,nativeCursorCssValue
} from '../../src/host/nativeCursor';
import {
  nativeApplyCursorMode,nativeSetCursorMode
} from '../../src/native/functions/windowMessages';
import {expect,it} from 'vitest';

it('maps the original 24 cursor modes to their resource table entries',()=>{
  expect(cursorManifest.sourceSha256).toBe(
    '199b1b67cf966ead46c49b430b9aab84bdc7d4f0e8dfa8e0ebeec5da280b01e0'
  );
  expect(NATIVE_CURSOR_MODES).toHaveLength(24);
  expect(NATIVE_CURSOR_MODES.slice(0,12).map(mode=>mode.resourceId))
    .toEqual([123,127,121,120,122,117,118,116,115,119,125,126]);
  expect(NATIVE_CURSOR_MODES.slice(12).map(mode=>mode.resourceId))
    .toEqual([
      0x7f00,0x7f01,0x7f02,0x7f03,0x7f04,0x7f82,
      0x7f83,0x7f84,0x7f85,0x7f86,0x7f88,0x7f8a
    ]);
  expect(NATIVE_CURSOR_MODES.map(mode=>mode.mode))
    .toEqual(Array.from({length:24},(_,index)=>index));
});

it('exports each application cursor with its loaded 32x32 hotspot',()=>{
  expect(cursorManifest.cursors).toHaveLength(12);
  for(const cursor of cursorManifest.cursors){
    expect(cursor).toMatchObject({
      width:32,
      height:32,
      hotspot:[0,0],
      monochrome:true
    });
    expect(cursor.png).toMatch(/^public\/assets\/native-cursors\/cursor-[0-9a-f]{4}\.png$/);
  }
});

it('clamps unknown modes to the native system arrow and emits CSS cursors',()=>{
  expect(NATIVE_CURSOR_MODES.slice(0,12).map(mode=>
    nativeCursorCssValue(mode.mode).replaceAll(String.fromCharCode(34),'')
  )).toEqual(NATIVE_CURSOR_MODES.slice(0,12).map(mode=>
    `url(/assets/native-cursors/${mode.asset}) 0 0, auto`
  ));
  expect(NATIVE_CURSOR_MODES.slice(12).map(mode=>
    nativeCursorCssValue(mode.mode)
  )).toEqual([
    'default','text','wait','crosshair','n-resize',
    'nwse-resize','nesw-resize','ew-resize','ns-resize',
    'move','not-allowed','progress'
  ]);
  expect(nativeCursorCssValue(0x18)).toBe('default');
  expect(nativeCursorCssValue(-1)).toBe('default');
});

it('applies the cursor only while the native target window is active',()=>{
  const state={window:undefined as unknown,mode:12};
  nativeSetCursorMode(state,'main',5);
  expect(state).toEqual({window:'main',mode:5});
  const applied:number[]=[];
  nativeApplyCursorMode(state,{
    activeWindow:()=> 'other',
    setCursor:index=>applied.push(index)
  });
  expect(applied).toEqual([]);
  nativeApplyCursorMode(state,{
    activeWindow:()=> 'main',
    setCursor:index=>applied.push(index)
  });
  expect(applied).toEqual([5]);
});
