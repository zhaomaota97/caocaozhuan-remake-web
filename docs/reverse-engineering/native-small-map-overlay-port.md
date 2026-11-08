# Native small-map overlays

`0x44A436` walks all 115 actor records and only draws records whose status
class at `+0x0C` equals 2. Actor tile coordinates `+0x06/+0x07` are multiplied
by the six-pixel minimap cell size.

Affiliation `+0x05` selects the native palette index:

| Value | Index |
| ---: | ---: |
| `0` | `0x2A` |
| `1` | `0xAD` |
| `2`, `3`, invalid | `0xAC` |

Each token is a five-by-five inclusive rectangle. For palette `0x2A` only,
actor byte `+0x0D` having both bits 2 and 4 adds the three-by-three inclusive
palette-`0x2E` marker. The function restores draw color `0x1F` after traversal.

The browser now derives affiliation from the native unit side and
`statusFlags` from actor byte `+0x0D`; fixed red/blue colors and the previous
4x4/2x2 rectangles are removed.

The 3-pixel black frame belongs to the separate small-map window, not the
120x120 client surface. Canvas no longer draws a second inner border or
expands the content surface to 126x126. The browser outer window is
`126x144`, matching the native client plus frame/caption metrics.

`0x44A6DB` maps camera fields `+0x04/+0x08` and active view dimensions
`+0x14/+0x18` into the same six-pixel minimap coordinate system. Its viewport
rectangle is inclusive; a previous rectangle is erased before the current one
is committed when the previous visible flag is set.

`0x44A971` initializes the separate small-map window. It derives the client
extent from `SPI_GETWORKAREA` after subtracting menu and caption metrics,
docks the popup at the main client's right edge, computes its resource size as
`(mapPixel - 1) * 6 / 0x30`, clamps it against the work area, adds the native
text-metric height when needed, and loads the `SMLMAP.E5` entry selected by the
map index.

The native drag controller is registered on the same state layout:

- `0x460D59` clears drag/start/current fields, copies the CPane selection and
  bound rectangles from `+0x50C/+0x508`, derives their extents, samples origin
  bytes `+0x508/+0x509`, and expands viewport cells through `*6/0x30`;
- `0x461C20` sets drag-object dword `+0x04` to one before invoking
  `0x460D59`;
- `0x460CB1` always resets first, checks the low/high-word pointer coordinates
  against all four bounds, captures on success and resets again on rejection;
- `0x460EC2` applies six-pixel cell snapping, clamps both edges, erases/draws
  the old and new frames, resets on an out-of-bounds point and releases
  capture;
- `0x461157` commits the selection through `CPane::SetBorders (0x44A842)`,
  updates view dwords `+0x04/+0x08`, resets the drag and refreshes.

`0x4607FF` closes the twenty-one small-map child windows in slot order:
slot 2 receives `WM_COMMAND 0x9CBD`; every other slot is hidden. The drag,
origin, frame and teardown sequences are covered by `small-map.test.ts`.
Canvas pointer capture now invokes `0x460CB1`, `0x460EC2` and `0x461157` for
small-map mouse dragging. The host maps the native six-pixel drag delta back to
battlefield camera pixels and clears capture even if drag-end validation
rejects the final point. A browser E2E on the larger S_06 map drags the
minimap and verifies both camera axes advance and the drag state terminates.
The close button and `Escape` now invoke the registered `0x4607FF` teardown
instead of directly changing the host visibility flag.

The parent `WM_SYSCOMMAND` ownership is reflected in the browser state. A
visible small map is hidden and marked suppressed by minimize; restore clears
the flag and shows it again. If the map was already hidden, minimize does not
set the suppression flag and restore leaves it hidden. A focused E2E covers
both state sequences and requires the DOM popup visibility to match
`nativeSmallMapState()`.

The startup tail of `0x44F053` tests common-configuration bit `0x8000` after
battle initialization. When set, it renders `0x44A88A`, shows the separate
small-map window, clears the four viewport bytes at the parent `+0x51C` and
runs `0x44A6DB`. The browser now applies the same startup visibility from the
native common record; the S_00 fixture resolves this bit to true and the
battle-shell E2E test requires the popup to be visible and outside the main
client before any toolbar command.

The parent `0x44A88A` is now ported as the common transaction around the
extracted `Smlmap.e5` bitmap. It selects drawing surface 3, sets render mode 7
and ink `0x12`, opens the nested layer, draws the scaled map, calls the unit
overlay, resets and calls the viewport update, then restores surface 9→3→0 and
activates the main window in native order. Canvas remains the bitmap and
surface sink. The exact palette, rectangle geometry and parent call order are
covered by `tests/unit/small-map.test.ts`.
