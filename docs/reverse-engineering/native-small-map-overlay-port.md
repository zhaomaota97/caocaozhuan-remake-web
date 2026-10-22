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

`0x44A6DB` maps camera fields `+0x04/+0x08` and active view dimensions
`+0x14/+0x18` into the same six-pixel minimap coordinate system. Its viewport
rectangle is inclusive; a previous rectangle is erased before the current one
is committed when the previous visible flag is set.

The parent `0x44A88A` remains partial: Canvas supplies the already extracted
`Smlmap.e5` background and layer transaction, while the ported child functions
own the unit and viewport overlays. The exact native palette and rectangle
geometry are covered by `tests/unit/small-map.test.ts`.
