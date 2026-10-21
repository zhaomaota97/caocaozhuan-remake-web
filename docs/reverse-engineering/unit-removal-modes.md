# Native Unit Removal Modes

The browser port uses the original `0x441744 -> 0x4419B6` presentation split.

| Native mode | Control flow | Web use |
| --- | --- | --- |
| `0` | Two hidden/visible occupancy cycles, three ticks per half | Party-side cleanup branch selected by `0x441744(param1=0)` |
| `1` | Movement pose 6, four-tick hold, then twelve vertical `UNIT_SPC` shrink frames | Retreat/withdraw branch selected by `0x441744(param1=1)` through `0x45A7B7` |
| `2` | Four 3-tick and six 1-tick flicker cycles, sixteen cumulative brighten frames, then sixteen indexed background-blend frames | Zero-HP battle cleanup selected by `0x441744(param1=0)` |

Sound order is preserved from the original switch:

- mode 1: SE06, then SE17
- mode 2: SE22
- mode 0 entry: SE16 from `0x441744`

`0x42FD5A` indexed blending is ported in
`src/native/functions/palette.ts`. The Web host captures the current
battlefield colors beneath the actor, maps them to palette indices, runs the
native blend, and converts the result back through the scene `Spalet`.

This replaces the earlier temporary assumption that permanent removal was
the retreat animation. Ordinary combat death now uses mode 2; mode 1 remains
reserved for retreat.
