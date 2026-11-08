# Native modal dialog font parity (2026-10-25)

## Evidence

Resource 166 declares a 9-point `宋体` dialog font. A live native capture of
the Unit Info dialog, opened by right-clicking the real `SV01` actor slot 0,
renders the five owner-draw tabs and the associated page through the actual
parent window procedure. The live control captures are stored as:

- `native-live-ui-states-20261025/native-unit-info-tab-live-selected-0.png`
- `native-live-ui-states-20261025/native-unit-info-tab-live-selected-1.png`
- `native-live-ui-states-20261025/native-unit-info-tab-live-selected-2.png`
- `native-live-ui-states-20261025/native-unit-info-tab-live-selected-3.png`
- `native-live-ui-states-20261025/native-unit-info-tab-live-selected-4.png`

`0x472000` uses `TCM_GETITEMA`, `GetTextExtentPoint32A`, `TCM_GETITEMRECT`
and the system `DrawText` path. These are GDI dialog-font semantics, not the
16-pixel game-map bitmap font used by `0x47E79B/0x47E6B9`.

## Native font fixture

A background live probe now reads the resource-166 Tab's own `WM_GETFONT`
handle, selects it into a memory DC and calls `GetTextMetricsA` and
`GetTextExtentPoint32A` with the five real GBK labels. The Tab layout metrics
are the same 12-pixel dialog metrics used by ordinary modal text:

| Metric | Value |
| --- | ---: |
| height | 12 |
| ascent | 10 |
| descent | 2 |
| internal leading | 0 |
| external leading | 2 |
| average character width | 6 |

The two-character labels measure `24x24` and the four-character labels measure
`48x48` through `GetTextExtentPoint32A`. The earlier 14px claim came from a
screenshot/font candidate comparison; it was not a direct Tab HDC trace and is
superseded by this measurement.

`tools/export-native-gdi-glyphs.py` accepts font height, width, charset,
face, source and font-address parameters. Running:

```text
npm run export:dialog-glyphs
npm run export:tab-glyphs
npm run export:tab-live-glyphs
```

produces a full 23,940-glyph dialog table in
`native-dialog-gdi-glyphs.json`. The GDI Tab export is filtered to the 14
unique CP936 characters present in every template's `nativeTabItems` and is
the fallback raster. The live export records final 12x12 cells from resource
166 and the off-screen resource-325 `0x471FDE -> 0x472000` render. It stores
both generic glyphs and occurrence-specific masks keyed by resource, label,
active/inactive state and character index. This is necessary because GDI
subpixel placement makes repeated characters differ by one or two edged pixels.
`tests/unit/glyph-assets.test.ts` pins both metric sets, generic and
occurrence-specific masks, and the single-byte fallback.

## Web alignment

Ordinary modal text uses the 12-pixel dialog glyph source and 6-pixel
half-cell advance. The Tab uses the same 12px/6px layout. Its primary mask is
the final 12x12 cell captured from the live `0x472000` owner-draw path; the
generic GDI table remains the fallback for unobserved characters. DrawText
centering uses integer rectangle arithmetic so the 1bpp raster does not
acquire Canvas antialias pixels.

The selected-strategy `150x40` crop now matches the native capture exactly:
691 pure-black text pixels, a 120px horizontal top-row span, and per-item
counts `[88, 105, 120, 184, 194]`. The S01 E2E pins those totals and all five
item rectangles. This also caught a decoder defect where lowercase exported
hex was interpreted as if it were uppercase; the decoder and the live export
now have explicit regression coverage.

The resource-325 S00 path separately pins both selected states. Its two item
labels match native counts `[161, 162]` and `[161, 161]`, with exact
horizontal bounds and the two-pixel active-row shift.
