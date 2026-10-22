# Native terrain edge blend

`0x430A76` expands each source terrain index into four output indices. The
destination layout for source `(x,y)` is:

| Output | Offset |
|---|---:|
| top-left | `y*w*4 + x*2` |
| top-right | `y*w*4 + x*2 + 1` |
| bottom-left | `y*w*4 + w*2 + x*2` |
| bottom-right | `y*w*4 + w*2 + x*2 + 1` |

The source cell is first copied to all four outputs. A horizontal nonzero
neighbour blends the right half, a vertical nonzero neighbour blends the
bottom half, and a diagonal correction compares top-left, top-right and
bottom-left. The diagonal blend uses the already written output indices, not
the original source values.

The second pass handles zero terrain cells. It blends against left/right and
above/below neighbours only when those native conditions are true.

## Color mapping

`DAT_00497770` provides three palette bytes for each terrain index. Each pair
is averaged independently, truncated, and clamped to `0x0F`. The result selects
`DAT_004B1B28` with:

```text
channel0 * 0x100 + channel1 * 0x10 + channel2
```

The browser port receives those two captured tables through
`NativeTerrainBlendTables`. It does not choose terrain neighbours, output
layout, blend order or clamp rules.

Tests cover vertical blending followed by diagonal correction, the native
four-pixel layout for multiple cells, and the zero-cell branch.
