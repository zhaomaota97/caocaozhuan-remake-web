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
The Web renderer now calls the registered `0x452744` selector for all state
markers, the selected/hovered-unit cursor, and the `0x45218F` attack overlay.
The phase masks and all four resource-base branches are covered by unit tests;
unknown marker kinds remain a no-draw branch, matching the original switch.

The movement/attack range renderer now also consumes the native battlefield
view state. `0x451AB5` initializes the same dimensions, camera origin, pending
flags and sentinel fields as the original; the existing `0x451A4F/0x451A60`
getters expose its client origin; `0x451CEA` builds the alternating 48x48
overlay mask; `0x453B6D` gates each range cell using the native `+0x50` enable
flag and unsigned `+0x44..+0x47` viewport rectangle. `0x453A40` clears the
`0x640` cursor layer and marks the selected actor's native cell when the slot
is not `0xFF`. Boundary tests cover all four new functions.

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

Unit selection keeps the native movement and attack layers separate. `0x438308`
writes per-cell movement costs into `0x12C0`; `0x43F8BE` supplies the actor's
equipment-adjusted attack shape to `0x4539DC`, which writes the `0x4AF4A8`
cursor mask. The browser renders the movement layer with the `0x3C/0x5A`
hatches and draws the attack cursor with Mark `0x0CC0`.

Range layer selection is now driven directly by the `0x45218F` port. In the
movement-enabled branch the native order is movement hatch followed by attack
Mark, while the no-movement/strategy branch uses the `0x28` alternating hatch.
The renderer no longer decides layer presence or ordering independently.

The geometry is actor-specific rather than faction-specific: movement budget,
movement type, terrain cost, class range and equipped items all come from that
actor. Normal manual selection uses the `0x5A` movement hatch; actor byte
`+0x0E == 7` and the AI turn controller use `0x3C`. In the current scene
palette those indices decode to dark blue and dark red respectively, so the
manual movement range must not use the red hatch. The palette decision is
derived from the movement-controller state consumed by `0x45218F`, not from
the character record's class byte. Allied and enemy AI turns still show each
acting unit's own movement and attack ranges before the action runs.

Scene palette channels are four-bit values. The native palette upload at
`0x47E867` applies the surface shift of four, so browser RGBA expansion uses
`value * 16`, not a full-range `value * 17` rescale. Canvas range-hatch pixels
and the browser pixel assertion consume the same native expansion.

`0x43D538` writes control-object `+0x68 = 1` for the normal manual branch when
battle actor `+0x05 == 0` and `+0x0E != 7`. It writes `+0x64 = 1` for the
class-7/status branch; `0x433BC8` uses the same `+0x64` AI branch. `0x45218F`
then uses `0x5A` when `+0x68` is set, `0x3C` when `+0x64` is set, and `0x28`
only when both fields are zero. These fields and their precedence are now
preserved directly rather than reconstructed from a red/blue faction rule.

The S00 marker coordinates come from the native saved-unit-scene fixture, not
from visual approximation. They are rendered above the map/range layer and
below actors, matching `0x45218F`'s cell draw order.

`0x4544D3` is now used for battlefield hover updates. Camera fields are
converted to viewport-local cells, the result is written to `+0x54/+0x55`,
and zoom modes select the original 1x1, 3x3 or 5x5 refresh region.
