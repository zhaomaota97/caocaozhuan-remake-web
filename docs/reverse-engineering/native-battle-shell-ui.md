# Native battle shell UI

The live maximized S_00 window was measured at a `968x832` client with an outer
`974x881` frame. Its width follows the map pixel width plus the native side
border (`20*48 + 8 = 968`), while the height uses the available screen extent
up to the measured native maximum `832`. The browser canvas now uses those
logical dimensions directly and applies no CSS scaling. Other stages use their
own map widths (`24`, `28`, or `32` tiles), producing the different native
window widths.

A 2026-11-02 isolated `GetClientRect + GetDC + BitBlt` capture verifies the
same `968x832` client directly. The capture event records
`captureBackend=client` and selects S_01 slot 0 at `(19,9)`. Against the Web
canvas at the same animation and weather phases, the HUD, the full 960-pixel
map width and the bottom band are RGB-exact. The eight-pixel right-hand redraw
(`x=960..967`, `y=296..439`) is now closed to its owning control flow. In
`analysis/live-startup-20261102-031409` the strip is absent at
`window-910-3.png` and present at `window-915-3.png`. Between those captures
the native EEX actor-action path calls
`0x45778F(unitId=101, actionType=10)`, which calls
`0x45218F(x=18, y=5, columns=3, rows=3)`. Its rightmost cell begins at client
`x=960`; the 48-pixel indexed blit is clipped by the 968-pixel surface to the
observed eight pixels. Its source pixels are the native flattened-map wrap
through rows 6..8, not arbitrary screen residue.

The Web host now routes EEX opcode 80 through the registered
`nativePresentUnitActionAnimation` controller and implements the `0x45218F`
cell-refresh sink with the native flattened tile index. A focused E2E
reproduces the complete `8x144` field from the original map material and also
verifies the real actor-action path calls it with `18,5,3,3`.

Full host redraws now preserve that side surface. The top band, map-width
battlefield surface and bottom band are cleared independently, matching the
native backing-store split; a later full draw at camera `(0,48)` therefore no
longer erases the right-side native pixels.

For the captured action type 10, `unitId=101` resolves to UNIT_SPC art `135`.
The native middle frame at `0x45137C(912,340,48,48)` matches resource frame 3
for all `1023/1023` opaque pixels; Web now renders that same indexed frame.

The direct action 3..12 run in `analysis/live-startup-20261102-045258` also
records the source-buffer hash for each `0x45137C` draw. The action 8 path is
not four consecutive resource frames. Its first eight draws expose mirrored
frames `4/5/4/5` followed by unmirrored `4/5/4/5`. The native buffer copies
made between the two loops then change the content seen through the same
offsets: the second eight draws are `2/3/2/3` followed by `0/1/0/1`. Web
therefore passes the native `45137C` call ordinal to the frame selector while
leaving the original surface-offset argument intact.

Actions 11 and 12 were formerly unsupported. Their captured surfaces resolve
to offsets `0/0x1000/0x2000/0x3000` as resource frames `6/8/7/mirror-8`, with
action 11 ending on UNIT_SPC frame 4 at `0x4000`. The corresponding captured
hashes are `EEDFB61C/8ED7CF3D/E8D61710/B961FA61` and action 11's terminal
`1E99C176`. Unit tests recompute these hashes from the migrated indexed
resources, including the native row reversal. Action 11's host preloader now
keeps both the UNIT_MOV and UNIT_SPC banks resident; previously it returned
after MOV and silently dropped the final SPC 4 draw.

The generic action sink now also applies the same `0x45137C` terrain mask as
the ordinary unit draw and applies `0x403B8F` attack-bank horizontal mirroring
during actions 5..7. Full screen-pixel comparisons for every action/facing/
terrain combination remain part of the broader differential matrix.

The action 6/7 loop had also collapsed a native pointer calculation to a byte
offset. In `0x45778F`, `local_134` is an `undefined4*`, so
`local_134 + frame * 0x400` advances by `0x1000` bytes per frame. The Web call
now emits `0/0x1000/0x2000/0x3000`, and a focused unit test guards that argument
semantics instead of only checking the resulting picture.

The whole-field action-6 differential initially showed a false 9,273-pixel
difference because the test set the native animation phase before awaiting
the asynchronous UNIT_ATK resource preload. The idle controller advanced the
shared phase while loading, so the already-drawn background and final action
frame used different phases. The test now reinstalls the captured phase
immediately after `prepareNativeUnitActionArt` and before the native
`0x4036F9 -> 0x45137C` pair. Both action-5 and action-6 complete `960x768`
fields then match at zero differing pixels.

The Playwright suite now checks S_00 and S_06 in the same browser viewport and
requires the wider map to produce a wider client. It also requires the canvas
CSS width and height to equal the native backing dimensions, preventing a
return to a fixed `640x440` CSS surface.

Resize feeds the retained pointer through the regenerated client geometry in a
follow-up animation frame. This mirrors the native mouse-state refresh after
window sizing even when the browser emits no `pointermove`: the cell under the
stationary screen pointer changes with the new client origin, and the host
clears hover when the Canvas no longer occupies that point.

The native `WM_GETMINMAXINFO` path `0x47BDE5 -> 0x47B75A/0x47BAC7` consumes
view fields `+0x2C` (screen width), `+0x30` (screen height), `+0x34` (map pixel
width), and `+0x38` (map pixel height). A live S_00 snapshot read the exact
values `1536, 912, 960, 960`, yielding the measured `968x832` client. This
confirms that the larger window is a native sizing rule, not browser zoom.
`0x47BDE5` is registered as a partial native size function; its maximized
client branch is shared by every stage while the host consumes no map-specific
width decision of its own.

The complete `0x47BDE5` branch is now used by the browser host. `0x47B75A`
computes the centered normal window rectangle
from the view fields `+0x2C/+0x30/+0x34/+0x38/+0x40`, the work area and the
original 48-pixel cell quantization. `0x47BAC7` computes the maximum-track
rectangle from the screen height and the `0x180`/`0x270` limits.
`0x47BDE5` then writes the native `MINMAXINFO` max-size, max-position,
max-track and min-track fields in both view modes. Platform metrics and
`AdjustWindowRect` are typed host adapters. The browser supplies the captured
DPI-unaware system metrics, work area and view fields to the exact function,
then removes the measured six-pixel horizontal and 49-pixel vertical shell
extents to obtain the Canvas client size. S_00 therefore resolves through the
native path to `968x832`.

`0x47B4F7` now ports the companion reset transaction: restore from
iconic/zoomed state, clear camera fields `+0x04/+0x08`, clamp and write source
and active view fields, update `WS_MAXIMIZEBOX`, recompute the main-window and
toolbar rectangles, restore the title, and update the window. `0x47B739`
retains the distinct source-size write pair used by callers. HWND creation and
platform window operations remain host adapters.

The outer shell now renders the native title and `APPMENU` menu
`文件 / 功能 / 情报`; menu entries dispatch the same command IDs as the native
window procedure. `0x4759BC` drives live menu/toolbar enable state from battle
UI mode and the runtime-mode flag; the browser mirrors its top-level,
environment-settings, turn and intelligence enable branches.

The Win32-style menu interaction is restored in the host: F10 opens the first
menu, Up/Down skips separators and disabled entries, Left/Right switches among
the three APPMENU roots, Escape closes and restores focus, and hovering another
root switches the open popup. These are input/message-pump responsibilities;
command selection still follows the APPMENU resource flags and native command
IDs.

The browser-only text-selection layer is now excluded from every simulated
Win32 chrome surface: the main title bar, APPMENU bar and small-map caption.
Their descendants use `user-select:none`, use the native cursor/hover rules and
block `selectstart`/`dragstart`. Pointer-down defaults remain intact so the
browser can still synthesize the native caption double-click message. This does
not disable the real caption and menu buttons. A focused E2E drags across all
three surfaces and requires an empty selection, while the existing button-hover
assertion remains green.

Window-system commands `0x47BD26`, `0x47BD9D`, and `0x47BC6B` are registered
for minimize, restore, and maximize. In the browser host, maximize uses the
same map/screen client-size calculation, restore returns to the native
`640x440` client, minimize collapses to the title bar, and close dispatches
command `104` through the native end-game confirmation path.

`WM_NCLBUTTONDBLCLK` activation is restored on the browser title caption. Since
the native style contains `WS_MAXIMIZEBOX`, a caption double click toggles the
registered maximize/restore path rather than being discarded with browser text
selection. The E2E requires `970x832 -> 640x440 -> 970x832` at the same host
work area and checks the native maximized/minimized flags after each transition.
The title icon keeps its distinct `HTSYSMENU` behavior: its double click enters
the native close command and leaves the maximize state unchanged.

`WM_NCLBUTTONDBLCLK` activation is restored on the browser title caption. Since
the native style contains `WS_MAXIMIZEBOX`, a caption double click toggles the
registered maximize/restore path rather than being discarded with browser text
selection. The E2E requires `970x832 -> 640x440 -> 970x832` at the same host
work area and checks the native maximized/minimized flags after each transition.

The battlefield uses the full client width minus the native `8`-pixel side
border and the client height below the native 40-pixel toolbar. The logical
canvas grows when an original modal is wider or taller than the battle client,
matching native window behavior. The DPI-unaware roster, item and terrain
dialogs fit within the battle surface. The
non-native inspector, scenario selectors and HTML command buttons are hidden
unless the page is opened with `?chrome=1` for debugging.

Win32 modal client origins are measured directly from hidden instances of the
original dialog resources. Framed dialogs use `(8,31)` rather than a symmetric
frame split; see `native-dialog-geometry.md`. This geometry drives both Canvas
drawing and pointer hit-testing.

The top strip is drawn from the original `ToolbarWindow32` resources:

- battle mode uses bitmap resource `302`, twelve 24x24 cells, the `0x48EA78`
  table and `battle-toolbar.json`;
- campaign/story mode uses bitmap resource `106`, eight visible 24x28 cells,
  the `0x48E9B0` table and `battle-toolbar-full.json`;
- each mode owns its native command order and separators.

Toolbar hit regions are 24 pixels per button and 8 pixels per separator. Save,
load, unit information, environment settings and end-turn map to commands
`101`, `102`, `105`, `107` and `109`.

The browser host now consumes the `TB_ENABLEBUTTON` messages emitted by
`0x475B17`. Command `104` is intentionally absent from that native list and
therefore remains enabled when the other controls are disabled. Disabled icon
cells keep the original `C0C0C0` button face while their icon pixels are
converted to the native-style muted gray; hit testing also ignores disabled
commands instead of invoking a browser-only fallback.

While a battle text, dialogue or native top-layer modal is active, the Web
toolbar now applies the same foreground blocking rule: every command in the
`0x475B17` table is non-interactive and muted, while out-of-table command `104`
remains available. This matches the captured battle and selected-unit frames,
where all command icons except the close/map-root glyph are grey during the
interaction. The focused S00 E2E checks command `101` is disabled and command
`104` remains enabled while the native battle-text panel is waiting for input.

`HexMapName` and `HexTurnName` use the active toolbar owner's recovered client
rectangles. The battle `0x476063` surfaces are `(32,34,160,17)` and
`(240,34,128,17)`, with the weather wrapper at `(406,1,216,50)`. The
campaign/story `0x475D21` surfaces are `(271,5,160,17)` and
`(448,5,176,17)`, with the 200-unit progress client at `(343,28)`.

`0x47622D` centers the 16-pixel map-name raster inside the `160x17` surface.
`0x47631D` formats the turn label from the recovered string
`回合数  %3d/%2d` at `0x48EBB0` and draws at `(1,1)`. The old browser label
dropped both the native minimum-width padding and the surface-relative origin.
The raster font itself is the 16-pixel-high, 8-pixel-wide SimSun font created
at `0x47CB16`; the fallback glyph raster now uses the same metrics.

`0x47CB16` is now reconstructed as a native graphics-bootstrap transaction.
It creates each indexed surface through `0x47EE63`, reapplies the stored
bitmap, initializes the fallback palette and every DIB color table, creates
the GB2312 16x8 font, writes the exact 32x16 one-bit scratch DIB header,
selects the map mode and font, captures `TEXTMETRICA`, and derives the
Windows-platform flag from `OSVERSIONINFOA.dwPlatformId`. DIB/font/version
calls remain host adapters, while all field order and constants stay native.

Both renderers use raw `MARK.E5` ink patterns rather than flat CSS colors.
`0x1B4C0` supplies the 144-byte background gradient and `0x1B550` supplies the
turn-progress gradient. `renderMode=7`, `rowPitch=8`, `rowCount=18` and fill
operation `2` come directly from the two native functions. The extracted
fixture is `data/mappings/native-battle-header-patterns.json`, produced by
`tools/export-native-battle-header-patterns.py`; the manifest records the
original file hash. `0x47631D` computes the progress strip with
`MulDiv(current & 0xff, 0x80, total & 0xff)` before drawing the second pattern.
The drawing state is no longer simulated in Canvas: `0x47D1F1` selects the
primary/secondary parameters with its original sub-4-bit bias, and `0x47D38D`
performs either the eight-bytes-per-row mode-7 copy or the packed-nibble
expansion used by other render modes.
`0x47DBC3` now applies the current surface origin, normalizes the target
rectangle and dispatches operations `0/1/2` in their native order; the host
only receives the resulting pattern rectangle.
The active battle palette now comes directly from the selected map's
`Spalet.e5` RGB table. The Canvas host indexes that table with the final
surface bytes instead of using a hand-written blue/red approximation. For
S00, indices `0x3A..0x3F` resolve to
`(0,0,240)..(0,0,80)`, matching the original header gradient. The separate
Windows-owned fallback capture in
`data/mappings/native-default-display-palette.json` remains available for
states that do not have an active scene palette.

The `SmallMap` popup is not part of the main client surface: `0x44A971`
positions it outside the main window's right edge. The Canvas host renders it
as a separate titled window whose dimensions follow each map's native minimap
resource.

## Three-row dialogue choices

`0x42DE12` is reconstructed as `nativePresentChoicePanel42de12`. It centers
the `0x1B0x0x60` frame from the native client half-dimensions, runs the fifteen
portrait blend stages from opacity `15` down to `1`, lays out at most three
`0x120`-wide text rows at `0x14` spacing through `0x42C8B0`, copies the base
and row buffers through `0x47E251`, and recolors row images through
`0x42E42B`. Pointer hit testing uses each row's exact `0x12` height and returns
the selected zero-based row after the native click check and cleanup.
Resource allocation, text rasterization, image copies and cursor queries remain
host adapters; dimensions, row coordinates and selection order stay native.

`0x42CB6D` is registered as a partial native function. Its actor branch
preserves the edge/middle panel-origin formulas, pane toggle, portrait
orientation resources, `0x10x0x10` header capture, three text rows and the
native `15/10/20/3` speed branches. Native disassembly confirms that the
non-actor/default branch at `0x42CF48` initializes the panel origin fields at
`[ebp-0x150]` and `[ebp-0x154]` but subsequently reads the portrait/save
coordinates at `[ebp-0x144]` and `[ebp-0x15C]` without assigning them. Those
values are uninitialized stack data in the original executable, so the port
requires a live caller-stack capture for that branch instead of inventing
defaults. The Canvas caller now supplies the captured `(0x30, 0x40, 0)`
layout through `NATIVE_LEGACY_BATTLE_TEXT_STACK_LAYOUT`; the partial status
still records that other uncaptured call sites need their own live stack
values.

The Canvas painter now renders the native panel for both actor and non-actor
layouts. Previously a valid non-actor layout was discarded and replaced by the
legacy HTML-style fallback even though `0x42CB6D` had already computed the
native frame origin. Only the actor-specific pointer capture/icon branch stays
conditional. A focused E2E forces status class 0, calls the production text
surface, and requires the retained non-actor layout to use the captured
`(0x30,0x40,0)` stack values.

The host interface now makes that capture mandatory for the non-actor branch.
An absent layout raises an explicit `32CB6D` caller-stack error instead of
falling through with invented coordinates. A focused unit test pins the error,
while the production Canvas E2E continues to use the captured constant.

The Canvas call now forwards the complete live unit id and no longer masks it
with `0x1FF`. That mask incorrectly turned `0xFFFF/0x200+` absence sentinels
into character `0x1FF`. Native `0x42D5F1` routes those values to its main
free-text panel instead of `0x42CB6D`. The Canvas now invokes the registered
`0x42D5F1` controller for ids at/above `0x200`, captures its centered
`0x150x0x90` panel and four `0x1E`-spaced rows, then executes the drawing
sinks. A focused sentinel E2E requires this free-text layout rather than a
false non-actor `0x42CB6D` render. Runtime modes other than three still use
the same registered `0x42D5F1` controller. When a valid character id is
present, the Canvas captures the native `0x1B0x0x60` active-record panel,
side-dependent horizontal offset, portrait index and three-row layout; when no
record exists it uses the centered four-row free-text layout. Focused E2Es
cover both branches.

Active-record effect decoration now resolves through the registered
`0x4289F8/0x428A69` functions over the live `0x49CF68` table. The Canvas
captures the resulting `0x18x0x18` icon rectangle and uses its existing
target-resource icon sink. A focused E2E seeds an active table record matching
the current character key at `(100,200)` with effect type `1`, then requires
the `0x42D5F1` layout to expose that exact type and coordinate pair.

The free-text host now retains the native `paneFlag` and `lastTextRecord`
mutations instead of discarding them through copied primitive locals. A
two-call E2E starts at `paneFlag=0/lastRecord=7`, then requires the first call
to become `1/0` and the second call to remain `1/0`, matching the native
same-record no-toggle branch.

The dedicated `verify:battle-text-panel` replay compares the complete
`432x96` battle-text surface against the captured native fixture. The latest
run reports `0` differing pixels and the shared pixel SHA-256
`eca2045bcfbd17616a3e846b67f68fbc20ee59aee465905d705b17a01b5ade90`.

The separate `0x42D5F1` story-dialogue panel verifier also compares the full
`432x96` surface and reports `0` differing pixels with matching pixel SHA-256
`383d186adf5f79e9d13baa9a65b1c7ebc772d1b5b1a4743cc1463dfbc1114156`.
This confirms the battle three-row text panel and story speaker panel remain
distinct native paths while both close against their captured fixtures.

The previous HTML phase banner remains outside the normal presentation path.
The battle shell visual baselines are:

- `test-results/s00-native-port.png` for pre-opening state;
- `test-results/s00-battle-shell.png` for the loaded battle surface;
- `test-results/s00-action-menu.png` for the 89x122 native action window
  positioned through `0x45B930` and `0x45B9BB`;
- `test-results/s00-strategy-menu.png` for the 248x293 strategy-list dialog;
- `test-results/s00-unit-info.png` for the 285x340 unit-information dialog;
- `test-results/native-story-slot2-web-640x440.png` for the native
  `432x96` active-speaker panel introduced by `0x42D5F1`;
- `test-results/s00-settings-dialog.png` for the 261x368 settings surface;
- `test-results/s00-save-dialog.png` for the 372x248 save/load dialog.

The item and strategy menus are mutually exclusive with the action menu. A
closed strategy/item list can no longer be followed by `refreshActionMenu`
redrawing both dialogs at once.

The story dialogue host now uses the `0x42D5F1` active-character panel rather
than the former `640x80` bottom bar. It alternates left/right by speaker,
selects top/bottom placement from the actor position, draws the `0x18DC0`
panel tile, and blits the speaker's `FACE.E5` portrait. The transparent HTML
dialogue node remains only as the pointer/accessibility input layer. See
`native-battle-dialogue-panel-20261027.md`.

## Resource-backed dialogs

The action, strategy and item menus are now rendered into the battle canvas
from the original Win32 dialog resources instead of visible HTML controls:

| Surface | Resource | Client geometry | Drawing source |
| --- | ---: | --- | --- |
| Action menu | `279` | `83x116` client, `89x122` window | `0x45BD05`, `0x4719B4` |
| Strategy list | `282` | `242x287` client, `248x293` window | `SysListView32 (2,20,239,240)` |
| Item list | `242` | `255x272` client, `261x278` window | `SysListView32 (0,3,252,240)` |

Action buttons use the four original `CmdIcon.dll` image-list entries mapped by
`0x45BD05` to attack, strategy, item and wait. HTML remains only as a
transparent pointer-hit surface and accessibility fallback. The previous
beige cards, CSS borders and guessed outer heights are no longer part of the
normal presentation path.

The strategy list uses the resource-`282` header controls directly: control
`1002` receives the selected unit name, `1485` is the MP label, and `1380` is
the right-aligned MP value. `0x4654E1` installs the original `策略名`, `效果`
and `MP` columns; `0x4655E5` formats the effect column through `0x43E320` and
the `0x48BD40` label table. Its list content uses the native 18-pixel row
advance and the `2,24,318,300` ListView rectangle. Item rows use the same
native row advance inside `242`'s `0,4,336,300` list.

Item-list row validity now follows the original query chain. `0x46B742` and
`0x46B41F` take the selected entry returned by `0x463F9C` and reject only the
`0x40C7A9` resale sentinel `0xFFFF`; the latter passes entry byte `+2` as the
stored level. `0x467146` enables a row when entry dword `+4` is nonzero,
otherwise it disables item classes selected by `0x40C72A` as type three.
`0x468877/468C09` then compare item byte `+0x12 * 100` with the unsigned
account limit and preserve both duplicate native entry points.

The shared modal-menu controller is also ported: `0x46D098` resource dispatch,
`0x46D0F8` window/controller binding, and `0x46D22E` initialization, cancel,
notification, paint, owner-draw, reposition, refresh and base-dispatch order.
`0x46EAFC/0x46EBA9` retain their strategy/item resource IDs `0x11A/0xF2`.

The HUD static surfaces use the captured `#f0f0f0` field and native bevel
colors. The story-controlled `0x47650F/0x476612` surfaces use `#f0f0f0` text
without a browser-added outline. The numeric `0x47631D` turn surface retains
its native raster/outline path. `0x47631D` is no longer used to format story
map or location names.

## Toolbar commands

The battle toolbar command identities and handler paths are:

| Command | Native path | Browser action |
| ---: | --- | --- |
| `104` | `0x68 -> PostMessage(WM_CLOSE)` | request page close |
| `105` | `0x69 -> 0x47AF8A` | native-size `RES 186` roster overview |
| `106` | `0x6A -> 0x449CEC` | native-size `RES 345` victory conditions |
| `107` | `0x6B -> 0x41BF43` | `KANKYOU` settings dialog |
| `108` | `0x6C -> 0x449D96` | `SMLMAP.E5` minimap |
| `109` | `0x6D -> 0x449CAE` | end turn |
| `110` | `0x6E -> 0x449CD2` | select next unacted unit |
| `40147` | `0x9CD3 -> 0x46838C` | native-size `RES 325` item overview |
| `40150` | `0x9CD6 -> 0x46EE76` | native-size `RES 335` terrain overview |
| `40151` | `0x9CD7 -> 0x471080` | native-size `RES 333` treasure catalog |

The information surfaces currently populate native control geometry with the
available migrated data. Their original list sorting, tabs, scrolling and
legend interactions remain separate UI-controller work.

The roster overview now follows resource `186` and the original 11-column
controller directly. `0x479C45` installs column types `0..10`; `0x479DA1`
derives the special `最多武将数`/`部队属性`/`Lv`/`MAX`/`999/999` sample
widths from ListView
`LVM_GETSTRINGWIDTH` with the native 10/12-pixel padding; `0x47A64F` formats
the unit name, class name, level, experience, HP, MP, attack, spirit, defense,
agility and luck through the original `%u`, `%3u/%3u` and `MAX` branches.
For unselected rows, `0x47A64F` also applies actor flags `+0x1E` and stat
levels `+0x18..+0x1C`: disabled HP/MP and levels below three use `COLORREF
0x80`, while levels above three use `0xFF0000`. The Canvas converts these BGR
values in native channel order.
The header labels and alignments come from `0x486AB0..0x486B28` and the
`0x47A3CC` column-format table. The `1033/1043` radio commands enter
`0x47AE51`, which rebuilds the list through `0x47980D`; actor `+0x04 < 0x23`
is the friendly branch and `>= 0x23` is the enemy branch. The browser again
owns only the classic ListView/HDC drawing sink. Roster, item and terrain
ListViews now keep their own modal scroll offset; wheel input moves their
native 19/48-pixel rows instead of the battlefield camera. The classic
vertical scrollbar arrows and track are drawn and clickable whenever the row
count exceeds the native viewport capacity. Double-clicking a roster row
follows `0x47ADE4`, resolves the row's native battle slot and opens the unit
information dialog through the same native unit-id lookup. Header sorting uses
the original `0x479F91` second-minus-first comparator for the native unit id,
class order, level, experience, HP/MP and five combat attributes.

A live save-slot-8 campaign capture now supplies the previously missing
populated roster oracle: 15 visible rows advance 14 pixels, the ListView client
starts at the control origin, and `0x4640CD` scales the requested sample widths
to separators `91,161,189,222,283,344,386,428,470,512,554`. Normal, hover,
pressed, selected, scrolled and disabled images are byte-identical. Canvas uses
one fitted-width array for drawing, row painting and header hit testing. See
`native-campaign-roster-20261026.md`.

`0x47980D` now owns the complete 512-entry `0x4B6CF0` table contract: every
dword is reset to `0xFFFFFFFF`, slots `0..0x72` are scanned in memory order,
status class `2` and the selected actor side are filtered, and accepted unit
ids are insertion-sorted as unsigned values. `0x479D12` then inserts rows in
the resulting index order before restoring selection `+0x1C` and running the
`0x4640CD` column fit. This removes the previous adapter-side “replace all
rows” shortcut and preserves the live roster ordering seen by removal and
fallback paths. `0x47AE51` now emits the original `0x4746AD(0)` sound update
before writing the group field, clearing ListView selection with `0x1009`,
and rebuilding through `0x479D12`.

Live unit removal follows `0x479A01`. The port first checks visible/count
limits, then applies the runtime slot `>0x72` and side-`3` filters. A matching
current row decrements the count before looking up the post-removal row; an
out-of-range result sets count `-1` and enters the invalid-list branch. Other
listed units rebuild with the shared actor flag and decrement only when their
row precedes the current count. The final native row check dispatches the
remaining unit through `0x479795`; it is a selection refresh rather than a
host-side removal. The check still runs when the runtime-side filters do not
match.

The terrain overview follows `0x46C53B`: fourteen columns use the contiguous
5-byte GBK labels at `0x486BA8`, `0x46C4B9` applies the native width rules,
and `0x46C7A0` paints a 48x48 `MapAtr.dll` terrain image followed by thirteen
terrain-adaptation cells. Costs and adaptation values are read from the
captured `terrain-movement.json` table rather than being inferred in the host.

The live controller vtable at `0x487488` resolves terrain comparison slot
`+0x54` to `0x46CC12` and row slot `+0x58` to `0x46CC75`; these are not the
generic `0x46CD5E/0x46CD90` formatter pair. `0x46CC12` first checks movement
cost byte `+0x1E` through `0x443070`; `0xFF` collapses the adaptation to zero,
otherwise `0x443090` reads the adaptation byte at `+0x00`. `0x46CC75` then
maps the result in native order to `--`, `U+00D7`, `U+25B3`, `U+25CB`,
`U+25CE` and `U+2605`, with palette indices
`0x1E/0x75/0x3D/0x5B/0x26/0x24`. Every cell keeps its native
right/center/left format from `LVM_GETCOLUMN`, the 9-point bold GB2312 SimSun
font, and the original text-color restore after each cell.

The formatter return values are Windows `PALETTEINDEX` values. A live
`DrawTextExA` probe resolves them through the dialog HDC's `HPALETTE` to
`#202020/#704080/#0000A0/#009000/#F06000/#F09020` for indices
`0x1E/0x75/0x3D/0x5B/0x26/0x24`. Canvas must use that dialog palette, not the
current battlefield scene palette. See `native-terrain-glyph-palette-20261026.md`.

The first terrain cell now keeps the original `left+1` MapAtr position,
`left+0x35` name origin, and `left+0x32/top+0x20` marker origin. Predicate
order is `0x420AB6/420B17/420B98/420B42`; each successful marker advances
`0x11` pixels, and its image-list index is read from the corresponding
`0x4AF4C0` effect-record bytes at `+0x10` (records 0/5/10/15). The host only
supplies ListView geometry, the two image-list draws, palette-to-Canvas color
conversion and text rasterization.

Each terrain row is preceded by the shared `0x464599 -> 0x4646AF` list-row
painter. The row index selects the captured even/odd 48x48 system-face surface,
draws its top highlight and column separators, and only then lets `0x46C7A0`
paint the terrain icon, markers and cell text. Canvas follows that order; it no
longer clears every terrain row to solid white.

The live `DRAWITEMSTRUCT` rectangle for terrain row 0 is
`left=0, top=16, right=549, bottom=65`; subsequent rows advance 49 pixels to
`65/114/163/...`. The ListView client starts two pixels inside the control
rectangle, so the first row begins at dialog-client `(14,44)` and the header at
`(14,28)`. `LVM_GETSTRINGWIDTH` returns 36 pixels for the native col-0 width
probe and 24 for the remaining headers, producing live header separators at
`119,153,187,...,561`. Canvas now uses this client origin, 549-pixel row width,
49-pixel row height, clipped partial last row and dialog glyph source. S00 pins
all fourteen separator positions.

The live HDC `LOGFONTA` split is exact: column names use `-12/400` SimSun,
while the thirteen comparison cells use the `CreateFontA(-14, 0, weight 700,
charset 0x86, 宋体)` branch in `0x46C7A0`. Canvas selects
`native-terrain-gdi-glyphs.json` for cost cells and the 12px dialog set for
names. Header labels use the final native ListView compositor masks exported
to `native-terrain-header-glyphs.json`; this avoids the two missing ink rows
from the off-screen generic mask.

The item overview uses resource `325`, Tab control `1029`, and the two native
ListView controls `1457`/`1003`. Tab titles resolve through `0x486CA0` to
`武器一览` and `道具一览`. `0x46878A` installs the seven weapon columns
`[0,3,8,5,11,7,6]`; `0x468028` installs the four item columns `[0,11,4,5]`.
`0x466EAF` supplies column widths, `0x466548` supplies the labels, and
`0x46776A` formats names, levels, attributes, effects, price, stock, totals,
equipment state, sale price, special-effect state and owner. Fields not
present in the current browser inventory model are rendered as the native
`--`/`---` sentinel instead of guessed values.
For unselected rows, `0x46776A` also applies `COLORREF 0x80` to unaffordable
prices, unequipped markers, unavailable sale values, special-state items and
warehouse-owned entries. The Canvas converts the native BGR value directly.

The treasure catalog uses dialog `333`, child window `347` and entry template
`334`. `0x47072D` populates the fifty membership entries in a three-column,
six-item page; `0x470B00` owns grid reflow and scrolling; `0x470493` formats
`No.%2d: %s`, effect and additional-effect text. The Canvas view now renders
the real fifty-card grid with the captured `Itemicon.dll` artwork and the
discovery count from the catalog fixture instead of the previous
`No./宝物/ID` HTML-style table. `0x470B00` now derives columns from the
card/client width, visible rows from the card/client height, preserves the
previous scroll position across a column-count change, moves all fifty cards
with the native `width*(index%columns)` and
`height*(index/columns-scrollRow)` arithmetic, clamps to row
`floor(0x31/columns)`, and publishes the original zero-based scroll range.
`0x470493` now preserves the per-card `0x415` subclass attachment,
`No.%2d: %s` title write, undiscovered-title disable branch, secondary-effect
write, and `0x472C70` icon-index move with `0x68` as the undiscovered
sentinel.
The catalog scrollbar is now interactive through the original
`0x470DF3 -> 0x470C62` command chain. Arrow commands `0/1`, page commands
`2/3`, and proportional thumb command `5` share the same clamped row position
as wheel input; only the Canvas scrolling and invalidation sinks are replaced.
- Treasure-card capture follows `0x47026D -> 0x47024B`. A released click
  sends `0x40BEF7(hwnd,itemId,1,0)`, whose `0x4700C4` path opens dialog
  `0xA7/167`. The Canvas now uses the `402x272` detail client, item icon,
  category/price/effect/additional-effect fields, description area, the
  thirteen equipment-class labels, and the native `确认` button. Wheel input
  over the catalog scrolls the six-entry pages; it no longer moves the battle
  camera.

## Remaining UI boundaries

- Superseded unit-information boundary:
  geometry and five tab labels from `0x48EC4C..0x48EC70`; the ability-page values and
  portrait are rendered into the canvas. The strategy page uses its native
  ListView `1313`, native two-column `[0,2]` header, 16-pixel rows and independent scroll
  state. Tabs `装备`, `策略`, `武将列传` and `部队特性` use the measured child
  dialog controls; page-specific controller side effects beyond this read-only
  inspection surface remain partial.
- Unit information uses resource `166` with the original outer/client
  geometry and five tab labels from `0x48EC4C..0x48EC70`. The native resource
  table at `0x487628` maps the tabs to child dialogs `178 / 179 / 200 / 205 /
  284`; `0x478F7B` creates all five and `0x4790DA` switches visibility. Canvas
  tab clicks now select the corresponding child template. Status text follows
  `0x478A0F`, and equipment effect text follows `0x462005`; their complete
  captured fixtures are checked before Canvas drawing.
- Unit-information `0x403`, `0x404` and `1/2` controls now use the native
  `80x24` / `90x24` button rectangles. Previous/next clamp at the friendly-unit
  list boundaries and preserve the selected child-dialog page while refreshing
  the record; confirm closes the surface.
- Save/load dialogs use resources `337` and `338` with the native
  `474x261` client, `458x191` list and `100x26` cancel button. Slot labels now
  use the native D/S header layout read by `0x41A518`: byte 1 is level, byte 2
  selects the description form, byte 4 is the map id, D bytes `5..0x1A` are the
  title, D bytes `0x1B..0x34` are the battle name, and S byte 2 is the turn.
  Current browser saves take precedence, with captured native save headers as
  fallback.
  `0x46EFDC` selects load resource `0x151` for mode 0 and save resource
  `0x152` for other modes, writing `0x100000D` to controller `+0x44`. Canvas
  rows use the resource prompt and the native three-column ListView layout.
  `0x41A995` formats `SV%02dD/E/S.E5S`; `0x41AA4D` paints `No.%2d`,
  `Lv.%2d`/`--` and the description selected by `0x41A518`: mode 3 appends
  `(第%2d回合)`, mode 4 appends `战斗结束`, and version zero uses
  `未使用保存进度`. The previous Web-only title, alternating rows and
  “已保存/空” cells have been removed.
- Environment settings use the original `KANKYOU` template at `326x411`
  client, including native checkbox/radio positions and text. The five
  checkboxes map to common-record bits `0x2000/0x1000/0x4000/0x8000/0x0800`;
  message-speed controls `1035/1043/1033` and movement-speed controls
  `1034/1044/1040` retain separate native radio groups. Native speed values
  are `0=fast`, `1=normal`, and `2=slow`, matching the `0x48B4F8` and
  `0x48B508` control arrays. Canvas pointer hits toggle the original controls;
  `0x41B92D` re-reads the groups and writes the flags and speed bytes through
  `applyNativeSettings`, while cancel leaves the record unchanged. The
  previous visible HTML form is no longer part of the normal presentation
  path. Dialog-pattern control `1488` is a five-item ComboBox populated by
  `0x41C3B0 -> 0x40AF14` with `花色１..４/无`; selection persists to the
  native `0x492E20` byte. Its `0x40AF77` resource reload is represented by the
  native byte write in the browser port.
- Story dialogue is now rendered into the battle canvas at the recovered
  `(0,360,640,80)` overlay mapping; HTML remains only as the transparent input
  and choice-hit surface.
- Party setup uses dialog resource `236`, its `798x568` client and `816x615`
  window geometry, and the native `0x214`-byte controller object. The
  `0x45C119` initialization, `0x45D2BD/0x45D305` index lookup,
  `0x45D350/0x45D37A` cell placement, `0x45C57A/0x45C614` hit tests,
  `0x45C052/0x45CAE9` hover/click state, `0x45D85D` add/remove compaction,
  and the integer `0x45C0EE` confirmation threshold are shared by session and
  Canvas input. The native selected identities are read through
  `0x45F790/0x45F830`. Control update `0x45C085` preserves the clicked
  `0xFF` sentinel and threshold gate, while `0x45C528` commits a nonzero
  dialog handle and conditionally enables control `1`; only the Win32
  `EnableWindow` sink remains host-owned.
- Party-setup dialog procedure `0x45E87D` is now registered as a typed native
  translation. It preserves the `WM_INITDIALOG`, `WM_COMMAND`,
  `WM_CTLCOLOR*`, `WM_DRAWITEM`, `WM_SETTINGCHANGE`, temporary-surface and
  refresh branch order, including control `1` confirm, control `2` cancellation
  and the `0x45C085/0x45D7F4/0x45F0E0/0x4768C0` cleanup call sequence.
  Window creation, painting and dialog termination remain host adapters.
- Party-setup bar dispatch `0x45D42E` fixes all eight control mappings.
  `0x560/0x564/0x565/0x566/0x567/0x568/0x569/0x56A` select state offsets
  `0x114/0x134/0x154/0x174/0x194/0x1B4/0x1D4/0x1F4` and painter modes
  `1/3/5/6/6/6/6/6`. The GDI bar painter remains a host rendering sink.
- Candidate refresh `0x45D217` and selected-slot refresh `0x45CE20` now
  execute their native candidate-count loops and surface transitions. Count
  text `0x45DAA5` writes control `0x56C` through the captured `0x48E460`
  format and `0x40FAA0` formatter.
- Selected-slot redraw `0x45CD34` now uses the registered `0x45D3F4/0x45D415`
  coordinates, selects surface `8`, writes the candidate cache under pattern
  `0`, overlays the selected-state entry under pattern `4`, and restores
  surface pattern `0` in native order.
- Party-setup candidate cells now follow `0x45C119/0x45CE6D`: `0x406947`
  selects a `UNIT_MOV.E5` bank, the first `48x48` frame is rendered, and
  entries below the required count are darkened through `0x430480` with
  amount 6. Selected slots render `U_SELECT.E5` entries 0-2 for the optional,
  threshold and required states. Collected identities are written through the
  `0x41856A` tail to `0x48B350`, with `0xffff` termination; cancel writes the
  empty result.
- Party-setup details now use resource-`236` controls directly instead of a
  hand-positioned stat panel. `0x45C697` supplies name/class/level, the five
  visible attributes and the HP/MP/Exp/combat bars;
  `0x45D2BD/0x45D305` remain the selected-record lookup. The native bar
  maxima are `500/250/100/400` and movement uses the class movement table.
- Party-setup Count now uses the original GBK format bytes at `0x48E460`
  through the ported `0x40E56B/0x40FAA0` formatter. This covers native
  `%C/%D/%U/%S`, width, precision, left alignment and zero padding.
- Party-setup selected candidates use the registered `0x42FD5A` blend with the
  recovered `0x43030E` arguments against the white candidate backing. Browser
  pointer movement now calls the registered `0x45CAE9` hover update, including
  candidate redraw and detail refresh, and `0x45D7AF` restoration on leave.
  Selection toggles preserve the native sound commands (`0x0F` for add and
  `1` for remove) through the browser audio host.
  The separate native `+0x104` name-window materialization remains a host
  boundary, so full pixel parity for that surface is not claimed.
- Save confirmation now uses original dialog resource `340` and is rendered
  entirely in the battle canvas. The native path is `0x474B0F -> 0x46F982 ->
  0x46D098(resource 0x154)`. Callers at `0x41AD06` and `0x41B16A` format
  `进度No.%2d: %s，\n可以读取吗？` from `0x48B590` and
  `进度No.%2d: %s，\n可以保存吗？` from `0x48B5CC`; the window title is
  `读取` from `0x48B5B0` or `保存` from `0x48B5EC`. Resource control `6`
  is `是`, control `7` is `否`, control `0x534` is the message static, and
  control `65535` is the original `RT_GROUP_ICON 137` image.
- `0x46F335` is ported for dialog sizing: it measures the native 9-point
  SimSun lines, adjusts control `0x534`, grows the window by the excess text
  width/height, sorts buttons by x, redistributes them across the new client
  width, and preserves the native default-button focus bit. GDI font creation,
  child-window enumeration and common-control theming remain explicit host
  adapters in `src/native/functions/confirmDialog.ts`.
- Numeric UI text now uses the original `0x30..0x39` branch of `0x40F548`:
  ten `8x16` row masks exported from `0x48B2A8` are cached and drawn by the
  Canvas text helper. Non-digit glyphs use the captured
  `data/mappings/native-gdi-glyphs.json` fixture generated by replaying the
  original `0x47CB16` font and `0x47E79B/0x47E6B9` GDI/DIB extraction:
  `CreateFontA(-16, 8, charset 0x86, "宋体")`, a `32x16` one-bit DIB, and the
  native bottom-up row copy. The fixture contains all 256 single-byte masks and
  23,940 CP936 two-byte masks and records executable SHA-256
  `199b1b67cf966ead46c49b430b9aab84bdc7d4f0e8dfa8e0ebeec5da280b01e0`.
  Browser text is encoded back to CP936 bytes before entering `0x40EDC0`, so
  the host no longer substitutes Canvas font rasterization.
- The text state object behind `0x40EB54..0x40EDC0` is ported for horizontal
  wrapping, vertical clamping, CR/LF, DBCS accumulation, ESC sub-states,
  foreground/secondary colors, shadow selector, line origin and native cursor
  advances. The Canvas text helper now feeds all strings through this state
  machine; palette commits and glyph generation remain host sinks.
- NUL-terminated output entry points `0x40F9CF`, `0x40FA1A` and `0x40FA39`
  now share the same state parser. The centered entry uses the native byte
  length (`0x47FC5A`) before setting the horizontal origin, including native
  nested presentation begin/end ordering.
