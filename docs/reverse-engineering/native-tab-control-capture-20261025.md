# Native resource-166 Tab capture (2026-10-25)

## Probe

`tools/capture-native-tab-states.py` loads dialog resource 166 from
`Ekd5.exe`, finds control 1029, inserts the five labels through the same ANSI
message path as `0x478F7B` (`TCM_INSERTITEMA`, `0x1307`), selects each row with
`TCM_SETCURSEL` (`0x130C`) and records both the whole dialog and the tab
control.

The five source strings in the capture are read from the native dialog
template. The probe reverses the template layer's UTF-8-as-GBK text damage
before encoding them back to the native ANSI bytes; readback through
`TCM_GETITEMA` is checked before capture.

Artifacts:

- `native-live-ui-states-20261025/tab-166-selected-{0..4}.png`
- `native-live-ui-states-20261025/tab-166-control-selected-{0..4}.png`
- `native-live-ui-states-20261025/tab-166-selected-0-hover-1-focused.png`
- `native-live-ui-states-20261025/tab-166-states.json`

## Confirmed behavior

- Items 0-2 occupy the lower row when one of them is selected; items 3-4
  occupy the upper row.
- Items 0-2 occupy the upper row when item 3 or 4 is selected; items 3-4 move
  to the lower row.
- The measured item rectangles equal the checked-in
  `nativeTabSelectionRects` for all five selections.
- Every item's interior face is `#f0f0f0`; the active item removes the shared
  lower edge and joins the display page.
- Moving to item 1 while item 0 remains selected produces the native dotted
  focus rectangle on item 1.

## Owner-draw boundary

The temporary probe dialog has an empty dialog procedure. Resource 166's tab
has `TCS_OWNERDRAWFIXED`, so the parent must handle `WM_DRAWITEM`; the probe
therefore captures the native common-control chrome and geometry but not the
text layer owned by the game.

The game's owner-draw callback is `0x472000`. Its pseudocode checks
`CtlType == 0x65` (`ODT_TAB`), reads the label with `TCM_GETITEMA`, reads the
row geometry with `TCM_GETITEMRECT`, and selects the icon branch from
`TCITEM.iImage >= 0`. The port uses that function for the unit-info tab labels.
The earlier ComboBox naming and its `itemIndex >= 0` icon test were incorrect.

This closes the geometry and item-face part of the resource-166 tab audit.
`native-unit-info-tab-live-selected-{0..4}.png` additionally captures the text
through the live dialog parent procedure. `tools/export-native-live-tab-glyphs.py`
extracts the final 12x12 composited cells, and the selected-strategy S01 E2E
now matches the native total and every item's black-pixel count exactly.
The later executable and forced-state audit below closes the disabled question:
the shipped controller has no message path that can emit an individual disabled
item.

The live mask export exposed a separate decoder hazard: the asset decoder only
accepted uppercase hexadecimal. Lowercase `a-f` silently set extra glyph bits.
The decoder now accepts both cases, and the live export writes uppercase hex as
well as retaining a lowercase-compatible decoder regression test.

## Keyboard traversal

The background action-menu probe also creates resource `166`, inserts five
items with `TCM_INSERTITEMA`, and sends key messages on the game GUI thread.
The native control is `TCS_FOCUSNEVER | TCS_OWNERDRAWFIXED | TCS_MULTILINE`.
The observed `TCM_GETCURSEL` results are:

| Input from item 2 | Result |
| --- | ---: |
| Left | 1 |
| Right | 3 |
| Up | 2 |
| Down | 2 |
| Home | 0 |
| End | 4 |
| Left from item 0 | 0 |
| Right from item 4 | 4 |

Thus left/right move by one without wrapping, Home/End select the endpoints,
and up/down do nothing. Web now mirrors those keys only while the unit-info
dialog is active. `tests/e2e/s00-load.spec.ts` checks both endpoints,
no-wrap boundaries, and the ignored vertical keys. The probe's forced
The shipped `Ekd5.exe` contains no `TCM_SETITEMA (0x1306)` or
`TCM_SETITEMW (0x133D)` message constant in any section. The three actual tab
insert sites use `0x1307`, and the five selection writes use `0x130C`.
`tools/audit-native-tab-state-messages.py` records these counts and the
executable hash in `native-tab-state-message-audit.json`. The probe's forced
`TCIS_DISABLED` attempt also returned state `8` before and after because the
control does not expose that state. Individual disabled tabs are therefore an
unreachable state, not missing Web behavior.

## Resource 325 item tabs

`tools/capture-native-item-tabs.py` applies the same ANSI insert/select path to
resource 325 control 1029 with the native `武器一览` and `道具一览` labels.
The two measured items are:

| Index | Rect |
| ---: | --- |
| 0 | `(2,2,60,18)` |
| 1 | `(62,2,60,18)` |

Both faces are `#f0f0f0`; the selected item joins the page at local row 20.
Artifacts are `tab-325-selected-{0,1}.png`,
`tab-325-control-selected-{0,1}.png` and `tab-325-states.json`.

`tools/capture-native-tab-owner-draw.py` then loads resource 325 off-screen,
allocates the 32-bit `TCITEMA`, strings and readback buffer in the game process,
and inserts the two labels with `TCM_INSERTITEMA`. The real parent procedure
handles `WM_DRAWITEM` through `0x471FDE -> 0x472000`. The remote-memory step is
required because Frida-allocated `TCITEMA` calls reported successful insert but
returned empty text under WOW64.

The resulting captures are
`tab-325-owner-draw-selected-{0,1}.png` with manifest
`tab-325-owner-draw-states.json`. Each inactive label has bounds
`(item x + 7 .. item x + 52, y 3 .. 14)` and the active label is two pixels
higher. The native dark-pixel counts are `161/162` for selected item 0 and
`161/161` for selected item 1.

The previous Canvas estimate used width `max(64,text+12)`, height 22 and page
origin 22. It now uses the captured `60x18` rectangles, page origin 20, the
same `0x472000` label layout as resource 166, and the measured active/inactive
text shifts. The S00 item-overview E2E pins both selection states.
