import {describe,expect,it} from 'vitest';
import {
  NATIVE_UI_LIST_SURFACE,NATIVE_UI_LIST_THEME,nativeUiListCssColor
} from '../../src/host/nativeUiListTheme';
import pattern from '../../data/mappings/native-system-face-pattern.json';
import terrainHeader from
  '../../data/mappings/native-terrain-header-glyphs.json';


describe('native UI list palette',()=>{
  it('maps the six audited palette indices and literal COLORREF values',()=>{
    expect(NATIVE_UI_LIST_THEME.source).toContain('0x464599');
    expect([
      0x1000013,0x1000015,0x100001e,0,0x10000aa,0x1000014,0x1000018
    ].map(nativeUiListCssColor)).toEqual([
      '#e0e0e0','#c0c0c0','#202020','rgb(0,0,0)',
      '#901060','#d0d0d0','#909090'
    ]);
    expect(nativeUiListCssColor(0x80)).toBe('rgb(128,0,0)');
    expect(nativeUiListCssColor(0xff0000)).toBe('rgb(0,0,255)');
    expect(NATIVE_UI_LIST_SURFACE.normalEven).toEqual({
      20:[255,255,255],21:[244,244,244],22:[224,224,224]
    });
    expect(NATIVE_UI_LIST_SURFACE.normalOdd).toEqual({
      20:[226,226,226],21:[209,209,209],22:[192,192,192]
    });
    expect(NATIVE_UI_LIST_SURFACE.selected).toEqual({
      20:[18,113,170],21:[17,104,157],22:[16,96,144]
    });
    expect(NATIVE_UI_LIST_SURFACE.unavailableSelected).toEqual({
      20:[245,245,245],21:[226,226,226],22:[208,208,208]
    });
  });

  it('maps the live dialog-HDC terrain palette indices',()=>{
    expect([
      0x100001e,0x1000075,0x100003d,0x100005b,0x1000026,0x1000024
    ].map(nativeUiListCssColor)).toEqual([
      '#202020','#704080','#0000a0','#009000','#f06000','#f09020'
    ]);
  });

  it('maps every pixel of the native 48x48 brush pattern',()=>{
    const kinds=[
      'normalEven','normalOdd','selected','unavailableSelected'
    ] as const;
    const indices=Buffer.from(pattern.indicesBase64,'base64');
    expect(indices).toHaveLength(2304);
    for(const kind of kinds){
      const shades=NATIVE_UI_LIST_SURFACE[kind] as Record<
        number,readonly [number,number,number]
      >;
      for(const index of indices){
        expect(shades[index],`${kind} pattern index ${index}`).toBeDefined();
      }
    }
  });

  it('does not invent a color for an unaudited palette index',()=>{
    expect(()=>nativeUiListCssColor(0x10000ff)).toThrow(
      'Unmapped native UI palette index 0xff'
    );
  });

  it('keeps the final native terrain-header glyph cells exact',()=>{
    expect(terrainHeader.columns.map(column=>column.label)).toEqual([
      '\u5730\u5f62','\u541b\u4e3b','\u6b65\u5175','\u5f13\u5175',
      '\u9a91\u5175','\u5f13\u9a91','\u70ae\u8f66','\u6b66\u672f',
      '\u8d3c\u5175','\u7b56\u58eb','\u98ce\u6c34','\u9053\u58eb',
      '\u9a91\u7b56','\u821e\u5a18'
    ]);
    expect(terrainHeader.columns.map(column=>column.width)).toEqual([
      105,...Array(13).fill(34)
    ]);
    expect(terrainHeader.columns.map(column=>column.inkCount)).toEqual([
      96,95,77,75,97,96,98,84,101,86,77,94,115,123
    ]);
    expect(terrainHeader.columns[0]!.inkBounds).toEqual([5,2,27,13]);
  });
});
