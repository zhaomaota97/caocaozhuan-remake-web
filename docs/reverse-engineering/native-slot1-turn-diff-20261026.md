# Native slot 1 AI-turn differential (2026-10-26)

## Native trace

`analysis/live-startup-20261026-130623/events.jsonl` loaded internal slot 1,
confirmed native end-turn command 109, and sampled the runtime actor table
once per second.

A second run, `analysis/live-startup-20261026-131419`, also recorded native
RNG state from `0x48ECD4`. The turn starts at RNG state `68341296` and advances
through four distinct states; the actor result sequence is unchanged.

The 57 samples span native seconds 32..88 and contain seven state
fingerprints. The relevant ordered changes are:

| Native second | Change |
| --- | --- |
| 42 | Actor 0 flags `6 -> 0` as the player phase closes |
| 47 | Enemy actor 64 enters its action, flags `0 -> 8` |
| 50 | Actor 0 MP `65 -> 49` while HP remains 317 |
| 51 | Actor 64 HP `308 -> 250` from the counterattack |
| 52 | Actor 64 flags `8 -> 14` |
| 61 | Actor 64 flags `14 -> 8` |
| 65 | Actor 0 MP `49 -> 59` during phase transition |

The final state has 51 active actors, no position changes, no duplicate cells
and actor 0 at MP 59.

## Web differential (superseded diagnosis)

The Web test instruments the real `runNativeAttackRounds` calls for slot 1.
With the normal page RNG it produces:

1. Actor 0 counterattacks actor 64 for 48 HP damage.
2. Actor 64 attacks actor 0, but neither HP nor MP changes.

Therefore Web final state differs from native in exactly two observable fields:

- actor 0 MP: native `59`, Web `65`;
- actor 64 HP: native `250`, Web `260`.

The earlier interpretation that native selected a different effect was not
supported. Actor 0's equipment slot 1 contains item 48, whose category
`0x3C` routes ordinary damage to MP. The native sequence therefore remains an
ordinary attack plus counterattack unless later evidence proves otherwise.

## Native execution entry

The expanded hook run
`analysis/live-startup-20261026-133333/events.jsonl` captured the outer turn
path after command 109:

```text
0x44ED93 turn entry
0x44E851 selection loop
0x44DA7A action-order preparation
```

All three enter with RNG state `69495828`. `0x43AD1C`, `0x43DC99`,
`0x43BC4B`, `0x405E03` and `0x441488` are not reached in that interval. This
means the observed actor changes in the earlier run are not yet proven to come
from the Web-equivalent `0x43AD1C` actor-action call. The next probe must trace
inside `0x44E851` after action-order preparation rather than assuming that
`0x43AD1C` is entered automatically.

The native enemy action drains 16 MP before the counterattack; this is compatible
with the target's MP-shield equipment rather than a separate AI effect.

## Corrections from the full native comparison

The port now preserves these inputs and call-order rules:

- `0x43C7D6` tests its `2/4/8/0x10` masks against state byte `+0x1E`, not
  action byte `+0x0D`.
- The first `0x44DA7A` ordering pass consumes the `0x4351C0` terrain relation
  result, not the occupancy slot.
- `0x4395AE` effect 57 requests `0x47FB13(4/5)` inside the score case after
  eligibility succeeds; Web now draws lazily at that exact point.
- Native RAM `0x4AE4E0` receives the full 27-row table, including adaptation
  bytes `+0x00..+0x1D`, not only movement costs at `+0x1E`.
- The enemy status prelude also executes `0x43C975` in the same per-actor order
  as `0x43C7D6`.

After those fixes, the Web attack sequence reaches the captured native RNG
states `2851833902` after actor 64 generation and `3720083770` after the actor-0
counter.

## Deterministic closure

The apparent remaining damage mismatch came from combining observations with
different live RNG seeds. The observer now supports `--seed-rng`, which writes
`0x48ECD4` immediately before end-turn command 109.

Run `analysis/live-startup-20261026-151657` used seed `68341296`, produced 34
samples with eight ordered actor-table fingerprints, and ended at actor 0 MP
`65`, actor 64 HP `245`. Actor 64's attack was a miss and actor 0's counter
dealt 63 damage. The same seed in the suspended native probe and in Web
produces the same result:

- `actor64To0Accuracy = 60`
- `actor0To64Accuracy = 99`
- actor 64 attack HP/MP damage `0/0`
- actor 0 counter attack `63`
- RNG boundaries `2851833902` and `3720083770`

The Web action-order integration now also matches the native actor `+0x0B`
state. `0x44DA7A` scans only the selected side, initializes that side's order
bytes to `0xFF`, persists assigned order values into `0x4B2C50`, and the
selection loop rereads actor state between actions. The slot-1 E2E compares
all 51 active actors' final `+0x0B` values as well as their position, HP/MP and
action flags.

The same native samples record command-state byte `0x4B3D09` as `6` at seconds
52..55 and as `0` from second 56 onward. Web keeps `6` through enemy-side
execution and restores `0` through `0x40BE20` only after returning player
control; the E2E checks both boundaries.

At the same boundary, native state `+0x02` advances from `0` to `1`. This is
the zero-based turn passed by `0x44EEC5` and displayed as turn two by
`0x44AC28`. Web now writes the native turn index back as `currentTurn - 1`;
the E2E compares the final state prefix `29 00 01 1e` with native.

The final pass mode at state `+0x10` is `2`, matching `0x44E851` pass one; Web
now preserves the pass writes and checks the complete core tuple
`map=41, command=0, turn=1, scenario=0x1e, sidePass=2`. The final RNG state is
`735377899` in both native and Web.

Weather state `+0x04` is now closed for this deterministic run. The apparent
RNG contradiction came from an extra Web repeat roll: `0x406181` reads reaction
depth `DAT_00492E04`, but Web passed the constant `0`. At counterattack depth
`1`, native skips that roll. Web now supplies `nativeAttackTailCounter`, so the
AI phase ends at `3720083770`; registered `0x449F91` then consumes one bounded
draw, changes weather `1 -> 2`, and reaches native final RNG `735377899`.

The discrepancy was reproduced again without the dense tracing hooks in
`analysis/live-startup-20261028-070035`. With seed `68341296`, the native state
remained `+0x04=1` through sample 53, changed to `2` at sample 54, and then
remained `2` while the final RNG reached `735377899`. The end-turn confirmation
must be delivered with synchronous `SendMessageW(BM_CLICK)` on the isolated
desktop; `PostMessageW` leaves that modal open. This run also records the
confirmation screenshot and full state prefix at one-second cadence. The
observable native/Web delta was therefore confirmed. A later full sample,
`analysis/live-startup-20261028-074609`, retains the same weather/RNG boundary;
the clamped slot-1 E2E now checks prefix `2900011e02`, weather `2`, all 51 actor
records, occupancy and action order.

The earlier fixed values `MP 49/59` and `HP 250/58 damage` belong to a
different live random stream and are not a valid deterministic oracle for seed
`68341296`. The saved suspended-process evidence is
`analysis/native-slot1-combat-20261026.json`.

## Boundary

The slot 1 end-turn comparison is verified for the deterministic seed run and
is no longer a `fixme`. Other save slots and scenario turn transitions still
need their own fixed-seed native sequences before the full turn matrix can be
claimed complete.
