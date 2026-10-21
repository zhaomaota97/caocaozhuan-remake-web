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

`0x47257E` now has a direct browser host port. It invalidates and updates the
target window first, then performs the same pair for `HexMapName`,
`HexTurnName`, and `SmallMap` when the target is the main battle window.

The canvas renders the map name, persistent turn name, and phase notice from
those recovered rectangles. Phase text is sourced from the session side:
我方回合, 友军回合, or 敌军回合. The prior HTML phase banner is no longer used
for battle phase presentation.

Weather and small-map origins are not present in the current fixtures, so only
their recovered dimensions are recorded. Their placement remains an explicit
unsupported boundary rather than an estimated coordinate.
