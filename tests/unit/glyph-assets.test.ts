import {expect,it} from 'vitest';
import {
  NATIVE_COMBO_GDI_TEXT_METRICS,NATIVE_DIALOG_GDI_TEXT_METRICS,NATIVE_GDI_GLYPH_SHA256,
  NATIVE_GDI_TEXT_METRICS,NATIVE_TAB_GDI_TEXT_METRICS,
  NATIVE_TERRAIN_GDI_TEXT_METRICS,
  decodeNativeGlyphHex,
  nativeCapturedActionMenuGlyph,
  nativeCapturedActionMenuLabelBackgroundMask,
  nativeCapturedActionMenuLabelMask,nativeCapturedComboGDIGlyph,
  nativeCapturedDialogGDIGlyph,nativeCapturedGDIGlyph,
  nativeCapturedTerrainGDIGlyph,
  nativeCapturedTabGDIGlyph,nativeEncodeGbkText
} from '../../src/native/functions/glyphAssets';

it('decodes both uppercase and lowercase native glyph hex',()=>{
  expect([...decodeNativeGlyphHex('5D5d')]).toEqual([0x5d,0x5d]);
});

it('uses the native 0x47CB16 SimSun text metrics',()=>{
  expect(NATIVE_GDI_GLYPH_SHA256)
    .toBe('199b1b67cf966ead46c49b430b9aab84bdc7d4f0e8dfa8e0ebeec5da280b01e0');
  expect(NATIVE_GDI_TEXT_METRICS).toEqual({
    height:16,
    ascent:14,
    descent:2,
    internalLeading:0,
    externalLeading:2,
    maxCharWidth:8,
    verticalOffset:2
  });
});

it('encodes host text as native CP936 bytes',()=>{
  expect([...nativeEncodeGbkText('A曹操\r\n')])
    .toEqual([0x41,0xb2,0xdc,0xb2,0xd9,0x0d,0x0a]);
  expect([...nativeEncodeGbkText('😀')]).toEqual([0x3f]);
});

it('returns fixed single-byte and double-byte GDI masks',()=>{
  expect([...nativeCapturedGDIGlyph(0x41,false)])
    .toEqual([
      0x00,0x00,0x00,0x00,0x00,0x10,0x10,0x18,
      0x28,0x28,0x24,0x3c,0x44,0x42,0x42,0xe7
      ,0x00,0x00
    ]);
  expect([...nativeCapturedGDIGlyph(0xb2dc,true)])
    .toEqual([
      0x00,0x00,0x00,0x00,0x04,0x40,0x04,0x40,
      0xff,0xfe,0x04,0x40,0x3f,0xf8,0x24,0x48,
      0x3f,0xf8,0x24,0x48,0x3f,0xf8,0x00,0x00,
      0x1f,0xf0,0x10,0x10,0x1f,0xf0,0x10,0x10,
      0x1f,0xf0,0x10,0x10
    ]);
});

it('retains the native blank glyph branches',()=>{
  expect(nativeCapturedGDIGlyph(0x20,false).every(value=>value===0))
    .toBe(true);
  expect(nativeCapturedGDIGlyph(0xa1a1,true).every(value=>value===0))
    .toBe(true);
});

it('uses the live dialog and Tab-control 12px SimSun font',()=>{
  expect(NATIVE_DIALOG_GDI_TEXT_METRICS).toEqual({
    height:12,
    ascent:10,
    descent:2,
    internalLeading:0,
    externalLeading:2,
    maxCharWidth:6,
    verticalOffset:6
  });
  expect([...nativeCapturedDialogGDIGlyph(0xcee4,true)]).toEqual([
    0,0,0,0,0,0,0,0,0,0,0,0,1,0,125,64,
    1,32,1,0,255,224,17,0,17,0,93,0,80,128,80,160,
    92,96,224,32
  ]);
  expect(NATIVE_TAB_GDI_TEXT_METRICS).toEqual({
    height:12,
    ascent:10,
    descent:2,
    internalLeading:0,
    externalLeading:2,
    maxCharWidth:6,
    verticalOffset:4
  });
  expect([...nativeCapturedTabGDIGlyph(0xcee4,true)]).toEqual([
    0,0,0,0,0,0,0,0,1,0,125,64,1,32,1,0,
    255,224,17,0,17,0,93,0,80,128,80,160,92,96,224,32
  ]);
  expect([...nativeCapturedTabGDIGlyph(0x41,false)]).toEqual([
    0,0,0,0,0,0,0,16,16,40,40,40,56,68,68,238
  ]);
  expect([...nativeCapturedTabGDIGlyph(0xd2bb,true,{
    resourceId:325,state:'inactive',label:'道具一览',characterIndex:2
  })]).toEqual([
    0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
    0,0,0,0,127,224,0,0,0,0,0,0,0,0,0,0
  ]);
  expect([...nativeCapturedActionMenuGlyph({
    resourceId:279,state:'disabled',label:'攻击',characterIndex:0
  })!]).toEqual([
    1,0,1,0,125,0,17,240,18,32,21,32,17,32,17,64,
    28,128,97,64,2,32,4,16,0,0,0,0,0,0,0,0
  ]);
  const actionLabel= nativeCapturedActionMenuLabelMask('disabled','攻击')!;
  expect({width:actionLabel.width,height:actionLabel.height}).toEqual({
    width:24,height:12
  });
  expect([...actionLabel.mask].reduce(
    (count,value)=>count+value.toString(2).replace(/0/g,'').length,0
  )).toBe(83);
  const cancelLabel=nativeCapturedActionMenuLabelMask(
    'enabled','\u53d6\u6d88'
  )!;
  expect([...cancelLabel.mask].reduce(
    (count,value)=>count+value.toString(2).replace(/0/g,'').length,0
  )).toBe(99);
  expect([...cancelLabel.mask.slice(0,3)]).toEqual([0,0,8]);
  const itemBackground=nativeCapturedActionMenuLabelBackgroundMask(
    'disabled','\u9053\u5177'
  )!;
  expect({width:itemBackground.width,height:itemBackground.height}).toEqual({
    width:24,height:13
  });
  expect([...itemBackground.mask].reduce(
    (count,value)=>count+value.toString(2).replace(/0/g,'').length,0
  )).toBe(27);
  const attackBackground=nativeCapturedActionMenuLabelBackgroundMask(
    'disabled','\u653b\u51fb'
  )!;
  expect({
    width:attackBackground.width,height:attackBackground.height
  }).toEqual({width:24,height:14});
  expect([...attackBackground.mask].reduce(
    (count,value)=>count+value.toString(2).replace(/0/g,'').length,0
  )).toBe(210);
  const pressedAttackBackground=nativeCapturedActionMenuLabelBackgroundMask(
    'disabled-pressed','\u653b\u51fb'
  )!;
  expect({
    width:pressedAttackBackground.width,
    height:pressedAttackBackground.height
  }).toEqual({width:24,height:14});
  expect([...pressedAttackBackground.mask].reduce(
    (count,value)=>count+value.toString(2).replace(/0/g,'').length,0
  )).toBe(212);
});

it('uses the native -14px bold terrain-cost font',()=>{
  expect(NATIVE_TERRAIN_GDI_TEXT_METRICS).toEqual({
    height:14,ascent:12,descent:2,internalLeading:0,
    externalLeading:2,maxCharWidth:8,verticalOffset:4
  });
  expect([...nativeCapturedTerrainGDIGlyph(0xcee4,true)]).toEqual([
    0,0,0,0,0,0,0,0,0,240,127,216,0,216,0,192,
    255,252,12,192,12,192,111,192,108,192,108,96,108,108,111,188
  ]);
});

it('uses the resource-327 ComboBox WM_GETFONT glyph atlas',()=>{
  expect(NATIVE_COMBO_GDI_TEXT_METRICS).toEqual({
    height:12,ascent:10,descent:2,internalLeading:0,externalLeading:2,
    maxCharWidth:6,verticalOffset:0
  });
  expect([...nativeCapturedComboGDIGlyph(0xb2dc,true)]).toEqual([
    0x0a,0x00,0xff,0xe0,0x0a,0x00,0x7f,0xc0,
    0x4a,0x40,0x7f,0xc0,0x4a,0x40,0x7f,0xc0,
    0x20,0x80,0x3f,0x80,0x20,0x80,0x3f,0x80
  ]);
  expect(nativeCapturedComboGDIGlyph(0x1234,true).every(value=>value===0))
    .toBe(true);
});
