# Native battle selection scan

`0x44E851` is already registered as `nativeAiPhaseOrder`. Its existing
subset mode is retained for callers that request one phase; passing the native
selection `state` and host to its optional `control` argument executes the
complete two-pass controller below.

| Pass | Slot range | Initial branch |
| --- | --- | --- |
| `0` | `0x00..0x22` | mode `1`, refresh |
| `1` | `0x23..0x72` | phase increment, mode `2`, enemy-slot setup/cleanup |

Within each pass, unit relation byte `+0x0B` is scanned from `0` through
`0x72`. A candidate must have status `+0x0C == 2`, action mode `+0x0E != 7`,
and neither flag bit `4` nor flag bit `2` at `+0x0D`.

When global runtime flag bit `4` is clear, the native sequence is:

1. prepare the unit selection;
2. send the mouse-release click;
3. if flag bit `2` appeared, submit `unitId/x/y` through `0x45B5FE`;
4. complete the selection interaction;
5. if still running and bit `2` is set, refresh the active unit and overlay.

The nested scans are entered through helper calls that remain host adapters
for input and rendering. The `+0x504` retry flag clears, re-runs the phase
preparation and restarts the relation scan at zero, matching the native
post-decrement `char` loop behavior.

Tests verify the two pass ranges, 232 frame visits, two selected actors,
triplet order, status/flag filtering and the stop-byte early return.
