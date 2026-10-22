# Native party-setup layout port

`0x45EA9F` is the layout phase of the resource-236 party-setup dialog. It is
called from `0x45E87D` on `WM_INITDIALOG` before the candidate, selected-slot,
tab and detail refresh routines.

## Parent layout

The dialog client height is reduced by the portrait height, four pixels, the
selected-panel height and the count-label client height. The remaining height
is divided by two and used as the portrait's vertical origin. The portrait and
selected panels are horizontally centered over control `0x43F`.

| Element | Control | Native size |
| --- | ---: | --- |
| Portrait host | `0x43F` | `400x296` plus a two-pixel frame |
| Selected-slot host | `0x441` | `400x128` plus a two-pixel frame |
| Count label | `0x56C` | resource-236 client rectangle |
| Name window host | `0x434` | `58x84` plus a two-pixel frame |

The two image sizes are independently confirmed by `U_SELECT.E5`: entry 3 is
118,400 indexed pixels and entry 4 is 51,200. The name size is confirmed by
the resource-236 control rectangle and the centering arithmetic.

## Resource and drawing order

The native routine initializes one `U_SELECT.E5` read context and performs
these reads before closing it:

| Order | Entry | Role |
| ---: | ---: | --- |
| 1 | 3 | `400x296` portrait-area background |
| 2 | 4 | `400x128` selected-slot background |
| 3 | 0 | optional-candidate `50x50` tile |
| 4 | 1 | threshold-candidate `50x50` tile |
| 5 | 2 | required-candidate `50x50` tile |

Entries 0-2 are cached at stride `0xC80`. The selected background is drawn on
surface 8; candidate tiles use `(index % 8) * 50` and
`(index / 8) * 64 + 13`. The number of drawn slots is the object's native
`+0x10C` limit. A slot uses entry 2 below `+0x110`, entry 1 below
`floor(limit * 2 / 3)`, and entry 0 otherwise.

All drawing-surface allocation, pixel blits and Win32 parent/move/show calls
remain host sinks. Resource selection, indexes, dimensions, ordering, slot
classification and control geometry stay in the native function.

## Validation

`tests/unit/party-setup.test.ts` decodes the original `U_select.e5`, checks
the recovered entry output sizes, and verifies the portrait, count, selected
panel, five slot tiles, parent changes, final name-window position and resource
handle lifetime in native order.
