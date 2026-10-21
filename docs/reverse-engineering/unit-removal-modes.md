# Native Unit Removal Modes

The browser port uses the original `0x441744 -> 0x4419B6` presentation split.

| Native mode | Control flow | Web use |
| --- | --- | --- |
| `0` | Two hidden/visible occupancy cycles, three ticks per half | Ordinary death/removal: `param1=0`, `param2=0`, non-zero unit id |
| `1` | Movement pose 6, four-tick hold, then twelve vertical `UNIT_SPC` shrink frames | Active retreat: `param1!=0`, reached through opcode 49 and `0x45A7B7` |
| `2` | Four 3-tick and six 1-tick flicker cycles, sixteen cumulative brighten frames, then sixteen indexed background-blend frames | Zero-HP/story retreat: the remaining `param1=0` branch, including `param2!=0` |

Sound order is preserved from the original switch:

- mode 1: SE06, then SE17
- mode 2: SE22
- mode 0 entry: SE16 from `0x441744`

`0x42FD5A` indexed blending is ported in
`src/native/functions/palette.ts`. The Web host captures the current
battlefield colors beneath the actor, maps them to palette indices, runs the
native blend, and converts the result back through the scene `Spalet`.

The three outcomes are intentionally separate. Combat cleanup passes
`0x441744(0,0)`, active EEX retreat passes `param1=1`, and the opcode
83/zero-HP retreat path carries the second removal parameter.
