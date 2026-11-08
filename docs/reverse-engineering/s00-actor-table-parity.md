# S00 actor-table and presentation closure

## Actor-table source

`data/scenarios/S_00-units-native.json` contains the post-`0x44CC85` 64-byte
scenario records used by the `0x492F90` lookup. They are not battle actor
records. The corresponding battle table is captured in
`data/scenarios/native-units/S_00.json` as the 36-byte `actorHex` stream.

The Web loader previously wrote each 64-byte scenario record at
`0x4B2C50 + slot*0x24`, crossing into the following actor slots. That made
status-2 actors such as slots 18/19/20/23/24 and reinforcements 43..48 appear
as status 0/1. `loadS00State` now writes only the captured 36-byte actor
records and retains the 64-byte records solely as scenario lookup data.

The visible/deferred split is derived from the loaded actor status instead of
a hand-maintained slot list. `tests/unit/s00-state.test.ts` checks the initial
status of slots 0, 18, 25 and 43 and verifies that the 64-byte record no longer
bleeds into slot 1.

The same captured S00 cast separates control ownership. Unit IDs `0`, `3`,
`32` and `33` are the principal party controlled by the player. The 官军
infantry, archer, cavalry and strategist slots remain same-side AI and execute
the ally phase before the enemy phase. This distinction is represented by the
view model's `player` versus `ally` side without changing the native actor
affiliation byte `+0x04`.

## EEX appearance and presentation

S00 branch 1/1 opcode 76 uses the mode-0 branch of
`0x414F42 -> 0x4570EE -> 0x442B03`. The Web host now executes that chain,
including each of the twelve transition-slice waits and the final four-tick
pump, so units 32/3/33 enter status 2 and reach the captured destination cells
`(11,5)`, `(10,5)` and `(12,5)`.

Mode 1 is a separate `0x414F42` branch. It requires status class 1, reads the
same-index `0x492F90` record and calls `0x442B03`, sound 15, camera centring,
cell refresh, minimap refresh and a four-tick pump. It must not enter
`0x4570EE`. The Web now keeps these branches separate and the runner refuses to
execute a mode-1 appearance without the resolved placement record.

EEX opcode 78 is not an attack effect. `0x4146D4` selects the single
`0x459D8B` path or the bounded rectangle `0x459E79` path. The runner now emits
scenario-presentation records; rectangle cells use occupancy, status 2 and the
`0x43FC1A` byte-`+0x05` category before forwarding each unit ID.

## Verification

- `tests/unit/s00-state.test.ts`
- `tests/unit/eex.test.ts`
- `tests/unit/scenario-branch-audit.test.ts`
- `tests/e2e/s00-load.spec.ts`: `S00 opcode 76 activates native appearance
  records before manual selection`
- `tests/e2e/s00-load.spec.ts`: `turn two executes the native branch and
  retires slot 25 at status 3`
- `tests/e2e/s00-load.spec.ts`: `battle toolbar commands open their native
  information surfaces`

The S00 turn-two E2E gate waits for the complete enemy phase rather than the
already-true `battleStarted` flag, then checks status-3 retirement and that no
two present actors share a cell.

Scripted placement reconstructs the full native `0x4AE4E0` movement table as
`0x40 * 0x3C`, writing each captured 30-byte terrain row at
`movementType*0x3C+0x1E`. Treating the captured rows as an already-flat table
previously raised `RangeError: Native movement table is truncated` in S07.

## Remaining boundary

The live native save-list callback has been observed, but a fully unattended
load of an arbitrary native save remains host-oracle work. S00 expectations in
this document come from captured actor records and branch traces, not from
visual similarity.
