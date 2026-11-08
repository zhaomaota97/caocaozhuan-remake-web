# Native battle text panel

`0x4327EF` is now registered as `nativePresentBattleText4327ef`. The function
keeps the native state fields `+0x60` (text-cell x), `+0x64` (text-cell y) and
`+0x68` (history restoration request) in a byte-backed state object.

## Native order

When `+0x68` is nonzero, the function:

1. sets draw value `4` with parameters `0x1F,0`;
2. reads the current `0x280x0x50` panel at `(0,0x168)` into resource zero;
3. copies `0xC800` bytes to offset `0x20800`;
4. darkens five frames through `0x430480`;
5. blits each frame to `(0,0x168)` and waits two native ticks;
6. reads the panel into resource zero again and clears `+0x68`.

The line advance then applies `+0x18` when the third argument is nonzero. A
zero second argument, or a post-advance y above `0x1B7`, resets the cursor to
`(8,0x170)` and restores the saved panel.

Text colors are written in the native order `red=4`, line origin `0`,
`green=0x12`, `blue=0`. Each line is rendered through `0x42C8B0` with pacing
enabled. The returned byte count advances both the string and `+0x60`; each
remaining line resets x to `8` and advances y by `0x18`.

The cursor visibility wrapper `0x426066` runs before and after the optional
input wait. When common word zero has bit `0x800`, the native low-pixel cursor
loop `0x42C733` runs; otherwise config byte `+0x10` selects the exact `5`, `10`
or `20` tick pacing through `0x42C646`.

## Host boundary

The host supplies indexed surface bytes, resource buffers, cursor visibility,
glyph rasterization and the timer/message pump. The panel geometry, history
copy/darken order, cursor state fields, text advancement and pacing selection
remain native.

`tests/unit/battle-text-panel.test.ts` verifies the five history frames,
buffer-copy/history read order, line state, text cursor advance and the
message-speed branch.

## 0x42CB6D MARK panel resources

The battle phrase path at `0x42CB6D` draws a 432x96 panel from
`MARK.E5:0x18DC0`. The Web host now consumes the original indexed resources
instead of approximating the panel with a single rectangle:

| resource | offset | size | use |
| --- | ---: | ---: | --- |
| panel tile | `0x18DC0` | 48x48 | repeated nine by two times |
| horizontal pointer | `0x196C0` | 16x16 | edge orientation, horizontal role |
| vertical pointer | `0x197C0` | 16x16 | edge orientation, vertical role |
| alternate pointer 0 | `0x198C0` | 16x16 | selected-side tail |
| alternate pointer 1 | `0x199C0` | 16x16 | selected-side tail |
| left cap | `0x19AC0` | 16x64 | text box left cap |
| right cap | `0x19EC0` | 16x64 | text box right cap |

The opaque index colors are recovered as `0x12=(240,240,240)`,
`0x6C=(224,208,176)`, `0x80=(240,240,192)`,
`0x81=(208,208,160)`, `0x82=(176,176,128)`,
`0x83=(144,144,96)`, `0x85=(112,96,64)` and
`0x87=(80,64,32)`. The source SHA-256 is pinned in
`data/mappings/native-battle-text-assets.json`; the exporter is
`tools/export-native-battle-text-assets.py`.

The native order draws the panel, captured 16x16 orientation icon, portrait,
blue `0x3A` character name, solid `0x12` text interior, tail and two caps. It
then renders up to three `0x120`-wide rows at `0x14` spacing through
`0x42C8B0`, starting at y offset `0x1E`. The host restores the captured 16x16
cell after the panel, matching the native temporary icon.

While auditing this path, `0x473202` exposed a shared implementation error:
the bottom/right edge rows had been shifted by an invented `-3`, and the
selected/unselected branch was keyed to the destination surface index rather
than the `selected` argument. Both now follow the pseudocode call order.

## Stable record identity and GDI text cells

A live `--trace-battle-text` run recorded `0x42CB6D` with `param_2 = 0xD3`
(unit 211) and text `喔喔喔……！`. The Web host previously compared a newly
allocated `NativeRecord` object on every draw, so the pane side toggled on every
repaint. The host now supplies a stable character-table address through
`recordIdentity`; five consecutive draws remain at `horizontal=0`.

Normalized native and Web 432x96 crops then exposed a second error. The HDC
font used for battle body text is `height=-16, width=8, weight=0, charset=134`
and the native cursor advances in fixed eight-pixel cells (`0x40F548` uses
`cellX << 3`). Canvas had used the `height=-12` dialog raster with six pixels
for both width and advance. Battle body text now uses the native 16px glyph
atlas with eight-pixel cells. The character name remains on its measured 12px
dialog raster with a six-pixel advance. Tab owner-draw text keeps its separate
six-pixel exception.

For unit 211 and the captured phrase, the native and Web text bounds are:

| field | native | Web |
| --- | --- | --- |
| name exact-blue bbox | `(16,6)-(46,21)` | `(16,6)-(46,21)` |
| body exact-black bbox | `(32,31)-(115,45)` | `(32,31)-(115,45)` |
| portrait index | same yellow FACE image | `185` |

The final audit found two root causes. The speaker name had incorrectly used
the 12px dialog atlas; `0x40FAA0` draws it through the same 16px game-font state
as the body. The 16px atlas also retained only fourteen of sixteen visual rows,
and the horizontal/shadow expansion stopped at the original sixteen-row size.
The exporter and both expansion functions now preserve all eighteen source rows,
so the renderer consumes the full sixteen visual rows at `verticalOffset=2`.
Finally, FACE palette bytes are B,R,G nibble sources and must be expanded with
`& 0xF0`; using the unmasked bytes shifted every portrait channel.

For unit 211 and this phrase, all 432x96 pixels now match. The name has 152
exact-blue pixels and the body 472 exact-black pixels at identical bounds.
`npm run verify:battle-text-panel` checks complete RGB equality and reports zero
different pixels.

## Floating combat amount

`0x44FAF1` is registered as `nativeDrawCombatAmount44faf1`. It resolves actor
slot byte `+0x06` through `0x403360`, subtracts view `+0x3C/+0x40`, converts
the remaining x to an 8-pixel text cell and adds viewport top `0x38`.

The function writes red `4`, the caller's green, blue `0`, shadow selector `1`
and the caller's shadow value before rendering. `0x42F114` converts the amount
to GBK full-width digits (`A2 B0`, `A2 B1`, and so on), and those bytes are
passed directly to the text processor. A zero amount or an actor outside view
`+0x14/+0x18` returns before any text state or presentation write.

The pseudocode and machine code contain one local-string length read at
`0x44FB19`; its result is written to the dead byte at `[ebp-4]` and is never
consumed. The port executes `0x47FC5A` but discards the value. The subsequent
`0x42F114` wide-decimal buffer, all bounds checks and text-state ordering
remain.
