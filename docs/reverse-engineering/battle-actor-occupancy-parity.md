# Battle actor occupancy parity

## Movement transaction

Native `0x43A956` and `0x43D538` use the same movement transaction:

1. `0x442AE4` writes `0xFF` to the actor's starting cell through `0x435900`.
2. Each `0x44201B` step updates and draws the actor but does not commit the
   intermediate destination to the `+0xC80` occupancy layer.
3. `0x442ABB` writes actor byte `+0x04` to the final cell through `0x435900`.
4. `0x435900` normalizes slots above `0x72` and status-class-3 actors to
   `0xFF` before the write.

The Web controller previously called its coordinate writer for every animated
step, and that writer also committed occupancy. Passing through a same-side
unit therefore replaced the ally's marker with the mover's slot; when the ally
later moved it cleared only its own marker, leaving the mover's source cell as
`0xFF`. This was not pathfinding corruption: `0x438308` and `0x437E2E` retain
their native same-side traversal rules.

`S00Session` now clears occupancy once before the path, updates coordinates
and direction per step without changing occupancy, and commits the final slot
once after the path. The complete enemy-turn browser test rejects any occupancy
mutation during a step and verifies every live non-status-3 actor after the
turn.

## Status-three actors

`0x435900` treats a valid actor whose `+0x0C` byte is `3` as absent. The
renderer now applies the same predicate before requesting an actor image or
painting status icons, debug coordinates, or companion actors. Session-level
selection, AI candidates and target geometry also exclude status-three actors.
`0x435900` remains the single gate for occupancy writes.

## EEX opcode 82 correction

`0x414D15` does not write battle actor status `+0x0C`. It writes character
class byte `+0x2B`, runs `0x407907` for each equipment triplet, clears
ineligible slots through `0x407DC4`, and refreshes the matching battle actor in
runtime mode 3. The Web handler now carries a `classId` command and updates
`0x4A1B68 + unitId * 0x48 + 0x2B`, equipment eligibility and the live unit
view while leaving `0x4B2C50 + slot * 0x24 + 0x0C` unchanged.

## Verification

- `tests/e2e/s00-load.spec.ts`:
  `a complete enemy turn preserves actor occupancy and hides status-three actors`
- `tests/e2e/s00-load.spec.ts`:
  `EEX opcode 82 writes the character class without changing actor status`
- `tests/unit/battle-setup.test.ts`: `0x435900` slot/status normalization
- `tests/unit/ai.test.ts` and `tests/unit/movement-paths.test.ts`: native
  search and path reconstruction
