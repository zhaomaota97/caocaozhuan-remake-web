# Native story presentation and party setup port

## Opcode 41/42 story actors

The fixed table at `0x4B2B98` contains eight 12-byte records:
`unitId`, `x`, and `y`. A new entry uses the first slot whose unit id is
`0xFFFF`; `0x4331BE` stores the requested y plus the native `0x28` offset.

Opcode 42 calls `0x432AF4`, which finds the record by unit id and walks it
toward `(targetX, targetY + 0x28)`. The port preserves the native quarter-step
distance calculation, per-axis truncation, overshoot clamps, and one-tick
commit per updated position.

The portrait shown for each story actor is selected by `0x4075A7` from the
character record and common state. The Web host renders the captured
64x80 `FACE.E5` pixel indices through captured `PMPALET` palette 0. Runtime
palette switching for scene variants remains a host-integration boundary.

## Opcode 44 story text

`0x417315` filters the string through `0x4179A5`, stopping at NUL or the
control boundary `\n&`, then passes the string and three normalized words to
`0x4327EF`. The host keeps the native text cursor origin at `(8, 368)`,
advances explicit lines by `0x18`, and uses the native message-speed delays
`5`, `10`, or `20` ticks when the wait flag is set.

## Opcode 6 party setup

`0x415B45` writes five forced identities at `0x4B09F0`, five excluded
identities at `0x4B0A04`, and the byte limit at `0x4B09EC`. A zero limit is
normalized to one. Mode zero closes the four native setup windows; any other
mode opens them.

The Web session keeps the same values and presents a four-slot party setup
panel. The failed-slot and exclusion arrays remain raw native words, including
the `0xFFFF` sentinel.
