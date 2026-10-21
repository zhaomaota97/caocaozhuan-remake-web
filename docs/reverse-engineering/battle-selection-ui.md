# Native Battle Selection UI

The Web battle surface uses the original `Mark.e5` 48x48 overlays instead of
HTML-style rectangles.

| Resource offset | Role |
| --- | --- |
| `0x0CC0` | Red checker overlay |
| `0x15C0` | Green checker range-grid overlay |
| `0x1EC0` | White selected-cell cursor |
| `0x8BC0 + frame*0x900` | Four marker kind-0 frames, selected by `phase & 3` |
| `0xAFC0 + frame*0x900` | Two marker kind-1 frames, selected by `phase & 1` |
| `0x1B5E0 + frame*0x900` | Two marker kind-2 frames, selected by `phase & 1` |

The draw branches follow `0x452744`; grid-cell selection follows `0x451ECD`.
`public/assets/markers/native-markers.png` is a lossless indexed export using
the native map-31 palette with palette index zero converted to transparency.

Strategy selection uses the separate native range state from `0x4539DC` and
`0x452898`. `0x45533D` clears the `0x12C0` influence layer, fills it through
`0x436586`, then builds the `0x4AF4A8` cursor mask from the effect shape.
Opposing-target modes do not include the caster cell; same-side modes do.
The browser now feeds this native cursor mask directly to the selection
overlay instead of deriving a red/green colour from faction relation.

Strategy cells are rendered with the `0x451DBD` alternating-pixel hatch using
palette index `0x28`. They are not Mark resource frames selected by relation.
The red `0x0CC0` overlay belongs to the `0x45218F` influence/cursor branch and
must not be used as a generic strategy-range colour.

The S00 marker coordinates come from the native saved-unit-scene fixture, not
from visual approximation. They are rendered above the map/range layer and
below actors, matching `0x45218F`'s cell draw order.
