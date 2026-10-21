# Native window surface lifecycle

The graphics-surface lifecycle used by the root window procedure is now
function-addressable:

| Address | Behavior |
| --- | --- |
| `0x47CA88` | Register a surface, set initial dimensions and position host |
| `0x47CAE3` | Select a surface and lock its native base address |
| `0x47EE0D` | Resize with teardown/rebuild only after the native `-1` sentinel |
| `0x47D308` | Resolve top-down or bottom-up raster addresses |
| `0x47D340` | Initialize the surface and accumulate the full dirty rectangle |
| `0x47D689` | Intersect rectangles and test the clipped midpoint |

Per-surface handle, width, height, flip, base and raster addresses remain
explicit native state. Host callbacks only lock/allocate browser surfaces or
perform the final flush.
