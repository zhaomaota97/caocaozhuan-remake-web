# Native Unit Removal Modes

The browser port uses the original `0x441744 -> 0x4419B6` presentation split.

| Native mode | Control flow | Web use |
| --- | --- | --- |
| `0` | Two hidden/visible occupancy cycles, three ticks per half | Ordinary death/removal: `param1=0`, `param2=0`, non-zero unit id |
| `1` | Movement pose 6, four-tick hold, then twelve vertical `UNIT_SPC` shrink frames | Active retreat: `param1!=0`, reached through opcode 49 and `0x45A7B7` |
| `2` | Four 3-tick and six 1-tick flicker cycles, sixteen cumulative brighten frames, then sixteen indexed background-blend frames | Zero-HP/story retreat: the remaining `param1=0` branch, including `param2!=0` |

`0x45A7B7` is now registered as a partial execution wrapper. It preserves the
`0x456079` actor lookup, `0x442718` set of bit `0x80`, invocation of the
`0x441744` retirement controller with both parameters, `0x406690` clear of
bit `0x80`, and the `1`/`0xFFFFFFFF` return split. The `0x441744` body remains
partial until all of its resource, sound and actor-table side effects are
removed from the adapter.

Sound order is preserved from the original switch:

- mode 1: SE06, then SE17
- mode 2: SE22
- mode 0 entry: SE16 from `0x441744`

`0x42FD5A` indexed blending is ported in
`src/native/functions/palette.ts`. The Web host captures the current
battlefield colors beneath the actor, maps them to palette indices, runs the
native blend, and converts the result back through the raw `DAT_00497770`
`nativeScenePalette` and `nativePaletteLookup`. Indexed special/attack sprites
use the same raw B/R/G table and lookup. This corrects the earlier use of the
rotated `scenePalette`/`paletteLookup` pair in those indexed presentation paths.

The three outcomes are intentionally separate. Combat cleanup passes
`0x441744(0,0)`, active EEX retreat passes `param1=1`, and the opcode
83/zero-HP retreat path carries the second removal parameter.

The controlled scenario-entry probe must execute the terminal
`0x43FD34(actor,0)` call from `0x441744`; otherwise the retiring row retains
mirror bit `0x08` even though the original clears it. The corrected probe
closed the former S07 unit 174 and S27 unit 406 fixture differences.

The terminal actor-table pass in `0x441744` does not scan by faction. For each
of the 115 actor records it compares candidate `+0x08` against the retiring
actor's `+0x04`; when that byte matches, and the candidate's `+0x0E` mode is
`0`, or `4`, it writes candidate `+0x08 = 0xFF` through `0x443140` and mode
`+0x0E = 1` through `0x442669`. The scenario probe previously approximated
this as a same-side scan, which created false S17 differences. Both the probe
and Web retirement state now implement the pseudocode comparison and ordered
writes; `tests/unit/animation.test.ts` pins the match/non-match matrix.

The choice-3 S07/S27/S28 audit on 2026-11-04 found that an older `validated`
capture directory still contained the pre-fix final values: unit 174 slot 67
and unit 406 slot 40 had status `3` but mirror byte `+0x0D = 8`. A fresh run
with `tools/capture-native-scenario-entry.py --choice-sequence 3,3,3,3`
records the exact write order and ends with `+0x0D = 0` for all three rows.
For S07 slot 67 the trace is `8 -> 0x88` while `0x45A7B7` owns the row,
`0x88 -> 0x80` at `0x43FD34(this,0)`, then `0x80 -> 0` when the wrapper clears
its temporary retirement bit. S27/S28 slot 40 follow the same final order.
The complete choice-3 matrix was then recaptured from all `57` scenarios with
this probe version into `analysis/native-scenario-entry-choice3-20261104`.
The Web comparison is `analysis/scenario-entry-parity-1793764387869.json`:
all `57` scenarios pass with zero differences. The obsolete capture directory
must not be used as a current oracle.
