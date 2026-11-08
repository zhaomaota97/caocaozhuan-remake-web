# Native save slot 0 AI-turn differential (2026-10-26)

## Runtime save recovery

The live slot-0 stream in the runtime game directory had been overwritten by a
save probe: `Sv00d.e5s` was mode `0`, level `1`, SHA-256
`BE443FB0E42F6ADEBC42592BCD7F28A531C94ABEEA8626270C3D2FFFC15957AC`.
The migrated original is mode `3`, level `3`, selector `1`, SHA-256
`69BE9AC7619539D4F52A482B766DCD3A4A2EB1775969362A4BE454613B9590A5`.

The overwritten D/S/E files were copied to
`analysis/runtime-slot0-overwrite-backup-20261026/` and then replaced from the
migrated runtime-game copies. All three restored file hashes match their
checked-in originals. Without this repair, the native loader entered a mode-2
campaign state and the battle AI probe had no valid starting point.

## Deterministic native trace

Command:

```text
python docs/reverse-engineering/tool-sources/observe_live_game.py \
  --background --load-slot 0 --confirm-load --complete-load-rpc \
  --capture-loaded-runtime --seconds 180 --post-load-command 109 \
  --post-load-snapshot-delay 20 --seed-rng 68341296
```

Evidence is `analysis/live-startup-20261026-184054`. It contains 149 external
actor samples from seconds 32 through 180 and 19 unique ordered actor
fingerprints. The final fingerprint first appears at second 63 and remains
unchanged for 117 seconds. The final actor table is checked in as
`tests/fixtures/native-slot0-end-turn.ts`.

## Root causes found by the Web differential

The first Web comparison showed that slots 15-22 did not move. The native
`0x44E851` pass zero scans native slots 0..34 and excludes actors whose `+0x0D`
flags contain 2 or 4. Web incorrectly used the scenario `side === 'ally'`
label, excluding hero identities that the native pass controls automatically.
The AI-side filter now consumes the slot list returned by `nativeAiPhaseOrder`;
candidate relation uses the native `slot < 0x23` split.

Further trace uncovered four call/state errors:

1. `NativeAiActionPlan` accepted only attack/effect, so a valid
   `0x43AD1C` result containing only a movement path was discarded. A `move`
   result now preserves and executes the native path.
2. `0x438308` flags-8 target lookup reads `DAT_004AAB68 + cell`. Web read the
   adjacent `+0x640` terrain-danger layer instead. The target map now starts at
   offset zero; `tests/unit/movement-paths.test.ts` distinguishes both layers.
3. `0x43A7C9` reachability calls omitted the AI actor argument, shifting
   budget/flags/coordinates by one host argument. Every `0x438308` call from
   this path now carries the actor.
4. `0x43A7C9` passes packed coordinates as `x | (y << 8)`. The host adapter now
   accepts both packed numbers and coordinate arrays. Before the fix it decoded
   the origin as `(0xFF,0xFF)`.

The corrected observer hook on `0x44F980` in
`analysis/live-startup-20261026-191918` then captured the actual order writes
for the friendly phase:

```text
slot 0 -> 0, slot 15 -> 1, slot 16 -> 2, slot 17 -> 3,
slot 21 -> 4, slot 22 -> 5, slot 18 -> 6, slot 19 -> 7
```

This exposed a fifth error in the Web pass predicates. `0x44005D` accepts only
movement types `2`, `4` and `5`; Web also accepted type `3`, moving slots
16/17/21/22 into an earlier pass. Type 3 belongs to the subsequent `0x43FF6E`
long-frame pass together with type 0, which restores the native slot-ascending
order above.

The extended hook run `analysis/live-startup-20261026-192852` records the
complete friendly action returns. Slots 15 and 16 return at RNG states
`2373948807` and `2318795555`; slot 17 returns at the same `2318795555` state
with target byte `0xFF` and flags `6`, while its position changes from `(12,5)`
to `(10,9)`. Therefore slot 17 is a movement-only native action, not an attack
or strategy action.

A later fixed-seed probe (`analysis/live-startup-20261026-195932`) corrected the
observer's `0x438308` argument mapping. Slot 17 calls the search with budget
`6`, then `0xFF`, and only the full-budget pass finds target slot `46`; the
subsequent reachability probes return `0xFF` and `1`, and the final flags-4
search uses budget `6`, restriction mode `1`, and returns `0xFF`. The terminal
score maximum is `11` at `(10,9)`.

The Web budget was `8` because every `S00UnitView` constructor stored the class
base movement value in `movementTier`. Native `0x43F74F` reads actor byte
`+0x1D`; for slot 17 that byte is `3`, so a class base of `6` remains `6`
instead of receiving the `>= 4` bonus. All session, scenario and save-actor
synchronization paths now source `movementTier` from actor `+0x1D`.

`0x43A4BF` also reads candidate-cell terrain through `0x435991`, while its
fallback adaptation `0x43F84D` resolves the actor's **current/origin** cell.
Web now passes those two native sources separately instead of using occupancy
as terrain or evaluating adaptation at the candidate cell.

## Current Web result

The `0x43A529` score-map transition is now closed. Native tracing showed that
the final `0x437E2E` traversal starts at the actor `(12,5)`, descends the cost
map toward slot 46 at `(8,10)`, stalls at `(10,9)`, and invokes
`0x438178((10,9), 10, 17)`. That recursive function writes the score-map
`+0x640` layer directly, producing `9` at `(10,8)` and `10` at `(10,9)` before
the final flags-4 `0x438308` search. Web had called `0x437E2E` in the reverse
orientation and discarded `0x438178`'s detached budget map. It now supplies the
native actor/goal orientation, step costs and remaining budget, and passes the
live score-map danger view into `0x438178`.

The slot-17 result now matches: its path reaches `(10,9)`, the score maximum is
`11`, and the final movement-search call sequence agrees with native. The E2E
now snapshots at the `runAiSide('enemy')` boundary, matching the native stable
frame before enemy actions. Only four values remain different:

- slot 15 flags: native `6`, Web `14`;
- slot 19 flags: native `8`, Web `14`;
- slot 35 HP: native `72`, Web `71`;
- slot 41 HP: native `68`, Web `42`.

The native stable screenshot shows a blocking `步兵: 唔嗯嗯……！` dialogue after
slot 19. Slot 19's pending attack context targets slot 41 for 45 damage, but
slot 41 still has 68 HP in the native snapshot, proving the game has not yet
committed that attack writeback. Web auto-skips the dialogue and applies the
damage before the snapshot. The remaining work is therefore the
attack/presentation/dialogue interleaving boundary, not pathfinding or score
selection. Packed-coordinate decoding, actor argument forwarding, the flags-8
target map offset, movement budget source, terrain/adaptation sources,
`0x437E2E` fallback and `0x438178` score writeback are closed.

The slot-1 deterministic differential remains green after these changes.

## Combat-text and save-overlay corrections (2026-10-27)

The blocking text above is not opcode 44 / `0x4327EF`. The live stack is:

```text
0x405744 -> 0x40C02F -> 0x45965D -> 0x42D5F1 -> 0x42CB6D -> 0x42C733
```

`0x405744` consumes the native 25% combat-phrase gate after a critical
result, `0x40C02F` selects a fixed IMSG record, and `0x42C733` waits for mouse
input. The observed phrase is IMSG 721 (`e0b8e0b8e0b8a1ada1ada3a1`). The Web
attack path now builds the phrase through the registered `0x40C02F` function,
runs `0x45965D` and presents the text through `showNativeBattleText`; a canvas
click releases that wait. `0x4064F1` was also corrected so `0x405744` runs
inside each strike iteration between `0x405E03` and `0x405889`; the previous
controller moved presentation outside the loop and inserted a non-native
growth callback.

The save-loaded map was missing 27 persisted transient cells. Native
`0x44F384` restores 250 five-byte map-overlay records at
`DAT_004B3D08+0x19`. Slot 0 contains 27 records of the form
`x,y,26,parameter,0`, which are the active fire overlay. Web previously reset
`state.terrain` to the base map and ignored those records, so AI traversed
different cells. `loadNativeBattleSave` now reapplies every valid record, and
the dedicated E2E verifies all 27 cells and the overlay count.

Native effect scoring consumes live RNG through
`0x4391DC -> 0x4395AE -> 0x43BFAA`. The 2026-10-27 probe
`analysis/live-startup-20261027-001807` now groups every call by the active
score cell. It establishes that class-group 0 effects use the effective shape
without the origin, while class-group 1 appends the origin occupant; for
example cell `(9,6)` evaluates effect 39 on targets
`[15,21,22,16,17]`. The target order and class-group split are therefore a
concrete native contract, not RNG noise. `0x43BFAA` also reads the
`0x407C0E` attribute-2 value (Spirit) and applies the `+0x1A` state scale.
Web effect execution now passes those Spirit values instead of attack/defense.

The fixed-seed closure run `analysis/live-startup-20261027-011223` captures the
final compact actor table at `post-load-command-109-snapshot-actors.bin`. The
Web differential exposed four additional ordering errors:

1. `0x43BFAA` was evaluated eagerly for every eligible effect. It is reached
   only by the native damage branches (`0..8`, `10..20`, `33..36`), so effect
   39 must not consume RNG.
2. The normal `0x4391DC` path publishes the maximum leaf score observed in the
   live trace, not the sum of repeated positive leaves; `(12,9)` returns `76`
   for scores `76,10,0`, not `86`. `tools/probe-native-ai-effect-aggregation.py`
   independently executes the original function with a two-target
   `0x436586` list and two controlled 10-point `0x4395AE` returns. Native
   returns `10` after two calls, pinning the same maximum-leaf behavior without
   relying on the fuller slot trace.
3. `0x4391DC`'s `+10` target bonus reads actor `+8` (the pending action target),
   not the winner of the preceding attack scan.
4. A lethal first hit still enters `0x406181`; for slot 15 the native repeat
   roll succeeds and generates a clamped zero-damage second context before the
   next actor starts.

Combat `0x405D69` reads `0x43F67F` (character `+0x19`, attribute 4, battle
`+0x1C`), which is the native Luck stat. `0x405CE6` instead reads `0x43F631`
(character `+0x18`, attribute 3, battle `+0x1B`), the native Agility stat.
Passing Agility to both paths suppressed slot 15's critical result and shifted
the entire downstream RNG stream.

Finally, `0x43AAFB` reaches asynchronous `0x4064F1` presentation before it
commits actor flags 2 and 4. The Web host now defers that commit until the
attack action actually returns. This leaves slot 19 at native flags `8` while
its battle text is blocking, instead of prematurely reporting `14`. Direction
flag `0x08` is set exactly when direction byte `+0x0F` is `1` and cleared for
the other directions.

With these corrections the full fixed-seed slot-0 E2E passes against the live
actor table, including all positions, HP/MP, occupancy, status and direction
flags. This closes the slot-0 ally turn boundary; other saves and later turn
states remain separate coverage work.

## 2026-10-29 oracle clarification

The `live-startup-20261026-184054` actor table is not a pure post-load
`endTurn()` oracle for `Sv00s.e5s`. Its principal party positions include the
native player-command phase before the turn transition. Loading the raw save
and calling `endTurn()` cannot reproduce those command-phase positions, so the
former whole-table equality was testing a different input scenario.

The scenario is now retained as an occupancy/duplicate/unsupported invariant
test. Exact initial-AI parity is supplied by
`analysis/live-startup-20261029-033039` and
`native-s00-new-game-entry.spec.ts`; exact slot-1 post-turn state remains in
the slot-1 E2E. A future slot-0 whole-table oracle must replay the same native
player commands before end-turn rather than compare the raw save path to the
mixed command/AI capture.
