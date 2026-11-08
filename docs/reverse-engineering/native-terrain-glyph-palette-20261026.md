# Native terrain glyph palette (2026-10-26)

The terrain overview does not render `0x46CC75` colours as literal low-byte
RGB values. Its return values `0x100001E/0x1000075/0x100003D/0x100005B/
0x1000026/0x1000024` are `PALETTEINDEX` values (`0x01000000 | index`). The
RGB result therefore comes from the logical palette selected into the native
dialog HDC, not directly from the battle scene palette.

The live probe in `observe_live_game.py` now hooks `DrawTextExA`, reads
`GetTextColor`, obtains the HDC palette with `GetCurrentObject(..., OBJ_PAL)`
and resolves entries through `GetPaletteEntries`. Opening resource 335 returned:

| Native index | HDC RGB |
| ---: | --- |
| `0x1E` | `32,32,32` |
| `0x75` | `112,64,128` |
| `0x3D` | `0,0,160` |
| `0x5B` | `0,144,0` |
| `0x26` | `240,96,0` |
| `0x24` | `240,144,32` |

This resolves the apparent conflict between the static CP936 symbol strings
and the live screenshot. It also explains why the first Web correction drew
the right symbols with the wrong scene-dependent colours. `nativeUiListTheme`
now resolves these audited palette indices to their live HDC RGB values, and
the terrain and shop row painters share that conversion.

Verification: `native-ui-list-theme.test.ts`, `terrain-overview.test.ts`, the
battle toolbar information E2E, and the resource-327/328/329 shop E2E all pass.

## Font split

The same live HDC trace read the selected `LOGFONTA` through `GetObjectA`.
Terrain names and ListView headers use `-12`, weight `400`, charset `134`,
`宋体`; the cost cells create `-14`, weight `700`, width `0` in `0x46C7A0`.
Web must therefore use two glyph sources, not the dialog font for both.

`data/mappings/native-terrain-gdi-glyphs.json` is the captured `-14 bold`
CP936 raster set. `glyph-assets.test.ts` pins its 14px/8px metrics and a
representative mask. Header/name cells remain on the regular 12px dialog glyph
set.

The standalone binary header mask omitted two ink rows present in the final
ListView compositor. `tools/verify-native-list-surface-strips.py` now exports
all 14 final header cells to `native-terrain-header-glyphs.json`; Canvas draws
those packed masks directly. The unit test pins labels, widths and ink counts,
and S00 pins the same 14 per-cell ink counts after browser drawing.
