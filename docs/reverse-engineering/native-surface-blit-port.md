# Native indexed surface blit

The common surface blit path is now ported through `0x47E09B` and its row
operations:

| Address | Operation |
| --- | --- |
| `0x47F649` | opaque row copy |
| `0x47F677` | destination AND source |
| `0x47F6B7` | destination OR source |
| `0x47F6F7` | XOR, masking destination to four bits outside mode 7 |
| `0x47F740` | nonzero-transparent copy |
| `0x47F905` | packed four-bit source expansion |
| `0x47F5F9` | mode-dependent surface clear (`0` in mode 7, otherwise `0x10`) |
| `0x402221` | per-slot surface read through `0x47E251` |
| `0x47F794` | surface-to-buffer strided row copy |
| `0x47F8AC` | indexed surface to packed four-bit output |
| `0x47DD8F` | repeated 8-pixel pattern rectangle fill |
| `0x45CCA0` | eight-column grid tile draw through surface 8 |
| `0x47DC50` | direct primary/secondary rectangle fill |
| `0x47D723` | 16-bit primary/secondary dither selection |
| `0x47F61D` | repeated color-bar fill |
| `0x47D77B` | horizontal dithered line |
| `0x47D89B` | vertical dithered line |
| `0x47DF7B` | clipped four-edge dithered border |
| `0x47E382` | clipped one-bit masked sprite blit |
| `0x47E621` | contiguous one-bit mask expansion |
| `0x47F7C2` | two-color mask expansion with destination stride |
| `0x47F83B` | nonzero-transparent mask expansion with destination stride |
| `0x47D281` | surface-origin clip rectangle update |
| `0x451913` | battle-layer clip/ink/blit wrapper |

`0x47E09B` applies the current surface origin, intersects the requested
rectangle with the native clip rectangle, expands packed pixels only when the
render mode is not `7`, selects operation values `0/5`, `1`, `2`, `3`, `4` in
the original order, and emits one dirty rectangle through `0x47C883`.

The browser host provides only the indexed surface byte array, its row address
conversion and the final dirty-rectangle sink. No host code chooses clipping,
pixel visibility, row stride or blend operation.

Tests cover packed expansion, all five row operations, source strides distinct
from destination strides, clipping and one-shot flush behavior. The original
`GlobalAlloc`/`GlobalLock` lifetime remains a host allocation boundary; failure
of a browser allocation is reported instead of being converted into a silent
successful blit.

The reverse direction is ported through `0x47E251`. It applies the same
surface origin and clip rectangle, then uses `0x47F794` directly for modes
`4+`, or copies into a temporary indexed surface and calls `0x47F8AC` for
modes below `4`. The original allocates the temporary surface without clearing
it; the browser boundary currently supplies zeroes outside a clipped region.
That uninitialized-memory difference is explicit and the function remains
marked partial until a native capture confirms the reachable bytes.

`0x4611FA` preserves the small-map border order: top, bottom, left, right.
Mode zero uses the indexed copy primitive and then draws the inner rectangle;
other modes use the indexed blit primitive. Draw parameters change from
`(0,0x12,0)` to `(0,0x1F,0)` around the surface guard.

`0x47DD8F` now writes the battle header's indexed pixels itself. It repeats
the pattern row by output row modulo the loaded row count, applies the current
draw value per pixel, honors the current surface stride and emits the clipped
dirty rectangle. The Canvas host only translates the resulting indices
`0x27..0x2C` and `0x3A..0x3F` to the captured display colors.

The direct no-pattern branch is also ported. `0x47DC50` performs operation
`0/4` with the primary draw parameter, operation `5` with the secondary value,
and operations `1/2/3` as XOR/AND/OR. Outside mode `7`, XOR results are
normalized to `(value & 0x0f) | 0x10`. `0x47D723` builds the native sixteen-bit
dither bar used by the border branch, and `0x47F61D` performs the corresponding
strided color fill.

Operation `1` of `0x47DBC3` now dispatches through `0x47D723` and
`0x47DF7B`. The border function intersects the original rectangle with the
native clip region, draws top, left, bottom and right edges in that order, and
flushes each surviving edge separately. Dither indices restart at zero for each
line, matching the shared `0x47D77B/47D89B` loops.

Masked sprites use `0x47E382`. Its fully contained operation `0/5` and `4`
branches expand directly through `0x47F7C2` and `0x47F83B`; clipped and other
operations expand through `0x47E621`, apply the clipped source offset and then
use the existing `0x47F649..0x47F740` row operations. Operation `5` maps the
secondary parameter to foreground and primary to background, while operation
`4` uses primary foreground with a zero background.

The shared battle-layer wrapper `0x451913` chooses top `0x28` for the normal
view and `0x38` for the alternate view. It calls `0x47D281` to add the surface
origin and clamp the clip, sets ink, performs `0x47E09B`, then restores ink to
zero. `0x47D281` clamps each inclusive edge against the current native surface
dimensions.

## Animation layer wrappers

`0x443AED` now updates draw parameters `(4,0x12,0)`, submits the optional
`0x270x0x80` background at view `(+0x78,+0x80-0x10)`, and then submits the
record layer. Record byte `+0x0C == 0xFF` suppresses the second blit.
Dimensions other than `0x60` subtract the native 16-pixel margin from both
record `+0x20` and the view top. The allocation choice remains exactly
`0x24000` for the background, `0x1C000` for record type `1`, and `0x20000`
otherwise.

`0x443C1D` clamps the screen x-coordinate to view `+0x78/+0x7C`, writes the
source width to record `+0x24`, allocates the type-specific scratch buffer,
copies `0x4000` bytes through `0x47FCFD`, sets draw parameters, and then
submits the original source through `0x47E09B`.

Both wrappers leave allocation and the final indexed surface in the host, but
the host cannot alter layer order, clipping, dimensions, draw parameters or
record writes.
