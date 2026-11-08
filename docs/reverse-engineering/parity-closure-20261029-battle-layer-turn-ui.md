# 2026-10-29 battle-layer and turn-transition closure

This pass closed four host-integration defects that were not visible from the
function-registration count.

## Saved battle object records

The 250 five-byte records restored by `0x44F384` are consumed by
`0x44C188 -> 0x456DE6`, not by a generic `mapatr` overlay loop.

- Types `0..3` write the `0x640` marker layer and are rendered by `0x452744`.
- Types `4..0xFE` decode `GATE.E5` resource `type * 2 - 8` and compose the
  clipped 3x3 `0x900`-byte tile neighborhood.
- Type `0xFF` is inactive.
- Every active record writes its terrain byte.

A fresh S00 page has no active records. Slot 0 has 27 type-zero Mark records;
slot 5 has six Gate records. The Web tests verify the fresh-empty state, all 27
slot-0 markers, all six slot-5 appearances, terrain bytes and the first decoded
Gate palette pixel. Gate frame caching is keyed to the loaded map palette and
is cleared when `reloadNativeMap()` changes `SpalET`.

## `0x44AC28` visual transaction

The registered controller now owns the full asynchronous host transaction:

- palette `0x2D` friendly / `0x3F` enemy alternating hatch;
- one message-pump frame per 48-pixel column;
- native left-to-right or right-to-left sweep direction;
- phase label, turn label, 10-tick and 20-tick waits;
- `0x44A88A` minimap refresh;
- reverse column erase.

The phase and turn text uses masks exported through the exact `0x41E9B4`
`CreateFontA(-48/64,24/32,700,charset 0x86,宋体)` parameters. No active
Native surface uses browser text metrics or `fillText`; the source audit passes.

## Saved actor side classification

Actor `+0x04` is a runtime cache/expansion index. The save loader previously
interpreted it as the faction and marked every slot below `0x23` as `player`.
That caused `0x44E851` to skip allied AI actors 18, 19, 21 and 22.

The loader now classifies principals (`unitId` 0/3/32/33) as `player`, other
slots `0..0x22` as `ally`, and slots `0x23..` as `enemy`. Slot-0 save coverage
asserts `15/16/17 -> player`, `18/19 -> ally`, `35 -> enemy`.

## Dialog face brush anchors

`0x4710C8` does not have one global origin for every owner-draw surface.
Resource 348's version dialog uses the top-level client origin, while the
action menu and unit-info client faces use their local origin. The host now
selects this explicitly. Captured-pixel regressions for all three paths pass.

## Remaining boundary

The historical `live-startup-20261026-184054` whole actor table mixed player
command-phase movement with the later AI transition. It is no longer used as a
pure `endTurn()` oracle. It remains an occupancy/collision/unsupported-boundary
test; exact AI sequencing evidence comes from the fixed-seed S00 new-game and
slot-1 traces.

## S00 follow-up battle-session transition

The fixed-seed slot-0 sequence was captured again with the native turn-state
and EEX trace enabled:

- `analysis/live-startup-20261029-111603`
- `analysis/live-startup-20261029-112336`

After the battle-text click, `0x44E851` completes the allied scan at RNG
`511680590`. `0x44EEC5` advances battle-state `+0x02` from 1 to 2, the S00
story queue executes branch `1/2`, and opcode 16 reaches
`0x44F053 -> 0x44D427`. The command remains six until the battle session is
reset; `0x44D427` then sets command zero and installs the follow-up session.

The Web previously ran the enemy pass and weather selection before evaluating
the S00 story branch. It also treated opcode 16 as a draw-only callback. That
ordering advanced RNG through an unrelated phase and left the old actor table
alive. The corrected path now:

1. finishes the allied pass;
2. advances the one-based turn state;
3. executes branch `1/2` before the enemy pass;
4. stops at opcode 16 after `beginBattleTransition`;
5. resets the battle-owned state and actor table through the captured
   `0x44D427` result;
6. preserves the friendly `+0x0B` order bytes that `0x442613/0x44274C` do not
   clear, then runs the enemy `0x44DA7A` ordering scan.

`tests/e2e/native-slot0-turn-two-parity.spec.ts` compares both boundaries. The
complete 115 x 36-byte actor tables now match the native dumps byte-for-byte,
not only the 19 present rows. Core state bytes match
`mapId=0`, command `0`, turn `0`, width `20`, weather `0`, side mode `0` and
active frame `1`. The allied-pass RNG boundary is exactly `511680590`.

The full-table check closed three additional defects that the visible-actor
projection hid:

- `0x405889` ends with `0x406690(actor,0x20)`. The host had implemented
  `0x406690` as a status-byte `+0x1E` clear, but the pseudocode clears actor
  `+0x0D`; the temporary injured/render bit therefore survived combat.
- `0x441744` sets status and clears `+0x1E`, but does not zero actor `+0x20`.
  The Web retirement helper incorrectly zeroed that field.
- `0x44D427` applies `0x406690(0x80)`, `0x418DA0(0x1E)` and the friendly
  `0x43FC1A -> 0x442669(7)` rule after actor expansion. The session reset now
  reproduces those writes and resets every absent slot through `0x442613`.

The post-session RNG value is not stable across native runs: the same seed and
actor table produced `66137718`, `70159953`, and `76252718`. The lightweight
RNG trace in `analysis/live-startup-20261029-130509` identifies the first
payload as the repeat-attack chance call at
`0x47FB32 <- 0x4061DA <- 0x406559 <- 0x43AC44`; `2304212809` advances exactly
once to `511680590`. The subsequent value is produced by
`0x42C223 -> 0x47FB05(GetTickCount()%0x7FFFFFFF)` before the next
`0x44F053` call. This is deliberately wall-clock-dependent, so cross-run and
cross-host numeric RNG equality is not a valid invariant.

The observer now has a lightweight `--trace-rng-calls` mode that resets the
RNG call counter immediately before the follow-up click. This avoids the heavy
AI-controller hooks that changed native message timing. The successful
130509 run records the `0x406181` repeat-attack call site and its return chain;
incomplete-click runs remain rejected rather than compared. Web now invokes
the registered `0x47FB05` with its monotonic host clock before battle-session
creation, matching native reseed order and bounded-seed semantics.

## End-turn command ownership

The HTML End Turn button previously called `S00Session.endTurn()` directly,
while only the Canvas toolbar passed through native `0x449CAE`. Both entries
now share the same `nativeEndTurnCommand -> advanceTurn` path, including the
`+0x01 = 6` write and pending battle-view refresh. The fixed-seed E2E starts
from this command path rather than calling the session method directly.

## Cross-path verification

- Unit suite: 270 files / 1815 tests passed.
- Production build and TypeScript check passed.
- S00 hover, edge scroll, range suppression/color, viewport and all 24 cursor
  mode reachability tests passed.
- All 58 scenario entry pages remain reachable with no duplicate occupied
  cells or unsupported effects (`analysis/all-scenarios-web-1793248051232.json`).
- Portrait dissolve now has fifteen native indexed frames for FACE 185 using
  different `Spalet.e5` source and `Pmpalet.e5` destination palettes. Every
  5120-byte frame matches `0x42FD5A` byte-for-byte. This exposed and fixed the
  split source/destination palette contract used by both choice portraits and
  non-masked MCALL blending.

### Scenario runtime identity audit

`tools/verify-all-scenarios-web.mjs` now compares each runtime against the
captured `native-units/S_XX.json` template in addition to the reachability
checks. Full run `analysis/all-scenarios-web-1793251558671.json` establishes:

- all 57 non-S00 scenarios retain the captured `mapId`, width, height and
  actor count after opening execution;
- 33 scenarios legitimately mutate terrain/occupancy or actor presentation
  fields after the scenario script runs;
- actor differences are classified by byte offset rather than treated as a
  generic screenshot mismatch. The common `+0x0E` attack-mode expansion occurs
  in 2264 rows; movement/status/direction differences are reported separately.

The scene JSON is explicitly a pre-script template (`scope` says post-map
scripts are not included), so strict mode checks stable identity fields and
retains dynamic post-event differences for native snapshots rather than
declaring the template to be the final runtime oracle.
