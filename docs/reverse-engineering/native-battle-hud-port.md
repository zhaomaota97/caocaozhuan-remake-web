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

`0x45F8CE` is ported as an executable creation controller: it performs the 17
window-class registrations in native order, traverses all 21 controls, sizes
each created host surface, and runs the native failure cleanup path. The
browser battle canvas invokes this controller during construction.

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

The canvas renders the map name, persistent turn name, and phase notice from
those recovered rectangles. Phase text is sourced from the session side:
我方回合, 友军回合, or 敌军回合. The prior HTML phase banner is no longer used
for battle phase presentation.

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

Toolbar command `108` toggles the `SmallMap` surface. Drawing follows
`0x44A971` for the native resource, `0x44A436` for the 4x4 unit markers and
`0x44A6DB` for the visible-camera rectangle. The battlefield viewport itself is
still the native `0x44D092 -> 0x451AB5(0, 0x38, 0x270, 0x180)` surface;
different map dimensions change scrolling and minimap size, not that viewport
constant.

Regenerate all 58 resources with `npm run export:minimaps`. The manifests are
`data/mappings/native-minimaps.json` and `data/mappings/map-palettes.json`.
