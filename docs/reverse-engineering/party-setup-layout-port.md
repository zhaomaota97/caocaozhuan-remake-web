# Native party-setup layout port

`0x45EA9F` is the layout phase of the resource-236 party-setup dialog. It is
called from `0x45E87D` on `WM_INITDIALOG` before the candidate, selected-slot,
tab and detail refresh routines.

## Parent layout

The dialog client height is reduced by the portrait height, four pixels, the
selected-panel height and the count-label client height. The remaining height
is divided by two and used as the portrait's vertical origin. The portrait and
selected panels are horizontally centered over control `0x43F`.

| Element | Control | Native size |
| --- | ---: | --- |
| Portrait host | `0x43F` | `400x296` plus a two-pixel frame |
| Selected-slot host | `0x441` | `400x128` plus a two-pixel frame |
| Count label | `0x56C` | resource-236 client rectangle |
| Name window host | `0x434` | `58x84` plus a two-pixel frame |

The two image sizes are independently confirmed by `U_SELECT.E5`: entry 3 is
118,400 indexed pixels and entry 4 is 51,200. The name size is confirmed by
the resource-236 control rectangle and the centering arithmetic.

## Resource and drawing order

The native routine initializes one `U_SELECT.E5` read context and performs
these reads before closing it:

| Order | Entry | Role |
| ---: | ---: | --- |
| 1 | 3 | `400x296` portrait-area background |
| 2 | 4 | `400x128` selected-slot background |
| 3 | 0 | optional-candidate `50x50` tile |
| 4 | 1 | threshold-candidate `50x50` tile |
| 5 | 2 | required-candidate `50x50` tile |

Entries 0-2 are cached at stride `0xC80`. The selected background is drawn on
surface 8; candidate tiles use `(index % 8) * 50` and
`(index / 8) * 64 + 13`. The number of drawn slots is the object's native
`+0x10C` limit. A slot uses entry 2 below `+0x110`, entry 1 below
`floor(limit * 2 / 3)`, and entry 0 otherwise.

All drawing-surface allocation, pixel blits and Win32 parent/move/show calls
remain host sinks. Resource selection, indexes, dimensions, ordering, slot
classification and control geometry stay in the native function.

## Validation

`tests/unit/party-setup.test.ts` decodes the original `U_select.e5`, checks
the recovered entry output sizes, and verifies the portrait, count, selected
panel, five slot tiles, parent changes, final name-window position and resource
handle lifetime in native order.
## First-frame resource gate

The party-setup dialog now waits for every roster movement image before
publishing `partySetupView`. The HTML hit surface remains hidden until the
Canvas dialog accepts the same generation token, so neither layer exposes a
blank/partially loaded first frame. Closing the dialog invalidates an in-flight
open. The native resource-236 geometry and callback routing are unchanged; the
R_28 command E2E remains green.

## 2026-11-01 Web integration correction

A live S_01 seven-member dialog exposed four host-integration defects that were
not visible in the function-level tests:

- The Canvas renderer used the captured template's initial control rectangles
  (`[6,8,399,306]` and `[6,330,399,108]`) instead of the positions produced by
  `0x45EA9F`. Applying the native layout arithmetic yields the `402x298`
  portrait host at `(4,6)`, the `169x14` count control at `(4,304)`, and the
  `402x130` selected host at `(4,318)` for the `599x455` client.
- U_SELECT entries 3 and 4 were decoded only as intermediate layout data. The
  Web now exports and composites the complete `400x296` roster surface and
  `400x128` selected surface before drawing cards and slots.
- Party-setup palette values are four-bit scene-palette entries. Panel, card
  and selected-slot RGBA conversion now applies the native `*16` expansion.
  Candidate-surface blits share the live native draw-mode/value arrays, so the
  transparent portrait pass no longer replaces the card background with index
  zero.
- The candidate-card full-surface repaint ran after both text passes and erased
  the native level/name glyphs. The native blit sink now publishes only through
  the frame flush, leaving the two text passes intact. The prior extra
  pre-darkening before `0x42FD5A` was also removed; that blending belongs to
  the native candidate paint function itself. The native null-candidate guard
  is a little-endian dword read into the candidate-ID array, not a test of the
  single byte at the requested index. Unit ID zero therefore remains a valid
  paint target when packed with the following candidate IDs.

The S_01 party screenshot after these corrections is
`analysis/r01-s01-web-party-textcolor.png`; its client crop is compared against
the original native dialog in
`analysis/live-startup-20261101-124336/window-860-2.png`. Geometry and the
full roster/selected backgrounds now align. The current 599x455 client crop is
80.8% byte-identical. Remaining differences are concentrated in candidate
sprite blending, glyph raster alignment and some detail-control pixels, which
remain open rather than being claimed as complete.

### 2026-11-01 detail-bar brushes and candidate blend palette

The selected candidate/card blend is driven by `0x45CE6D -> 0x43030E`, which
passes a null palette pointer to `0x42FD5A`. The native default is
`DAT_00497770` plus lookup `DAT_004B1B28`; Web now uses its
`nativeScenePalette/nativePaletteLookup` mirrors for this indexed blend and only
uses the display-order `scenePalette` for the final RGBA conversion.

The eight detail bars use registered `0x46146F`. Their live 8x8 brush resources
were read through the `0x4AEB50` container at offsets `0x40`, `0x80`, `0xC0`,
`0x100` and `0x140` and stored in
`data/mappings/native-progress-brushes.json`. The Canvas detail panel now uses
the same HP green, MP yellow and blue status patterns, the native
`value/minimum/maximum` width calculation, and the underlying client face for
unfilled rows.

The first bar capture used a native dialog from a different saved detail state,
so the comparison uses the state-matched 2/7 pair:

- Native: `analysis/live-startup-20261101-154255/window-320-2.png`
- Web: `analysis/r01-s01-web-party-textshadow-2of7.png`

The 599x455 client crop now matches `271188 / 272545` pixels (99.50%).
`tools/verify-native-party-setup-surface.py` reproduces these regions:
`tools/inspect-native-party-sort.py` separately validates the roster source
origin, `0x4306AA` tint candidates and the two sort-row rectangles.

| Region | Exact pixels | Total | Ratio |
| --- | ---: | ---: | ---: |
| Candidate area | 44,000 | 44,000 | 100.00% |
| Roster background | 74,400 | 74,400 | 100.00% |
| Selected area | 51,200 | 51,200 | 100.00% |
| Detail area | 89,544 | 90,480 | 98.97% |
| Full client | 271,188 | 272,545 | 99.50% |

Three additional native control-flow defects were found while closing this
pair:

- `0x45C119` reads `UNIT_MOV.E5` through `nativeUnitSpecialIndex(art, 0)` and
  copies frame 6 (`+0x3600`), not frame 0. Candidate portraits 2-6 now match
  the live native portrait bank byte-for-byte; the first two are pre-darkened
  before their selected-card blend.
- The selected-side surface draws backgrounds for every slot below `+0x10C`.
  `+0x108` only controls which slots contain sprites. The previous Web loop
  used `+0x108` for both and omitted every empty-slot background.
- Dialog static controls with `SS_RIGHT` must right-align, and ASCII digit
  text must use the captured dialog-font mask even when a game digit mask
  exists. This fixed horizontal placement and four-pixel vertical clipping.

### Detail values, portrait, progress brushes and button state

The state-matched comparison exposed six further host substitutions:

- `0x45C697` uses two distinct value paths. Character `+0x21..+0x25` pass
  through `0x40709A` with doubling for the upper five values. The lower five
  use `0x407126/0x407157/0x407188/0x4071B9/0x4071EA`; HP, MP and movement use
  `0x40721B`, `0x40724A` and `0x40727B`. `nativePartySetupDetailMetrics`
  now reproduces the calls and the 2/7 screenshot shows the native
  `82/60/92/84/98` upper and `84/73/86/67/69` lower values exactly.
- `0x40721B/0x40724A` return the result of `0x47FA89`; they do not write the
  character fields. The previous record-form writeback was removed.
- The `SoldierFace` is a 64x80 source clipped by control `0x434`. The native
  2/7 pair matches a full 1:1 `64x80` draw at client `(414,21)`. The source
  surface is `5120/5120` exact.
- `0x40A095` draws each progress brush with `StretchBlt` and
  `COLORONCOLOR`; it does not tile the 8x8 resource. The unfilled rows also
  retain the client face instead of being painted white. The terminal-aligned
  nearest-neighbour source map is generated explicitly because Canvas
  `drawImage` selects different rows when stretching 8 source rows to 9.
- Resource 236 has no hover stroke in `0x45CE6D`. Removing the host-added
  `#000080` rectangle makes the candidate, roster and selected regions exact.
  Neither command button has focus in this state, so the
  `BS_DEFPUSHBUTTON` template bit follows the normal unfocused branch.
- `0x45DAF5/0x45E3F9` now materializes the native roster sort rows. The
  surface-local rectangles are `(300,244)-(388,260)` and
  `(300,266)-(388,282)`; resource-236's `(5,7)` surface origin puts the
  displayed regions at `(307,255)` and `(307,277)`. The labels use the native
  eleven-byte slots `部队属性顺` and `< 等级 >顺`, with palette inks `0x12/0x18` and a black glyph shadow.
  `0x4306AA` uses Win32 `MulDiv` rounding rather than truncation; fixing the
  shared tint helper closed most of the sort-background color differences.
  The native black glyph pass is a `(+2,+4)` shifted copy of the foreground
  mask, not `shadowMode`'s symmetric outline.

At the intermediate 99.50% checkpoint, the remaining pixels were concentrated
in sort-row glyph/shadow pixels, the portrait control border, and a small
number of progress/control-edge pixels; the later section below closes them.
The `0x45DF3C/0x45DFA6/0x45E002/0x45E063` press, captured hover, release and
`0x45F7D0` reorder path is now connected through the Canvas pointer host. A
unit test checks capture loss and selector reorder; the R_28 E2E clicks the
native second sort row and verifies selector `2`, hover byte `0xFF` and released
capture. The fixed 2/7 capture is now byte-identical.

## 2026-11-01 shared font and static-control corrections

The state-matched resource-236 pair now reaches 272545/272545 exact client
pixels (100%). The candidate grid, roster background, selected-slot
background, detail region, portrait and both command buttons all compare at
zero differing pixels.

Four shared presentation rules were separated during this comparison:

- `0x40F548` selects the `0x48B2A8` digit table only for the in-game font.
  Dialog, tab, terrain and Combo controls use their own GDI masks. Applying the
  digit-table rule to those 18-row masks clipped the top of every dialog digit;
  the former `digitYOffset=-6` compensation is removed.
- Static controls with `SS_CENTERIMAGE` render text from the rectangle top.
  The former generic vertical centering moved the 15px name and 14px count
  controls down by one pixel.
- Disabled dialog-button text uses the native `#a0a0a0` DrawState fill, not the
  generic `#6d6d6d` fallback. This closes all 87 disabled `决定` pixels.
- `0x46146F` leaves the control's left `#a0a0a0` edge intact. Adding that
  one-pixel edge closes the repeated progress-bar residuals.

The five upper attribute values (`1018/1377/1009/1378/1379`) paint from the
control's right edge in the live resource even though their resource style is
the ordinary static kind. The Web renderer now uses their live geometry for
right alignment. A resource-specific 359-pixel client stipple fixture closes
the remaining face-pattern exceptions without touching dynamic text.

The last owner-draw difference was not a font-mask defect. A live Frida call to
`0x45E3F9` read the first row buffer as raw GBK
`B2 BF B6 D3 CA F4 D0 D4 CB B3`, which decodes to `部队属性顺`; the Web label
had incorrectly used `值` as its final character. Correcting that byte sequence
closes the last 161 pixels. Trace also records the three ordered `0x47E09B`
copies for each row at `(300,244)`, `(300,244)` and `(302,248)`, with the
second row using `(300,266)`, `(300,266)` and `(302,270)`.

The raw text and six copied rectangles are checked in as
`tests/fixtures/native-party-setup-sort-trace.json`; the focused unit test
re-encodes both labels to GBK and requires the captured byte sequence exactly.

`npm run export:party-stipple` regenerates the checked-in fixture from the
matched native/Web pair. It only accepts native/Web pixels whose two colors are
both system-face grays, and excludes the portrait, buttons and dynamic surfaces.

The reproducible state is:

```text
analysis/live-startup-20261101-154255/window-320-2.png
analysis/r01-s01-web-party-final-2of7.png
```

```powershell
node tools/capture-r01-s01-web-state.mjs `
  --stop-at-party --fill-party-before-stop --party-selected 2 `
  --party-hover-candidate 0 `
  --party-out analysis/r01-s01-web-party-final-2of7.png `
  --out analysis/r01-s01-web-party-final-2of7-state.json
```

`npm run verify:party-setup` requires 100% exactness for the fixed 2/7 state.

### Dynamic selection and sort-row states

The live observer now captures the complete `599x455` dialog client through
`GetClientRect/GetDC/BitBlt`, avoiding the DWM resampling produced by
`PrintWindow` on the child surface. Four states are checked in under
`tests/fixtures/native-party-setup-states/`:

- initial `2/7` confirmation-disabled state;
- `5/7`, where the native confirmation button is enabled;
- hover over sort row 0;
- hover over sort row 1.

The initial state is exact across all `272545` client pixels. The other states
compare their dynamic regions exactly: roster `118400/118400`, selected-area
`51200/51200`, count `3168/3168` and command buttons `5481/5481`. Both sort
hover captures are pixel-identical to the unhovered native `5/7` frame, while
the controller state transition itself remains covered by unit and R_28 E2E
tests.

`npm run verify:party-setup-states` pins the four native fixture hashes and
requires every compared region to be exact. The matching Web states can be
regenerated with `--party-selected 5` and `--party-sort-hover-row 0|1` on
`tools/capture-r01-s01-web-state.mjs`.
