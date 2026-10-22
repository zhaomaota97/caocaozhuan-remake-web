# Native camera chain findings

## Confirmed call chain

- `0x455123` computes the actor-follow camera tile from caller-supplied source
  coordinates and the selected target slot's `+0x06/+0x07` coordinates, then
  calls `0x454CEF`. Its comparisons use the viewport width/height, not the
  current camera tile.
- `0x454CEF` performs discrete per-loop stepping toward the target. Each axis advances by `min(4, floor(abs(delta)/4)+1)` tiles and calls `0x454B7E`.
- `0x45503F` derives the viewport's half-size offset from record dwords
  `+0x14/+0x18`, clamps the target tile by the map dimensions, then delegates
  every intermediate step to `0x454CEF`. The Web port retains both the step list
  and the final camera dwords at record `+0x04/+0x08`.
- `0x454B7E(..., mode=0)` commits `scrollX = targetX * 0x30` and `scrollY = targetY * 0x30` and refreshes the viewport. It is not an easing function.
- `0x454B7E(..., mode=1)` additionally clamps against the native map dimensions and current viewport.

## Presentation callers

- Ordinary attack presentation `0x405744` passes the attacker record's
  two-byte geometry value and the selected target slot to `0x455123` after
  facing/damage presentation and before the optional dialogue dispatch.
- Automatic HP item path `0x41CCDF` and `0x41CE3D` also call `0x455123` before their presentation writeback.

## Porting boundary

The stepping algorithm and pixel unit (`0x30`, 48) are confirmed.
`0x00403360(record)` returns `record + 6`, so the ordinary attack caller's
source bytes are the attacker tile. The selected target slot is read by
`0x455123` through the `0x004B2C50 + slot*0x24` table. The camera follows this
pair rather than centering the target generically.

Movement has a separate camera rule in `0x44201B`: it requests one
`0x454B7E(..., mode=0)` scroll only when the next step crosses the north,
east, south or west viewport edge. `tests/fixtures/native-movement-camera.json`
captures 3,816/3,816 matching edge-scroll cases.

## Cell/client conversion

`0x44FA7E` converts a packed byte cell coordinate `(x,y)` to client pixels by
subtracting the camera dwords `+0x04/+0x08` divided by `0x30`, multiplying by
`0x30`, and adding the native 56-pixel top origin to Y. The result is signed
and is not byte-wrapped.

`0x44FA1F` performs the inverse camera-relative conversion. It writes the two
differences into one-byte fields, so values outside 0..255 wrap through the
low byte exactly as the native casts do. These functions are shared by battle,
strategy, AI and camera call sites. The Canvas tile-to-client helper now calls
`0x44FA7E` instead of maintaining a separate formula.
