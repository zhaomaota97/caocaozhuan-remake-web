# Native action-menu port

The battle action dialog uses the original command identifiers and enable-state
offsets:

| Command | Native control | Enable flag |
|---:|---:|---:|
| Attack | `0x507` | dialog object `+0x34` |
| Strategy | `0x508` | dialog object `+0x38` |
| Item | `0x509` | dialog object `+0x3C` |
| Wait | `0x50B` | dialog object `+0x40` |

`0x45BADB` initializes and positions the dialog, writes `1` to `+0x40`, then
enables controls in `0x507`, `0x508`, `0x509`, `0x50B` order. The Web port now
uses that function for enabled state instead of independently deciding which
buttons to unlock.

`0x45BC23` maps `WM_COMMAND` values to the native result stored at menu `+0x04`:
`0x507 -> 1`, `0x508 -> 2`, `0x509 -> 3`, `0x50B -> 4`. It then invokes the
base window procedure. `0x45BAB4` writes the result before calling
`EndDialog(dialog,0)`, so the EndDialog result argument is not the selected
action value.

The Web action buttons now pass through this command mapping. The attack,
item and wait handlers consume the native result byte from the action-menu
state.

`0x43D538` first enters its battlefield-cell selection loop. A selected unit
therefore exposes movement and attack ranges, but no action menu. The menu
becomes active only after the selected cell is resolved by
`0x43DDE3 -> 0x43D538` and `0x442ABB` has committed the final position.
Choosing the occupied origin cell is the zero-distance branch that reaches the
same post-movement menu state.

The Ghidra signature of `0x43D538` is `int *param_1`. Consequently,
`*(byte *)(param_1 + 1)` addresses actor byte `+0x04`, not unit-ID byte
`+0x01`. The original Web port used the latter and therefore failed to match
the occupancy slot returned by `0x435884`; a click on the selected actor could
enter movement selection but could never reach action state 3. The port now
uses `+0x04` at `0x43D538` and all five corresponding `0x43DADA` calls. The
same pointer-stride audit covered the other recovered `int *param_1` battle
functions (`0x43AAFB`, `0x43AD1C`, `0x43CDDD`, `0x43F4FE`, `0x43F67F` and
`0x43FE2C`). It found one additional AI error: `0x43AD1C` had interpreted
`param_1[1]` as byte `+0x01` in its temporary-flag route test. Because the
parameter is `uint *`, the native byte is `+0x04`. Both routes are now guarded
by an explicit unit test where byte `+0x01` and `+0x04` disagree.

The zero-distance branch executes the same final range reset as a real move.
The Web controller now clears `reach` and re-renders selection-only state before
opening the action menu on the second click of the selected unit.

The Web controller now mirrors that boundary with an explicit
`actionMenuReady` state. Real pointer selection clears it; a completed movement
transaction sets it. `canShowActionMenu` requires that state, so selecting a
unit no longer opens the menu before the native action loop has completed.
A real-pointer E2E now samples the same event stack after a movement has
entered `renderer.animating=true` but before its first frame wait completes.
During that interval the range overlays, `actionMenuReady`,
`canShowActionMenu()` and the HTML menu are all false; only after the move
commits does the menu appear. This verifies the transition itself rather than
checking only the final post-move state.

Selecting the native Attack command enters `0x43DADA -> 0x45533D(mode 1)`.
The target selector refills native battlefield `+0x12C0` and builds `local_1c`
from the attack shape. The live indexed-surface capture proves control
`+0x64 = 0` and `+0x68 = 0`, so `0x45218F` takes its zero-context branch and
paints the selectable cells with the `0x28` alternating hatch. Web previously
incorrectly set `+0x64 = 1`, producing a blue `0x3C` movement hatch. The host
now preserves the zero/zero attack state and the complete target surface is
pixel-exact.

`0x45B930` now computes the native `0x30`-pixel cell position, including the
`0xFF` sentinel fallback. `0x45B9BB` preserves the left/right anchor formula,
window-height subtraction, viewport clamp, parent client-to-screen conversion
and final position call. The browser host supplies measured window and viewport
rectangles only.

`0x45BC05` now owns the final `0x46D098` call for action-menu resource
`0x117`, and `0x45E69A` preserves its completion tail through global
configuration byte `+0x04`. The browser remains event-driven, so the Win32
modal `DialogBoxParamA` call itself remains a host adapter boundary.

Four additional modal entries retain their exact parent fields, resources and
native dialog procedures:

| Address | Parent field | Resource | Procedure |
| --- | ---: | ---: | ---: |
| `0x4680B2` | `+0x54` | `0x145` | `0x46D00B` |
| `0x46A9CD` | `+0x04` | `0x147` | `0x46CE1C` |
| `0x46B799` | `+0x04` | `0x149` | `0x46CEA9` |
| `0x46C030` | `+0x04` | `0x148` | `0x46CF36` |

Action and item menus now expose the same keyboard paths as the strategy menu:
`ArrowUp/ArrowDown`, `Home/End`, `Enter/Space` and `Escape`. Disabled commands
are skipped. Escape cancellation is evaluated after application menus, numeric
modals, shops and strategy details, so closing an outer menu cannot be stolen
by the small-map shortcut. A browser E2E covers focus movement and cancellation
for both action and item menus.

Each wrapper writes the parent dword before invoking `DialogBoxParamA` with
the controller itself as `lParam`.

The Web action-menu refresh now invokes `0x45B930` and `0x45B9BB` directly.
The previous `+8/-24` positioning estimate has been removed. The hidden
DPI-unaware resource measurement gives `83x116` client and `89x122` window
pixels, with controls at `y=2/23/44/69/95` and a height of `21`. The
`110x144/116x150` figures from an earlier report came from a DPI-aware
measurement and are not the canonical game-process geometry.

`0x45B9BB` reads the battlefield viewport width/height at view fields
`+0x14/+0x18`. The browser now supplies `BATTLEFIELD_VIEW_W/H`; using the full
Canvas dimensions changed the left/right anchor branch and bottom clamp.

The browser also now passes the embedded menu record (`frame + 0x24`) to
`0x45B9BB`. Passing the whole frame made the function read unrelated zero
fields at `+8/+0xC`, so the menu always fell into the left/top fallback.

The surrounding menu dialog lifecycle is now registered as well:
`0x46D00B` owns the flash controller lifetime, `0x46D0C8/0x46D3D2` create
resource `0x159`, `0x46D3F9` restores/destroys the transient dialog,
`0x46D207` releases the associated controller and `0x46D96F` restores the
companion window's parent. HWND creation/destruction and message dispatch
remain host services.

Additional entries `0x46D1D5`, `0x46DB13`, `0x46DB60` and `0x46DBFC` now
cover controller lookup, primary-button dispatch, parent-centered placement
with anchor clamping, and activation mode `10`.

Menu close/numeric/item formatting entries are also registered:
`0x46DD05` selects sound `9/10` before `EndDialog(1)`, `0x46DD57` initializes
the numeric editor thresholds, `0x46DDE0` selects item quantity formats
`0x486D88/0x486D68`, and `0x46DCBB` bridges the native fixed formatter to the
text renderer.

The remaining shared menu flow is now registered with its native state layout:
`0x46D4D7` owns the `0x300`-millisecond timer, cursor entries `10/11`, mouse
button state, close-message gating and `TranslateMessage`/`DispatchMessageA`
order. `0x46DC1C` keeps the nested flash controller at outer record `+0x0C`
and the mode/cursor fields at `+0x3C/+0x38`. The numeric controller chain
`0x46DE9C -> 0x46E1AC`, initialization `0x46DFA0` and result commit
`0x46E32E` preserve dialog control IDs `0x59C/0x59D/0x59E`, value wrapping,
digit limits, item-format selection and locked-item activation order.

Win32 timer, cursor, message-queue, control-window and GDI text sinks remain
host adapters. The browser now renders resource `320` (`226x119`, client
`210x80`) with controls `1436/1437/1438/1/2` and routes value changes through
the native `0x46DD57 -> 0x46E1AC -> 0x46E32E` controller chain. Digit keys,
Backspace, Up/Down, Enter, Escape, the native Spin rectangles and the original
OK/Cancel buttons are supported. `BattleCanvas.showNativeNumericDialog`
returns the native result through a Promise. The item/shop quantity handlers
remain asynchronous integration callers rather than synchronous Win32 modal
calls, but the presentation host itself is now present.

`0x46D43A` now renders menu text lines on surface `20`, starting at y `0x1F`
with a `0x14` stride and stopping at y `0x5B` or the first null byte. The host
line sink returns the consumed GBK byte count used to advance the cursor.

Transparent HTML hit targets are now derived from resource `279`'s measured
`nativeRectPixels` plus `nativeClientOriginPixels`. Their CSS coordinates use
the same Canvas scale as rendering, removing the previous duplicated
hand-positioned control rectangles.

The same resource-driven layout now applies to item popup `242` and strategy
popup `282`: list control `1313` and cancel control `2` receive their measured
client rectangles at runtime, including Canvas scaling.

Strategy-list columns now use `0x465453` rather than fixed host widths. Types
zero/one/two measure the native `0x486C28/0x486C38/0x486C44` strings and add
`0x16/0x0C/0x0C` pixels before `0x4640CD` distributes the `1313` client width
right-to-left. Rendering uses the native three-pixel text inset.
`0x4654E1` now preserves the column-type text/flag writes, width fit and
first-row activation order; unknown column types remain an explicit boundary.
`0x4659F9` now gates strategy rows by slot validity and current MP, so the
Canvas cost column and HTML activation use the same affordability result.
`0x4655E5` now owns strategy-row cell order, the 16px MgcIcon small-image
offset, `0x17`-pixel text advance, per-column `0x8024/0x8025/0x8026` styles
and palette-`0x80` unavailable MP color.
The row painter and `0x465FF9` popup layout are now `ported`; only the
ListView/ImageList/GDI sinks remain host-owned.
The unit-information strategy page now consumes the same `0x4655E5` row
painter and `0x4659F9` MP predicate as the battle strategy popup.
`0x465FF9` now preserves popup row sizing and final actor-relative placement:
at least five rows, at most 25 requested rows, a 16-pixel scrollbar width
deduction, right/left anchor selection and vertical viewport clamping.

`0x465A40` is ported as the strategy-command refresh. It evaluates
the original 68-command table for adjacent units selected by equipment
category `0x33`, then for the current character, appends eligible command IDs
through `0x463D83`, selects the first row, and performs the native
name/MP/`0x465FF9` detail-layout sequence. Command requirements are generated
from `DATA.E5` entry 5 by `tools/export-native-effect-learning-table.mjs` into
`data/mappings/native-effect-learning-table.json` (68 records of 70 bytes,
loaded by `0x41B84F` into `0x4AF4C0`).

The battle strategy popup now consumes the command list returned by
`0x465A40`; the previous class/level-only host list has been removed. The
popup passes the generated count into `0x465FF9` after command generation,
matching the native list-count order. The test arena remains an explicit
debug-fixture override that exposes all 68 command IDs.

`0x464D2B(..., 0)` now drives first-row selection in the browser list. The
host keeps one selected row and maps Arrow Up/Down, Home/End, Enter and Escape
to that same selection. Canvas now follows the controller initialization at
`0x463BAD` and the existing `0x464599 -> 0x4646AF` row drawer instead of the
system Highlight theme. The selected strategy row uses the live-captured
`0x10000AA` 48x48 brush with white text; alternating rows use the normal
even/odd brushes. Selected unavailable rows still use the uncaptured fourth
generic tile boundary with `#909090` text. The pre-brush selected palette
request is `#901060`, not the formerly assumed `#D01000`. MP affordability
follows `0x4655E5`: every row remains
selectable and the unavailable cost uses native COLORREF `0x80` (RGB
`#800000`); `0x4659F9` gates activation. See
`native-strategy-row-colors-20261025.md`.

The live command trace `analysis/live-startup-20261028-220358` corrects the
initial-selection part of that paragraph. `LVM_GETNEXTITEM` reports both
`LVNI_SELECTED` and `LVNI_FOCUSED` as `-1`, and
`LVM_GETITEMSTATE(0, 0xFFFFFFFF)` returns `0`; the first row is normal on open.
Canvas now starts with `strategyMenuSelectedRow=-1`; the first Arrow/Home/End
navigation establishes selection at `0x464D2B`-equivalent state.

The 48x48 row brush is anchored in dialog-client coordinates and the ListView
header uses the native system-face brush. MgcIcon image-list index `n` maps to
DLL resources `100 + 2n` (16px) and `101 + 2n` (32px), preserving the same
record byte `+0x10` for both Strategy popup and detail drawing. Resource 282's
standard Cancel control uses the compact white-top/left and
`#A0A0A0/#696969` bottom/right chrome measured in the live client.
The shared 12px dialog glyph path now advances at its measured 6px GDI cell
width instead of the unrelated 8px in-game font grid; Strategy headers and row
cells use that path with native column alignments.

Item popup Canvas and HTML geometry uses the `0x46D749` parent-client origin
`(0x10,0x38)`. Strategy popup starts there but then executes the final
`0x465FF9` actor-relative placement; Canvas and HTML consume the same resulting
window/list/cancel rectangles.

Browser E2E assertions compare both DOM rectangles against the resource-derived
layout and require zero logical delta for controls `1313` and `2` in each popup.

## Live resource-279 probe boundary

The 2026-10-25 save-load probe reached an actual battle through native
`SV01` rather than a synthetic S00 startup. It now waits for both the
`0x4D092` battle initialization return and the later `HexMapName`/toolbar
surface, resolves game globals from the real module base, and activates the
first live friendly actor. The observed seed was actor slot `0`, cell `(16,7)`,
status `2`.

The 2026-10-25 21:48 capture (`analysis/live-startup-20261025-214809`) advances
the live probe past hover. Slot 0 has action flags `6`; the probe clears mask
`0x0E` to flags `0`, then posts the first click at the actor cell `(16,7)`.
The resulting frame shows the selected unit's range overlay and enemy influence
overlay, proving that the click reached the native selection path. The frame is
retained as `native-action-menu.png` in that run directory. The phase-transition
probe reports `enemy=0` (friendly phase), and `WindowFromPoint` resolves the
input to the native main game window at the expected client point.

The probe follows the first click with a second click on the empty cell directly
below the actor and moves the real cursor to that destination before posting
the messages. In the latest completed run the range clears but neither
`0x43DDE3` nor `0x4541A9` is entered and no action menu is painted. Therefore
the second-click destination handling is still unresolved. The selected slot 0
is not sufficient proof of player control. `0x48B350` is also not a control
table: it is the runtime party-selection input consumed by the opcode-68
scenario setup and remains empty after a successful save load. Control
selection must be matched against actor affiliation/slot and the `0x44E851`
status/action-mode/flag predicates.

The live observer also had a probe-only address defect: absolute addresses
`0x438A20`, `0x44C658`, `0x44C74D` and `0x44C8E6` were added to the module base
again, producing accesses above the image. Those entries now use the correct
RVAs `0x38A20`, `0x4C658`, `0x4C74D` and `0x4C8E6`. A false-positive surface
detector was also rejected: hidden splash-screen controls can exist before the
battle state and must not be treated as a loaded battlefield.

Resource 279 itself no longer needs a full battle to obtain its button-state
oracle. `tools/capture-native-action-menu-template.py` creates the dialog on
the game GUI thread and forwards `WM_DRAWITEM` to `0x45BD05`. It captures
normal, hover, pressed and disabled states at native `83x116` client geometry;
normal and hover are pixel-identical. The direct memory-DC face is not the live
GUI face because that path lacks the initialized system-face brush. The actual
GUI-thread client is a continuous `DAT_004B6058` pattern anchored in dialog
client coordinates, with a one-pixel white top/left bevel and the native
`#a0a0a0/#696969` two-line bottom/right shadow. Canvas now uses that live face
for the dialog and every control. Action labels now use the 12px dialog glyph source rather than
the 16px game-map font. A direct memory-DC paint through `0x45BD05` proves the
four ImageList entries are drawn at both button ends; the earlier missing
icons were a `PrintWindow` artifact. See
`native-action-menu-template-20261025.md`.

`0x45BD05` owner-draw dispatch is now ported. Controls `0x507`, `0x508`,
`0x509` and `0x50B` map to native resource indices `0`, `1`, `2` and `3`;
control `2` delegates directly to the common button painter. Unknown control
IDs remain an explicit unsupported boundary instead of passing an
uninitialized value. The canvas renderer loads dialog resource `279` and the
four original `CmdIcon.dll` images, while the transparent HTML controls only
provide pointer hit testing.

The action buttons pass extra-state flags `3` to `0x472403`, which places the
same icon at both horizontal ends using the native vertical-centering formula.
Canvas now draws both icons and keeps the label centered; the previous
left-only icon plus `+8` text offset was a host approximation.

`0x472403` is now registered as the icon-layout function itself. It preserves
the separate disabled DrawState dimensions (including the native asymmetry
between the two calls), enabled icon placement and the flags-bit-`2` right-side
draw. Canvas invokes this function with the pressed rectangle offset.

Disabled action icons now use side-specific native 16x16 crops from
`DrawStateA(..., DSS_DISABLED)`. The transparent pixels are preserved rather
than baked against one system-face phase: they reveal the live button brush in
both normal and pressed states. Enabled/disabled labels use the native 24x12
label masks at local `(28,4)`. The pressed `0x4719B4` content rectangle advances
labels, label backgrounds and icons by `(1,1)`. S00 captures all five controls
in normal, hover and pressed states; `npm run verify:action-menu-states` checks
the complete `83x116` client matrix at `0/115,536` RGB pixels, including the
earlier disabled-Item capture.

`0x45BBA0` now performs the native action-menu reset before availability is
computed. It clears all four flags, writes the null dialog handle and `0xFF`
result into the embedded menu record, then calls the native cell-position
function `0x45B930`. The browser no longer resets those fields piecemeal.

Right-click handling follows the enclosing `0x43DDE3` loop. Canceling an item,
strategy, or target-selection mode closes that child transaction and returns to
the action menu without committing or restoring the move. Canceling the action
menu itself is the terminal branch: it closes the action menu, restores the
origin captured before `0x43D538`, clears selection and requests sound `1`.
Control-message delivery remains a Win32 host concern.

When `0x43D538` completes movement, its final `0x451C03`, `0x4350F0`,
`0x4539DC(..., 0xFF)` and `0x453B13` clears the range layers before
`0x43DDE3` opens the action menu. The Web controller clears movement and attack
layers at that boundary rather than re-running initial unit selection.

See `native-battle-pointer-action-parity.md` for the camera, pointer and
cancellation regression matrix.

Item and strategy popup placement follows the tail of `0x46D749`. Both native
popups are positioned at parent-client `(0x10,0x38)`, rather than being centered
in the battle window. The browser applies that origin through the same native
coordinate-to-screen conversion used for the action menu.

## Live selection probe (2026-10-28)

The action-menu probe now loads the requested slot through `0x41AC86`, routes
input to the known game HWND instead of `WindowFromPoint`, activates
`DAT_004B6A68` on the game input thread, and overrides `GetCursorPos` from an
8-byte target-process cursor slot. This reproduces the native host condition
where `0x4263C5` reads both `GetActiveWindow()` and the real client cursor.

Slot 8's Cao Cao has `attackMode=0`, so it is not a valid action-controller
oracle. Slot-0 run `analysis/live-startup-20261028-191024` selects the real
player Cao Cao at `(11,10)` with `attackMode=7` and `flags=6`. Its staged
captures show:

- `native-action-menu-before-click.png`: no movement range
- `native-action-menu-retry-10.png`: native movement and attack ranges
- `native-action-menu-retry-20.png`: range cleared and unit detail visible

The range frame has `47,834` blue pixels versus `9,459` before selection, a
delta of `38,375`. The trace contains real entries into `0x43DDE3`,
`0x43D538` and `0x4541A9` for actor slot `0`. Neither the retry window
enumeration nor the main capture produced a resource-279 dialog because
`actor +0x0D = 6` selects state 6, which returns `0`.

### Native indexed range surface (2026-10-30)

A corrected probe run at `analysis/live-startup-20261030-105846` selects the
same slot-0 Cao Cao at `(11,10)` after fixing the observer's camera-Y
conversion. The previous helper divided the native pixel camera field by
`0x30` before subtracting it from an already pixel-based client Y, which moved
the click from `(552,464)` to `(552,558)`.

The run also dumps the current indexed display layer from the target process
when `0x43D538` returns. The `1552x928` surface uses the live RGBQUAD table at
`0x4B9548`; after the native bottom-up flip, the battlefield field is the
`960x752` crop at `(0,56)`. This avoids DWM scaling and palette conversion in
window screenshots.

`tests/e2e/native-slot0-range-surface.spec.ts` loads the captured `Sv00` state,
requires the complete `115 x 0x24` actor table to match
`analysis/live-startup-20261030-105846/load-slot0-snapshot-loaded-actors.bin`,
sets the native camera to `(0,0x60)`, restores animation config byte
`0x4B3D0D = 5`, marks viewport cursor cell `(11,8)` and selects slot 0. The
complete battlefield is then compared with
`tests/fixtures/native-slot0-range-field.png` by
`npm run verify:range-surface`.

The first differential exposed a render-order defect: Web drew the selected
cell's `0x1EC0` Mark after the actor, covering 138 native actor pixels with
gray/white cursor pixels. Original `0x45218F` draws `local_1c` before the
`0x43EB1F` actor draw. Web now keeps the cursor in the pre-actor cell layer,
so an away-from-cell pointer does not synthesize a second selection outline.
The corrected field is exactly `0/721,920` differing RGB pixels; native and Web
pixel SHA is
`2a3cfc6dbb39417aa71af8cbaf68c1157dace7ee05ae8a825924c1221f27a2a9`.
Both sides contain `19,623` movement-blue pixels, `4,259` attack-red pixels
and `283` cursor-white pixels.

Run `analysis/live-startup-20261028-191912` clears only actor flag bit `2`
(`flags 6 -> 4`). The zero-distance click then produces:

- `0x43D538` returns `1`
- `0x45BBA0` resets the action-menu record
- `0x45BC05 -> 0x46D098` opens resource `0x117` (`279`)
- an 89x122 `#32770` window at `(572,465)-(661,587)`
- an 83x116 client capture in `native-action-menu-opened.png`

Run `analysis/live-startup-20261028-192532` repeats the state through the GDI
grab backend and captures the 83x116 client directly. The native client edge
pixels are white on the top/left and `#696969` on the bottom/right. Web had
drawn the inverse colors (black top/left, white bottom/right). Canvas now uses
the captured native edge contract, and the battle-shell E2E samples all four
client edges.

Run `analysis/live-startup-20261028-191024` added entry/return hooks for
`0x43DDE3`, `0x43D538`, `0x4541A9`, `0x45BBA0`, `0x45BC05` and `0x46D098`.
The no-bit-clear state records controller return `0`; the clear-bit-2 state
records the full successful menu chain above.

The slot-0 actor has `actor +0x0D = 6`. In `0x43D538`, the
`FUN_00425AF0(actor,2)` check therefore selects state `6`, which reaches the
final cleanup and returns `0`. Clearing only bit `2` preserves the other flags
and reaches the native selection/menu state. Failed startup run `191614` is
retained as a probe failure and is not used as evidence.

Run `analysis/live-startup-20261028-193539` selects the native `待命` button
(control `1291`). The dialog closes, `0x43DDE3` returns `1`, command state is
`0`, and the saved actor record has status `2` with `+0x0D = 6`. The focused
Web E2E now checks exactly `{acted:true, flags:6, commandState:0,
rangeVisible:false}` after the same command.

Verify the native command with `npm run verify:native-action-command`; the
checked result is `analysis/native-action-menu-command-validation-20261028.json`.

Run `analysis/live-startup-20261028-202224` selects control `1287` (`Attack`).
The dialog closes and command state returns to `0`, but `0x43DDE3` remains in
its target-selection loop rather than returning. The saved actor still has
status `2` with `+0x0D = 4`, and the full-window frame shows the orange attack
target grid. The Web E2E starts from flags `4`, clicks the same native control,
and requires `{actionMode:'attack', flags:4, status:2, rangeVisible:true}`.

The same verifier accepts the ready trace and writes
`analysis/native-action-menu-attack-validation-20261028.json`.

Run `analysis/live-startup-20261028-204919` selects control `1288`
(`Strategy`). Resource 279 closes, `0x4541A9` and `0x43D538` return success,
and `0x43DDE3` remains pending while `0x46D098` opens resource `0x11A` (`282`).
The observed popup window is `(413,447)-(661,605)`, command state is `0`, and
actor slot 0 remains status `2` with flags `4`. Web now asserts the same
resource id, unchanged actor flags and pending action mode immediately after
the Strategy control. The captured client is `242x152`; the list control is
`239x105`, and the cancel control is `75x21`. Further direct control probing
shows that the ListView has a 16px header, a 17px item advance and row zero at
top `18`. Under `0x465FF9`, five minimum rows with
`itemHeight=17,itemTop=18` resolve exactly to the native `248x158` window and
`239x105` ListView. Web previously passed `itemTop=0`; it now uses the measured
row geometry, preserving the captured window and cancel positions.
The checked-in oracle is
`docs/reverse-engineering/native-live-ui-states-20261025/action-menu-template/resource-282-live-client-20261028.png`.

The verifier result is
`analysis/native-action-menu-strategy-validation-20261028.json`.

### Resource 282 full-client differential (2026-10-30)

The strategy popup emits its complete `242x152` client crop from the S00 shell
E2E, allowing direct comparison with
`docs/reverse-engineering/native-live-ui-states-20261025/action-menu-template/resource-282-live-client-20261028.png`.
The captured one-row client is now byte-identical at `0/36,784` RGB pixels.

The final closure corrected the remaining Win32 compositor details rather than
special-casing the screenshot:

- the first `SysHeader32` row is white and the dither starts on the second row;
- each header cell retains its `#e3` inner highlight and the right header edge
  keeps the native `#a0/#69/#e3` column;
- the ListView inner rules stop before the closing `#e3` row and do not paint
  over the header or the white client row below the list;
- `0x46146F` receives the control-wide X range and inset Y range, preserving
  the native `0x40A154` 8-to-10 row phase across the complete progress face;
- the MP text passes use the captured right edge and vertical origin;
- native dialog digit masks sit six pixels above the generic fallback-glyph
  baseline in this control. Applying that offset only on the strategy menu
  restores both the MP value and row cost column without changing the
  pixel-exact target-resource panel text.

The client E2E now captures state, draw and crop in one browser task after
setting the controlled MP value to `33`, and verifies the native progress text
`33/33`. The focused window `y` assertion is computed from `0x465FF9` and the
current actor/camera state instead of the stale fixture constant `1`.
The dynamic scroll E2E now drives the actual `#strategy-list-rows` scrolling
element and targets 10 rows at the native 17-pixel stride.

The source oracle hash is pinned and the comparison is enforced by
`npm run verify:strategy-menu-client`
(`tools/verify-native-strategy-menu-client.py`). This closes the captured
minimum strategy popup client. Other row counts, selections, disabled costs and
scroll positions remain governed by their separately captured row-state
evidence.

## Fresh-game pointer oracle: verified

The former fresh-game pointer traces `analysis/live-startup-20261030-033222`
and `analysis/live-startup-20261030-041235` are revoked. In both traces,
resource-279 action controls appear before the recorded
`new-game-player-selected` event, so they cannot prove that the click caused the
first menu presentation.

The replacement trace is `analysis/live-startup-20261030-215024`. It observes
the turn-2 player transition, an absent resource 279, an independent stable
player-roster oracle, and one native input-window click at `(408,320)`. Only
after that click does the native `0x45BBA0 -> 0x45BC05 -> 0x46D098(0x117)`
chain run and expose the five resource-279 controls. The resulting dialog is
the native `89x122` `#32770` window at `(693,369)-(782,491)`.
The controlled Web client then matches the native 83x116 client at
`0/9,628` RGB pixels through `npm run verify:action-menu-client`.

`0x44FA7E` consumes camera fields at `0x4B4250 +4/+8` as pixels and divides
them by `0x30`; choice hit testing uses the original 640x392 or 640x440
surface. The observer separately distinguishes real `0x42D5F1/0x42CB6D`
story text from the shared idle `0x42C733` low-pixel cursor loop. See
`fresh-game-pointer-oracle-20261030.md` and
`npm run verify:fresh-game-pointer`.

## Remaining boundaries

- Strategy is enabled when the native class/level table yields a supported
  effect. The first-level class-0 list currently resolves and executes effect
  `10` through `0x425627 -> 0x42313E -> 0x43BFAA -> 0x4214BF -> 0x4224A8`.
- At class level 6, effect `39` executes through
  `0x425627 -> 0x42378D -> 0x4214BF -> 0x4224A8` on a native same-side slot.
- The shared controller framework now also executes `0x42335B`, `0x423549`,
  `0x423EDC`, `0x42423A`, `0x423D6C`, `0x423CC0`, `0x424513` and `0x424E9E`
  effects.
- `0x423B2F` weather strategies now execute through the browser session
  adapter. `0x424810` now executes its per-target `0x7C` sound, two-tick wait,
  camera-centering and cursor-cell presentation path. The `0x427FF2` mask
  renderer is pinned by 265 controlled native executions covering all
  low-two-bit mask classes, ignored bits, dense/sparse words, row strides,
  tile-index boundaries, 16-bit X wrap, resource offsets and every 8x8 blit
  coordinate. A Cartesian full-screen screenshot sweep is therefore not an
  oracle requirement; unverified strategy-state combinations remain under the
  later-AI scope.
- Exact GDI text rasterization and hover/pressed state transitions are closed
  for the resource-279 action menu. The five controls have a complete native
  normal/hover/pressed pixel matrix in
  `analysis/native-action-menu-states-20261103.json`, including the live
  system-face brush, pressed `(1,1)` content offset, native label masks and
  transparent disabled `DrawStateA(...,0x23)` icons. The parity closure ledger
  records `0/115,536` differing RGB pixels. Unknown control IDs remain an
  explicit unsupported boundary for this owner-draw dispatcher.

## 2026-11-03 controller adapter correction

The production Web adapter for `0x43DDE3` previously short-circuited the native effect pre-scan: `0x407A09`, `0x409580` and `0x4065D0` returned zero, while `0x45F670` always returned the selected unit ID even when passed an adjacent target record. Those stubs could suppress strategies and misidentify targets in the neighboring-cell scan.

The adapter now reads `0x4065D0` from character `+0x2C`, resolves `0x409580` from the native 70-byte effect definition at `+0x11 + class`, runs `0x407A09` through the native equipment-category predicate, and reads `0x45F670` from the supplied actor record. The focused `s00-load` action-controller E2E remains green for selection, Attack, Strategy, Item and Wait.

The same pass replaced more silent stubs: `0x40D9EE` now scans the native 17-byte flag range at `+0x26B..+0x27B`; `0x45BBA0` runs the registered action-menu reset against the live `0x4B5E98` and `0x4B4250` records; `0x435110`, `0x435130` and `0x43E460` write the native result fields; `0x44A88A` refreshes the battlefield/small-map composite; and `0x406690` applies the native actor flag clear. These calls run in the captured `0x43DDE3` order before the browser yields for input.

`0x43E273` was also a production stub. The adapter now executes its asset/mode gate and native attack-shape candidate scan, then writes the resulting attack availability through `0x43E440`. In the fixed arena this changes the native menu record from attack `0` to `1` before the browser yields.
