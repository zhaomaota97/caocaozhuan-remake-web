# Regression baseline corrections (2026-10-25)

The full browser run exposed four stale expectations left over from earlier
fixtures. They were not made green by changing gameplay state; each expected
value was checked against the captured native tables or branch traces.

## S01 strategy order

S01's opening EEX path leaves Cao Cao in native class `2` at level 39. The
captured `DATA` class-effect table orders class 2 as `2, 10, 12, 28, 39, 44,
63`; effect 2 is `鐏樀 (鏀诲嚮(鐏?, MP 12)`. The previous `鏃嬮` expectation
belonged to the earlier class-0 fixture. The E2E now checks the class-2 first
row produced by the native table.

Evidence: `data/rules/native-effect-table.json` and
`docs/native-main/pseudocode/0043bfaa.c`.

## RNG-zero damage rows

For S00's native actor/character records, RNG state zero produces:

- effect 10 against the controlled slot-37 target: HP 90 -> 67;
- effect 14: HP 90 -> 79;
- effect 38 immediately after effect 14: HP 79 -> 31.

Effect 10 and effect 14 enter `0x42313E`; their live tail consumes the
`0x47FB32` accuracy draw followed by `0x47FB13(7)` jitter. Effect 38 is native
effect id `0x26`, so `0x423EDC` first consumes `0x47FB13(8)` and reaches
`0x43BFAA` only for the selected branch. The browser test also sets the actor
to level 1, matching this controller trace. A direct `0x43BFAA` probe with a
level-3 actor therefore produces a different value and must not be compared
to this controller fixture. The unit suite checks all 652 stored native
magnitude rows, including their post-call RNG states.

## S00 turn-two Cao position

The direct fresh-S00 E2E and the native save-slot-0 fixture are different
states. The fresh scenario ends this turn at `(10,6)`, with no duplicate
occupancy. The fixed-seed native slot-0 capture in
`analysis/live-startup-20261027-011223` starts and ends actor 0 at `(11,10)`;
that value belongs to the slot-0 differential covered by
`tests/fixtures/native-slot0-end-turn.ts`. The old `(11,4)` expectation had no
provenance in either state and has been removed. The E2E keeps the collision,
status-3 retirement, Mcall 5 event at `(10,8)` and fresh-scenario Cao-cell
assertions separate from the save fixture.

## Pointer/camera test setup

The action-menu helper now emits a pointer move after camera focus and allows
the camera commit to settle before the selection click. This matches a real
pointer path; the previous fixed-delay helper could race the renderer's camera
state even though production click coordinates were computed from the event.
