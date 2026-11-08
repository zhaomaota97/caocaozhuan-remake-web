# Dynamic UI state audit

The resource/control inventory in `native-ui-parity.json` proves that every
native dialog resource and child control has a browser binding. It does not
prove every runtime state. This audit separates the two.

## Shared paths now verified

| Path | Native evidence | State coverage |
| --- | --- | --- |
| Command button face | `0x4719B4/0x4710C8/0x40A83B/0x40AA39`; resource-340 live captures | normal, focused, hovered, pressed, disabled |
| `0x40AA39` arbitrary color values | `tools/probe-native-owner-draw-40aa39.py`; 1,176 direct native executions | all 256 byte values in each channel, all 256 palette indices, depth/valid/threshold/count boundaries and fixed-seed interactions match Web return values, portable remap fields and in-place palette mutations. Process-local source pointers are excluded. This branch found and fixed the missing 8-bit truncation after the palette-byte `<<4` step |
| PMAP map-mask rendering | `tools/probe-native-map-mask-427ff2.py`; 265 direct native executions | all low-two-bit mask classes, ignored bits, 50x80 word walk, dense/sparse masks, row strides 1..800, tile-index boundaries and 16-bit X wrap match Web call order, resource offsets and every 8x8 blit |
| Native dialog glyph height | live KANKYOU dialog `WM_GETFONT` / `GetTextMetricsA`; `data/mappings/native-dialog-gdi-glyphs.json` | The GDI export previously copied only `dibHeight-verticalOffset` rows, clipping the last two visual rows of the 12px font. The dialog export now preserves the full `tmHeight` at the measured `verticalOffset=6`, producing 18-row single-byte masks and 36-byte double-byte masks. A focused native/Web crop proves all KANKYOU text ink is byte-identical; the unit glyph fixture pins the restored `5c60/e020` tail rows |
| Default push-button outer frame | live KANKYOU `settings.png`; control 1 style `0x50010001` | `BS_DEFPUSHBUTTON` adds a one-pixel `#646464` outer frame on all four sides and shifts the inner `#a0a0a0/#696969` bevel one column/row inward. Canvas previously painted only the top edge and also synthesized a half-pixel dashed focus rectangle for every default button. Focus is now drawn only when the caller records actual keyboard focus. S00 samples the outer edges, left inset, inner shadow and final dark row |
| Modal caption close button | resource-166 isolated Windows desktop; real pointer down; `PrintWindow` active/pressed comparison | The 31-pixel caption face remains `#f3f3f3`; pressed changes stay inside the caption rectangle (`(16,8)-(276,21)` including title text), and the close-glyph minimum drops from gray `29` to `157` without a red fill. Canvas now paints the active caption at 40% opacity on pointer-down, restores it when the pointer leaves, and commits the close only on release over the button. The Unit Info E2E samples face and glyph minima in all three states. Reproduce the native oracle with `npm run verify:modal-pressed` |
| Dialog client face | live resource 340, KANKYOU and resource-279 captures; `0x4710C8 -> 0x40AD27`; 48x48 brush at `DAT_004AEB50+0x1ABC0` | The native brush origin is the child client origin converted into the top-level dialog client space, then reduced modulo 48. Canvas records the active dialog client origin and subtracts it from child controls instead of using their browser/screen position or restarting each child at `(0,0)`. S01 samples an otherwise empty resource-166 client pixel against that client-local phase, and resource 279 pins continuous phase across five controls and four inter-control gaps |
| Checkbox | live KANKYOU normal/focus/hover/pressed/disabled captures; KANKYOU control `1036`; `analysis/live-startup-20261028-225246`; `settings-checkbox-control-mask.json` | Checked and unchecked; hover and focus are pixel-identical to normal; pressed uses `#f0` interior; disabled uses `#a0` glyph/text. The live control capture followed `BM_CLICK` with `BM_GETCHECK=0`. Canvas erases the control's 13x13 cell, then paints the exact 12x12 bevel: `#a0` outer top/left, `#696969` full inner top/left, `#e3e3e3` right at `x+11` and bottom, plus the captured check mask. Input is constrained to the native 12x12 face. The shipped KANKYOU template has no `WS_DISABLED` control and its `0x41BADD` dialog procedure has no `EnableWindow` call, so disabled is unreachable |
| Radio button | live KANKYOU normal/focus/pressed/disabled captures; controls `1033/1043/1035/1040/1044/1034` | Selected/unselected; hover and focus are pixel-identical to normal; pressed uses `#f0` interior; disabled uses `#a0` glyph/text. Canvas paints the 12x12 face plus the captured asymmetric 13th-column stipple, clears the full ellipse interior, and overlays the exact GDI border/dot masks with the 12px dialog glyph cells. Remaining KANKYOU radio/group-face differences are six one-bit `#f0/#ffffff` samples, with no border or ink mismatch |
| `BS_GROUPBOX` label and frame | live KANKYOU normal capture; template controls `1016` and the message-speed group | Native paints the full one-pixel `#a0a0a0` frame at `y+6`, with the caption interrupting the top edge and the right edge ending at `x+width-2`. The left top segment is seven pixels, the caption text starts at `x+9`, and the client row immediately after the bottom edge is erased to white. Canvas reproduces those boundaries; a 28-pixel captured native stipple fixture corrects the remaining system-face samples. `tools/verify-native-settings-client-diff.py` now requires the full `245x329` client and active non-client frame to be exactly equal |
| Dialogue-pattern combo popup | live `ComboLBox` rect `92x62`, 12-pixel rows and `#0078d4` hover row | Canvas uses the native popup width/height, no persistent selected-row fill, and hover-only highlight; E2E checks open/hover/selection |
| Main-menu resource 193 client | live `analysis/live-startup-20261029-201028/window-05-2.png`; active/inactive window captures; controls `1027/1028/1058/1059` | The first command is the runtime default even though its template low style nibble is zero; it uses a `#646464` four-sided frame without a keyboard-focus rectangle. Resource 193's client has white top/left edges but leaves the right/bottom system-face pattern intact. Four 176x30 buttons and the complete active 203x143 client match at zero pixels. The inactive GDI face uses a distinct disabled/composited surface, so the host reuses the captured 219x182 inactive window resource; active and inactive full windows both have zero RGB differences. `npm run verify:main-menu-client` pins all surfaces |
| APPMENU roots and popup items | `tools/capture-native-menu-states.py` loads the real `APPMENU` resource and captures normal/focused roots plus hover/pressed items | Open root is `#f3f3f3`; popup hover/press is `#f0f0f0` with no blue accent bar; E2E checks computed styles. The resource contains only states `0/1/3`, and the executable imports only `CheckMenuItem` for state mutation, so checked entries are unreachable |
| Action-menu Resource 279 buttons | `tools/capture-native-action-menu-template.py`; GUI-thread `CreateDialogParamA`; `0x45BD05 -> 0x471981 -> 0x4719B4 -> 0x4710C8 -> 0x40AD27`; live 83x116 client captures in `analysis/live-startup-20261103-091101` | Normal and hover are pixel-identical. The runtime client is a continuous 48x48 system-face brush, not the solid fallback obtained by direct memory-DC painting. Canvas anchors the brush at the dialog client origin, uses the captured one-pixel white top/left and `#a0a0a0/#696969` bottom/right edge, and draws focus only for the focused control. Pressing any control moves the complete content rectangle by `(1,1)`, including disabled labels and icons. `0x472403` implements disabled icons with `DrawStateA(...,0x23)` while preserving source transparency, so transparent icon pixels reveal the live face brush. The controlled 83x116 client is exact for normal, all five hover states, all five pressed states and the earlier disabled-Item capture (`0/115,536` RGB pixels). E2E checks brush continuity, geometry, all pointer states and the transparent disabled-icon path |
| Save-progress ListView | live normal/hover/pressed/selected/disabled captures; live dialog `362x229`, client `356x200` | Runtime rows advance 14 pixels and use the 12px dialog glyph source; `No./Lv./description` start offsets match the live capture. Hover and selection use the native `#a03020` row face with white text; hover temporarily supersedes the retained selection; press/disabled adds no separate face. The Canvas clips to the live client rectangle, and S00 pins control offsets, 14px row height, hover pixels and leave restoration |
| Terrain-overview ListViews | live control-1026 normal/hover/pressed/selected/disabled captures; `0x464599 -> 0x4646AF`; live `DRAWITEMSTRUCT` and `LVM_GETSTRINGWIDTH` | Hover, press and selection are pixel-identical to normal. Row 0 is client `(0,16)-(549,65)` and rows advance 49 pixels; the ListView client starts at control `+2/+2`, and separators land at `119,153,...,561`. Each row runs the shared even/odd 48x48 painter before `0x46C7A0`; Canvas no longer substitutes solid white or a 48-pixel row advance |
| Terrain-overview adaptation cells | live vtable `0x487488`; slots `+0x54/+0x58 -> 0x46CC12/0x46CC75`; CP936 strings `0x48E760..0x48E774`; live HDC `HPALETTE` entries | The native pair first gates on movement cost `+0x1E`, then reads adaptation `+0x00`. The formatter emits `-- / × / △ / ○ / ◎ / ★` with `PALETTEINDEX` masks `0x100001E/0x1000075/0x100003D/0x100005B/0x1000026/0x1000024`, resolving on the dialog HDC to `#202020/#704080/#0000A0/#009000/#F06000/#F09020`. Web reuses registered `0x46CC75`, resolves the native palette and the information/window E2E pins both colours and rejection of scene-palette RGB |
| Terrain ListView header compositor | live `DrawTextExA` on the real header HDC; `LOGFONTA=-12/weight400`; 14 final header-cell masks | All labels, widths, cell coordinates and packed final-compositor masks are captured in `native-terrain-header-glyphs.json`. S00 pins per-cell ink counts `96,95,77,75,97,96,98,84,101,86,77,94,115,123` after browser drawing |
| Unit-info Tab geometry and item face | `tools/capture-native-tab-states.py`; resource 166 control 1029; live right-click capture | All five selection states reproduce the measured row reflow; every item interior is `#f0f0f0`; focus moves to the hovered inactive item. The live process now executes the real `WM_DRAWITEM` parent path and captures all five text states. The shipped executable has no tab item-state write message, and the forced `TCIS_DISABLED` readback remains state `8`, so individual disabled items are unreachable |
| Unit-info Tab owner draw | `0x472000`; `CtlType 0x65`; `TCM_GETITEMA`; `TCM_GETITEMRECT`; live Tab HDC TEXTMETRIC.height=12; five live composited states | Canvas calls `nativePaintOwnerDrawTabItem`; the icon branch is driven by `TCITEM.iImage`; the 12px/6px layout uses live 12x12 glyph cells from the native render. The selected-strategy crop now matches all 691 black pixels and per-item counts `[88,105,120,184,194]` exactly |
| Item-overview Tab geometry/text | `tools/capture-native-item-tabs.py`; `tools/capture-native-tab-owner-draw.py`; `0x471FDE -> 0x472000` | Items are `60x18` at local `(2,2)/(62,2)`; page starts at row 20. Both active/inactive labels use live 12x12 masks and the measured two-pixel row shift. S00 pins dark counts `[161,162]` and `[161,161]` with exact bounds |
| Strategy popup rows | `0x463BAD`; `0x464599 -> 0x4646AF`; `0x40AA39/0x40AD27`; live resource-325 surface oracle; `analysis/live-startup-20261028-220358` | Selected available rows use the captured blue 48x48 brush with white text; normal rows alternate the captured even/odd brushes; unavailable selected rows use the captured fourth `DAT_004b648c` brush (`#F5F5F5/#E2E2E2/#D0D0D0`). The live resource-282 ListView opens with both selected and focused item `-1` and item state `0`, so the first row is normal until navigation. The `0x10000AA` pre-brush request is `#901060`; the list brush and SysHeader32 face use their distinct native origins and surfaces |
| Shop/equipment rows | `0x46A1A3`; `LVM_HITTEST`; `topIndex * itemHeight`; `0x40A83B/0x40AA39/0x40AD27`; live resource-325 surface oracle; `0x46AF6E -> 0x4698DD` | Normal rows use even/odd brushes; pointer hover uses the captured selected brush with white text; leaving restores the normal brush even after selection. `0x46A1A3` reads neither `DRAWITEMSTRUCT.itemAction` nor `itemState`, so pressed/focused have no item-state branch. The tile phase is ListView-local `(rcItem.x, rcItem.y + topIndex*16)`; Web now uses `(0, itemIndex*16)` instead of Dialog absolute coordinates, and S00 checks both first and final scroll rows. Disabled rows keep the same background branch; `owner-draw.test.ts` executes the disabled branch and pins text `0x1000018`/white shadow, while the native palette maps the text to `#909090`. The page switch tracks the native fifty-control enablement table. Live resource-327/328 `EnableWindow` captures provide exact enabled/disabled ComboBox composites; disabled ComboBox text shares the same native color and cannot open |
| Roster rows | `0x479C45 -> 0x463BAD`; vtable `0x487700`; `0x47A64F`; shared global tile objects; live 15-row campaign capture | Click selection uses the selected brush with white text; normal rows alternate even/odd brushes; special cells retain dark red/blue. The live campaign roster proves normal/hover/pressed/selected/scrolled/disabled are identical, row advance is 14px and fitted separators are `91,161,...,554` |
| Item-overview rows | `0x475620`; vtable `0x487580`; `0x46C7A0 -> 0x464599`; `0x46776A`; live resource-325 captures | Captured 48x48 texture for normal even/odd and selected blue shades. Type four now uses the `0x40C812/0x48BC50` effect label instead of a placeholder; type-zero rows draw the native `+0x13` ItemIcon at `x+1` and move text to `x+17`. Both tabs use the native `0x4640CD` fitted widths before drawing. `verify-native-list-surface-strips.py` proves the complete ListView crop for hover/pressed/selected/scrolled/disabled is byte-identical and differs from normal; special item colors remain; tab switch clears selection | Verified for live resource-325 list state equivalence |
| Battle item menu rows | `0x46EBA9 -> 0x46D098`; resource 242 ListView 1313; style `0x50010445`; row painter `0x46776A`; columns `[0,4,11]`; `tools/capture-native-item-menu-controller.py --all-stock` | The live controller gives a minimum `237x101` client, 16-pixel header and 17-pixel row advance. Seventeen consumables grow the client to `237x305`; the `261x278` parent clips the lower rows and the list covers the cancel control. Type four resolves `0x40C812` and `0x48BC50`; header/row alignments are left/center/right. `0x472C70` selects the record `+0x13` ItemIcon. Rows now use the shared `0x464599/0x4646AF` painter, including parity surfaces, text colors, white top rules and per-parity column separators; stock uses the native right inset `left-5+width`. Three-row normal and focused-selected name/effect/stock foreground masks match at zero differing positions. The controller capture palette is not used as a full background oracle | Verified for geometry, shared row painter control flow, all normal/focused foreground masks, icon identity, text parity and stock geometry; background surfaces remain covered by the live resource-325 captures |
| Campaign floating commands | resource `297` child windows `341..344`; live slot-9 `640x440` capture; `0x42739B/4281B3/41E405` initialization; click dispatch `0x41973C` | Four native 50x50 children (`出兵/装备/买进/卖出`) sit at the campaign canvas bottom-right. Campaign save load anchors them at `(VIEW_W,VIEW_H)`; battle save load hides them. Canvas routes the four native indices to resources 329/327/328 and party selection. Sortie confirmation writes config `+0x2 = 0`, sets `DAT_004AE4C0 = 1`, and hides the host. E2E executes all four windows and the full confirmation path |

The push-button path is shared by the 42 `BS_PUSHBUTTON`/
`BS_DEFPUSHBUTTON` controls in the captured templates. Resource 340 supplies
the state oracle because the common proc owns their face, bevel, text color
and one-pixel pressed offset.

The battle selection layers are covered separately by the live indexed-surface
run `analysis/live-startup-20261030-105846`. Its `960x752` slot-0 field matches
Web at zero differing pixels, including the `0x12C0`/`0x4AF4A8` movement and
attack layers, `0x1EC0` cursor, map, actors, terrain fires and actor render
order. The comparison also confirmed that a selected actor's cell cursor must
remain below the actor; the former Web post-actor marker was removed. The
post-menu Attack target field from run `111339` is separately exact at
`0/721,920` pixels with control `+0x64/+0x68 = 0/0`, proving the native
zero-context `0x28` red hatch and rejecting the former blue `0x3C` movement
hatch. Saved slot 15 from run `112659` adds a third exact `960x752` field with
control `+0x64/+0x68 = 0/1`, proving the manual allied branch independently.

## Dynamic boundary closure

The resource-282 battle strategy client now has a full `242x152` native/Web
differential. The top unit name/MP label were moved to the dialog glyph path,
the centered effect column was aligned to the captured origin, and the popup
and MP control frames were corrected to the native white/`#a0` edge contract.
The remaining `SysHeader32`, ListView body and `0x46146F` MP-face geometry was
then corrected, producing `0/36,784` differing pixels against the checked-in
native client oracle. `npm run verify:strategy-menu-client` enforces the exact
capture and its SHA-256. Other controller-selected row counts and states remain
separate dynamic-state coverage rather than being inferred from this one-row
minimum popup capture.

A later audit caught a 108-pixel regression caused by dialog digit masks using
their generic baseline inside resource 282: the progress-bar clip removed the
upper digit strokes and the row cost glyph fell outside the visible run. The
strategy-specific digit offset restores the MP text and cost column, returning
the controlled client to `0/36,784`.

The same baseline error affected resource 242's stock column. Name and effect
cells were already exact, while all three stock digits were six pixels low
(`53` ink pixels). Applying the dialog digit offset to the stock cell restores
normal and selected item-menu rows to zero differing ink pixels.

### Strategy multi-row hit and scroll closure

The resource-282 ListView uses a fixed 18px SysHeader32 area followed by 17px
item rows. The former HTML layer used 16px buttons and began row zero at the
ListView client top, so the transparent hit targets were 18px above the Canvas
rows and accumulated another pixel of drift per row. This was invisible in the
one-row minimum-popup test.

Rows now live in a separate scroll viewport below the fixed native header,
inside the full ListView control rectangle. Row height, offsets and scroll
conversion all use 17px. `0x465FF9` caps a 30-requested-row list at 23 rows with
scrolling, and `npm run verify:strategy-menu-multrow` checks that cap, the 17px
DOM stride, the 18px header inset, and `scrollTop=90 -> top row 5`. Its report
is `analysis/strategy-menu-multrow-validation.json`.

The real arena opens the strategy menu with 68 rows in a native `239x105`
ListView. After excluding the 2px bottom border, the row viewport is `237x85`
at `+1/+18`, showing exactly five full 17px rows. A real click on the second
HTML row dispatches effect id `1`; the menu then closes through the same
strategy activation path. Pressing End selects row 67, scrolls to top row 63 at
`1071 = 63 * 17`, and leaves the selected row bottom exactly at the viewport
bottom.

The battle item menu uses the same native 17px row advance. Its HTML scroll
handler now snaps to whole-row positions before updating the Canvas `topIndex`,
preventing the same half-row drift; the many-item native controller capture in
`native-live-ui-states-20261025/item-menu-controller-many` supplies the 17-row
geometry oracle.

The real arena exposes those seventeen rows (item IDs 87..103). Before the
keyboard closure, `End` fell through the generic button-focus adapter and
focused the separate cancel control, clearing the Canvas ListView selection.
Rows now have their own controller: ArrowUp/Down, Home/End, Enter/Space and
Escape operate on ListView rows only, while the cancel control remains a
separate native control. `npm run verify:item-menu-keyboard` proves the 17px
row grid, row-zero `undefined -> 0` transition, `End -> 16`, `Home -> 0`,
Escape cancellation and Enter item activation. Its report is
`analysis/native-item-menu-keyboard-validation.json`.

The templates contain 15 `SysListView32`, 5 `SysTabControl32`, 3 combo boxes,
1 edit and 1 up/down control. The shared and resource-specific rows above cover
the controller-visible states used by the shipped flows. The former modal
close-button row is now closed by a real pointer-down capture on an isolated
Windows desktop: synthetic `WM_NCLBUTTONDOWN` still leaves `PrintWindow`
unchanged, so that method must not be used as an oracle. All 18 framed
dialogs share the captured system non-client renderer; resource 166 supplies
the pressed-state pixel contract.

No controller-visible state row remains unaccounted for in this audit. The
two former disabled-item fringe pixels in resource 279 are now reproduced by
the native DrawState background and the complete client capture is byte-exact.
This statement is limited to the
enumerated controls and captured controller values; a different resource with
similar Windows controls still requires its own evidence if its controller can
choose another state.

## Modal regression batch

The focused browser batch in `tests/e2e/s00-load.spec.ts` ran APPMENU
keyboard/hover states, action-menu resize geometry and system-face pixels,
resource 285 detail/range, Unit Info, item-menu icon gating, save-dialog resize
alignment, resource 346 confirmation, and resource 320 numeric input together.
Result: `9 passed` in `1.7m`. These checks assert resource identity,
client/control geometry, state transitions and captured pixels. The result is
not extended to uncaptured controller states.

The separate `native environment settings write common flags and speeds` E2E
also passes (`1.0m`), covering the KANKYOU write order back into the native
common record and emitting both the client and complete-window captures used by
`npm run verify:settings-client`. The verifier reports zero client differences
and zero non-client differences
against the 261x368 active native window. The shared button-frame changes also
ran against resource 320, resource 346 and shop resources 327/328/329:
`3 passed (1.6m)`.

## Full S00 interaction audit

An initial full `s00-load.spec.ts` run produced `125 passed, 7 failed`. The
failures were test-fixture state defects, not six independent controller bugs:
the shared actor helper activated hidden slot 0 while its native coordinates
remained `(255,255)`, producing click points outside the canvas. The helper now
places an invalid hidden actor into a free occupied-consistent cell and syncs
actor `+6/+7`, direction and occupancy. Action/strategy menu placement checks
now compare the live anchor with the native positioning formula instead of a
hard-coded historical origin. The six menu/controller tests pass together
(`6 passed`, `3.4m`), and the toolbar shell test passes separately after the
same fixture correction.

## 2026-11-04 shared-UI revalidation

Focused native/Web rechecks were rerun after the campaign viewport correction:

| Surface | Native/Web result |
| --- | --- |
| Action menu | 12 state captures, `0/115,536` differing pixels; normal/hover invariant retained |
| Settings `KANKYOU` client | `245x329`, `0/80,605` client pixels and `0` non-client pixels |
| Story dialogue panel | `432x96`, `0/41,472` pixels |
| Main menu resource 193 | `203x143`, zero active/inactive client and non-client differences |
| Strategy menu | `242x152`, `0/36,784` pixels |
| Battle text panel | `432x96`, `0/41,472` pixels |
| Modal caption pressed | face `#f3f3f3`; changed region `(16,8)-(276,21)`; close-glyph minimum `29 -> 157` |
| Item menu list | three native rows (`18..34/51`, `35..51`, `52..68`), all name/effect/stock cells zero differences; selected-row foreground `0` |
| Save list keyboard | ten native 14px rows; Down/End/Home select `0/9/0`; Escape closes; confirmation opens resource 340 with slot 0 intact |
| Item list keyboard | 17 native 17px rows; Down/End/Home select `0/16/0`; Escape closes; Enter activates `item` mode |
| Unit-information dialog | all five `279x311` client pages zero-different with native child oracles; every captured control text row matches |
| Party setup | initial, enabled and both sort-hover states are full-region identical; roster/selected/count/buttons all `ratio=1.0` against native captures |
| Target-resource detail panel | `0/27,648` pixels; mask `0/1,320`, bar pattern `0/768`, bank pattern `0/256`; all 104 darkening colors deterministic |
| Target-resource animation | all nine captured value/item frames match; panel-controlled residuals are `0`, with only the known 98-pixel external scene transient in frame 1 |
| Battlefield/range surface | initial selection, attack mode, ally-15 and AI-style slots 3/4 all `0` over `960x752`; range colors and cursor counts match exactly |
| Battlefield action region | 15 focused tests pass; complete unit-334 action field is `0/737,280`, and actions 3-12 source draws/dimensions match |
| S01 full canvas | complete `968x832` client is `0/805,376`, including HUD, battlefield, right strip and bottom band |
| Battle chapter logo | native chapter LOGO is `0` differing pixels |
| Unit-33 actions 5/6 | both complete `960x768` fields are zero-different in native refresh-then-blit order |

These are direct native component or complete-client comparisons. They do not
replace the remaining dynamic story/AI state-combination boundary, but they
close regression questions about the shared visible menu and modal paths.

## 2026-11-08 focused regression rerun

The dynamic state evidence checker, modal pressed-state oracle and UI inventory
audit all pass. The generated inventory remains `32` dialogs, `382` controls,
`1` menu root and `24` cursor modes with `0` open inventory gaps. The modal
caption still matches face `#f3f3f3`, changed rectangle `(16,8)-(276,21)` and
close-glyph minimum `29 -> 157`.

The corresponding owner-draw regression batch passes `41/41` across UI
inventory, shared owner-draw branches and battle unit HUD geometry. This
validates the dynamic drawing contracts independently of the inventory counts;
it does not claim arbitrary runtime state combinations outside the captured
native oracle set.
