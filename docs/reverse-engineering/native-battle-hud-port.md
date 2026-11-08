# Native battle HUD port

The battle surface registration path is `0x45F8CE`. Its `0x4867F0` child
window table contains 21 entries; this port retains that count and the
recovered control sizes instead of treating the HUD as a free-form overlay.

| Control | Recovered geometry |
| --- | --- |
| `HexMapName` | `(32,34,160,17)` |
| Header `HexTurnName` | `(240,34,176,17)` |
| Notice `HexTurnName` | `(0,0,436,100)` |
| `Weather` | `216x50` |
| `SmallMap` | `288x240` |

The compact header's `Weather` control uses the wrapper at `(406,1)`, but its
`216x50` client starts at `(+1,+3)`. The one-pixel inset is enclosed by the
native white/`#f0f0f0`/`#a0a0a0` client edge, making the complete visible
region `218x54`. `0x44A2FC` selects one of four `WEATHER.E5` frames and
`0x47E09B` copies its indexed pixels through the active `Spalet` scene palette;
the B/R/G nibbles are expanded and reordered before drawing. The Web host now
uses the same palette and client inset. The checked native/Web weather fixture
is RGB-exact at all 11772 pixels.

`0x45F8CE` is ported as an executable creation controller: it performs the 17
window-class registrations in native order, traverses all 21 controls, sizes
each created host surface, and runs the native failure cleanup path. The
browser battle canvas invokes this controller during construction.

The 21-entry table contains the pre-parenting control rectangles. Normal
startup then runs the distinct full-toolbar path
`0x476894 -> 0x476203 -> 0x475D21`, not the compact `0x475D21` sibling created
by `0x476063`. `0x475D21` loads bitmap resource `106` and the ten-entry
TBBUTTON table at `0x48E9B0`. Its child-control coordinates resolve to these
screen surfaces after the toolbar client origin is applied:

| Runtime surface | Client geometry | Evidence |
| --- | --- | --- |
| Map name | `(271,5,160,17)` | child `(0x10E,2)`, `0x468900..0x0C` |
| Turn/location name | `(448,5,176,17)` | child `(0x1BF,2)`, `0x468910..0x1C` |
| Progress bar | `(343,28,199,8)` | child `(0x156,0x19,200,8)` |
| Left indicator | `(322,24,16,16)` | resource `350`, child `(0x142,0x16)` |
| Right indicator | `(546,24,16,16)` | resource `351`, child `(0x222,0x16)` |

The top toolbar is client height `40`. The battle view's client origin is
`0x38`: `0x454003` subtracts `0x4B4250 + 0x40 == 0x38` from the pointer Y and
`0x44FA7E` uses the same origin for cell projection. The `0x28` displacement
inside `0x427A94` is relative to its private 640x400 surface and is not a
client-map origin. `0x450036` also anchors its 4x3 frame at `0x38`; using
`0x28` shifts the map, terrain overlays, range cursor, unit sprites and target
panel together by 16 pixels.

Campaign/story scene mode 2 is a separate presentation surface: its native
client origin is `0x28`, and the 640x400 MMAP scene fills a non-maximized
`640x440` client below the 40-pixel full toolbar. The Web host now selects
`0x28` while `campaignMap` is active and retains `0x38` for the battle range
view. The maximized battle client additionally reserves the final eight rows,
giving the captured `968x832 -> 968x768` battlefield. Keeping `0x38` for the
slot-9 campaign scene shifted the complete map and all PMAPOBJ actors down by
16 pixels and produced `166,535` scene differences. After separating the two
origins, the native/Web `640x350` scene crop is `0/224,000` differing pixels
and all four floating command buttons remain exact. The full campaign-save
branch E2E guards this transition.

The two native toolbar owners are stateful alternatives, not interchangeable
versions of one strip:

- campaign/story and presentation frames use the full `0x475D21` toolbar:
  eight visible commands, `160/176` header clients and the `200x8` progress
  surface;
- the battle input frame uses the compact `0x476063` toolbar: twelve visible
  commands, `(32,34,160,17)` / `(240,34,128,17)` header clients and the
  `216x50` weather surface.

The toolbar owner and the map-title owner have separate native lifecycles.
Direct `S_NN` scenario checkpoints expose the compact toolbar after their EEX
opening has completed, even when the campaign-only `battleStarted` flag is not
set. Campaign R_01 remains on the full story toolbar while its story header is
active; the `nativeCampaignBattlePrepared && runtime mode 3` transition then
sets `battleStarted=true` and enters compact battle presentation.

The IMSG battle-name table uses the S-file number directly: S_00 is Yingchuan,
S_01 is Sishuiguan, through S_57. The S_01 opening fixture has a pixel-exact
Sishuiguan header, so the previous zero-based remap is rejected.

### R_00 new-game story header

The fresh-game capture `analysis/live-startup-20261028-235656/window-50-2.png`
keeps the native toolbar icons and simple progress surface visible during the
R_00 story, but leaves the battle map-name and turn-name text blank. Before
`S_00 @ 0x1800`, there is no active battlefield header to format.

Web previously treated the pre-battle story surface as a battle HUD only when
another campaign program was pending. During the first R_00 dialogue it drew
the placeholders `剧情阶段` and `回合数 1/20`. The corrected lifecycle now:

- includes `newGameStoryPhase` in `nativeHudShouldShow()`, preserving the
  toolbar and progress surface;
- draws battle header text only when `hudBattlefieldActive` is true or the
  native story header has been explicitly written through opcodes 23/24;
- keeps the header blank through R_00 while the toolbar remains visible.
- keeps the `646x489` startup/story window geometry through R_00 and switches
  back to battle geometry only when opcode 39 mode 3 commits the battlefield.

`tests/e2e/native-new-game-hud.spec.ts` starts a real new game from resource
193 control `1027`, waits for the first native dialogue, and requires
`startupVisible=false`, `storyHeaderLabels=false`, `battlefieldActive=false`,
`textVisible=false`, `active=true`, and the `646x489` window frame.

The 17 registration functions are also registered individually at their native
addresses. Their `style`, `WndProc`, class name, cursor/icon resources and
background brush are retained. The browser host uses the registrations as
surface metadata rather than Win32 window handles.

All 17 registered window procedures are independently ported. Fourteen use the
native `WM_COMMAND`/generic-dispatch split. `0x4603C1` retains the SmallMap
mouse/refresh branches, while `0x45F201` and `0x45F427` retain ButaiSlct and
GoButaiSlct capture, hover, selection and release state transitions. Window
handles, capture queries and message delivery remain host dependencies.

`0x47257E` now has a direct browser host port. It invalidates and updates the
target window first, then performs the same pair for `HexMapName`,
`HexTurnName`, and `SmallMap` when the target is the main battle window.

The canvas renders the map name and persistent turn name from those recovered
rectangles. `0x4337F4` and `0x433BC8` do not themselves open a phase window;
the side transition is owned by `0x44AC28`. That controller installs the
alternating hatch at view `+0x6D` (palette `0x2D` for the friendly phase and
`0x3F` for the enemy phase), reveals one 48-pixel column per message pump,
paints the native scaled phase and turn labels, waits 10 native ticks, then
waits 20 ticks for the turn label, refreshes the minimap through `0x44A88A`,
turns off the hatch and redraws the columns in reverse.

The Web host executes that same transaction asynchronously. Canvas draws the
alternating hatch, clips both hatch and text to the revealed columns, and uses
the native palette entries and label bytes. A fixed-seed E2E checks the three
initial transactions and their colors: friendly `0x2D`, enemy `0x3F`, then
friendly `0x2D`; it also verifies left-to-right versus right-to-left column
order, native wait deadlines, and the reverse-erasure boundary. The old HTML
phase banner is not used.

The large phase/turn labels do not use browser text layout. `0x41E9B4` creates
`CreateFontA(-48/64,24/32,weight 700,charset 0x86,宋体)`, renders the text
through GDI and converts the result into a one-bit mask. The exporter now
records those exact 48/48 and 64/64 glyph cells in
`native-battle-phase-glyphs-48.json` and `native-battle-phase-glyphs-64.json`;
the browser composes the masks by native single/double-byte advances and draws
the three palette-colored offsets through `fillRect`.

The two header surfaces use the `0x1B4C0` MARK.E5 pattern and the native
`#F0F0F0` text ink without an extra browser shadow. The numeric `0x47631D`
turn label is not reused for story locations. EEX opcodes 24 and 23 route to
`0x40BB48 -> 0x47650F` and `0x40BB78 -> 0x476612`, writing the left and right
surface respectively. Their capture fixtures are
`analysis/live-startup-20261027-120546/window-65-2.png` and
`test-results/native-story-slot2-web-640x440.png`.

The complete 21-entry control order and rectangles are recorded in
`src/native/functions/battleHud.ts`, sourced from class pointers at
`0x48E4C8` and records at `0x4867F0` in `Ekd5.exe`. This confirms `SmallMap`
at `(0,0,288,240)` and `Weather` at `(0,0,216,50)`. The 21st `HexTurnName`
entry is the native `1x1` control at `(0,0)`.

## Native minimap

Every `SMLMAP.E5` entry is now exported with the matching battlefield palette.
The minimap dimensions follow the selected map's complete pixel dimensions
divided by eight, rather than sharing one fixed viewport size:

| Map | Battlefield | Native minimap |
| ---: | --- | --- |
| `0` | `960x960` | `120x120` |
| `31` | `960x1536` | `120x192` |
| `45` | `1920x1152` | `240x144` |
| `56` | `1920x1920` | `240x240` |

Application command `108` toggles the `SmallMap` surface. Drawing follows
`0x44A971` for the native resource, `0x44A436` for the 4x4 unit markers and
`0x44A6DB` for the visible-camera rectangle. The captured maximized S_00
client is `968x832`, so the live viewport below the `56`-pixel toolbar spans
the map width minus the native side border. The earlier `0x270x0x180`
rectangle remains the initial view allocation used before the maximized
client is applied.

`0x44A971` computes the popup client from the selected map and places it at
the main window's right edge (`ClientToScreen(main, x, 0)`). It is not drawn
inside the `640x440` main client. The Web host now uses a separate titled
minimap surface to the right of the battle canvas; toggling it does not resize
or move the main battle window.

Regenerate all 58 resources with `npm run export:minimaps`. The manifests are
`data/mappings/native-minimaps.json` and `data/mappings/map-palettes.json`.

## Toolbar information first frame

Shared toolbar information dialogs use the same atomic presentation rule.
Treasure and item image-list resources are fetched before
`nativeToolbarDialogState` or the Canvas dialog becomes visible. A held-image
E2E verifies item-overview resource `325` has no visible state while a native
item icon is pending, then opens only after the icon is available. This is a
host resource-loading boundary; native template geometry and controller state
are unchanged.
