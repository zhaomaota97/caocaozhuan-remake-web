# Native S00 new-game entry differential (2026-10-29)

## Probe path

The earlier fresh-game observer stopped on the first dialogue because the
isolated desktop had not activated the game's native input window. The working
probe now does all of the following:

- activates `DAT_004B6A68` on the game input thread before `0x4263C5` polls it;
- delivers the dialogue mouse messages synchronously rather than through a
  deferred queue;
- uses client coordinate `(320,215)` for the first story choice after accounting
  for the non-client/menu offset;
- selects the first choice and reaches the S00 battlefield;
- caps repetitive save-buffer allocation telemetry so Frida does not exhaust
  its agent heap during the resource transition.

Representative command:

```text
python docs/reverse-engineering/tool-sources/observe_live_game.py \
  --background --start-new --advance-story \
  --advance-story-interval 2 --advance-story-delay 2 \
  --advance-story-click 320,380 \
  --advance-story-choice-click 320,215 \
  --skip-intro --seconds 180 --window-capture print \
  --force-native-input-window --disable-native-exception-trace \
  --capture-new-game-runtime --trace-actor-table
```

The input fix is justified by `004263c5.c`, `004261dd.c` and
`0042c733.c`. The latter dispatches messages through `PeekMessageA`, polls the
same input record, and requires the game window to be the active window.

## Captured S00 entry state

Run `analysis/live-startup-20261028-235656` captured the first 20x20 battlefield
state after the pre-battle script:

- 18 actors with status `2` and positive HP before the two retirements;
- one additional status-`3` actor retained by the visible-record scan;
- `snapshot-actors.bin` SHA-256
  `AAA0EC96D2ADA1DEAE0DB1EC91180433D4F3E66930DC0700DFF3487F34E1F13E`;
- `snapshot-terrain.bin`: 400 bytes, zero differences from Web;
- occupancy: 400 cells, zero differences from Web;
- `snapshot-state.bin`: 1266 bytes, zero differences from Web after the fix
  below.

The native status page starts with

```text
00 00 00 14 00 00 00 00 00 01 01 00 00 00 00 00
```

and contains `0xFF` from `+0x10` through the 1266-byte end. This is now emitted
by `loadS00State()` and asserted directly.

## S00 branch-0/0 fixes

The migrated battlefield fixture is a post-opcode-72 checkpoint. Native S00
branch `0/0` continues with commands at these offsets:

| offset | opcode | native effect |
|---:|---:|---|
| `0x1816` | 77 | unit 234, effect 7, value 80 |
| `0x185A` | 77 | unit 235, effect 7, value 80 |
| `0x189E` | 77 | unit 334, effect 7, value 80 |
| `0x198F` | 83 | unit 235 retirement |
| `0x1A3B` | 83 | unit 334 retirement |

`0x45AA5C` implements effect 7 as HP subtraction with a minimum of one:

```text
reduction = min(currentHP, value)
nextHP = currentHP - reduction
if nextHP < 2: nextHP = 1
```

Effect 8 applies the same calculation to MP. Both branches were missing from
the Web port and are now implemented with tests.

`S00Session.preapplyS00PostCheckpoint()` replays branch `0/0` after opcodes
68--75 have been recognized as already represented by the extracted checkpoint.
This restores the three HP changes and both retirement writes before branch
`1/1` runs. The resulting visible S00 actor bytes match the native 100-second
actor sample for every non-player unit.

## Action-mode correction

The Web loader previously assigned `attackMode` from
`scenario-combat-runtime.json`, leaving all S00 visible units at zero. Native
branch `0/0` resolves the scenario-record byte `+0x0C` through
`0x459D8B` and `SCENARIO_PRESENTATION_MODE`:

```text
[3, 1, 2, 0, 0, 4, 4]
```

The Web loader now applies that same mapping and writes native actor `+0x0E`.
For the live S00 entry this produces modes `1,1,1,3,3,2,2,1,...` exactly as in
the native trace. This field feeds `0x43F917` target-shape selection and AI
scoring, so zeroing it was a gameplay issue rather than a display-only issue.

## Serialized state-page boundary

The 1266-byte `snapshot-state.bin` capture is the output of `0x44F153`, not the
layout of runtime `0x4B3D08`. Writing it verbatim left runtime weather and season
uninitialized. The loader now constructs the captured serialized prefix and
decodes it through the registered `0x44F384` port. Serialized `+9/+10` therefore
populate runtime `+0x11/+4`; the resulting runtime prefix begins
`00 00 00 14 01 ... 01` at `+0x11`, matching the live
`battle-session-initialize` trace in `analysis/live-startup-20261029-024357`.
The round-trip test encodes it back to the exact captured page.

The AI trace also shows slots 15/16/17 being visited by the first friendly-side
scan while their scripted appearance transition is active; they return no
action. The Web AI loop now excludes the registered S00 principal identities
from generated actions while retaining their native order entries. Generic
allied NPCs remain AI-controlled.

## Remaining boundary

The longer runs `analysis/live-startup-20261029-014850` and
`analysis/live-startup-20261029-021902` now capture branch `1/1` through the
first player deployment. The appearance commands first
expose slots 15/16/17 at `(14,1)`, `(13,2)` and `(13,1)`; the following
dialogue and opcode-50 placements then settle them at `(11,5)`, `(10,5)` and
`(12,5)`. Runtime mode is `3` at both samples. The final actor bytes are:

| slot | unit | x | y | HP | MP | flags | mode | facing |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 15 | 32 | 11 | 5 | 130 | 36 | 0 | 1 | 2 |
| 16 | 3 | 10 | 5 | 137 | 18 | 0 | 1 | 2 |
| 17 | 33 | 12 | 5 | 130 | 16 | 0 | 1 | 2 |

The Web scripted move path now invokes the registered `0x459487` port before
animation and preserves its final `+0x0D` action state. It must not reuse the
tactical-movement completion helper, which sets action bit `4`; native scripted
placement leaves these three actors at flags `0`. The native-entry E2E checks
all nine actor fields, not only coordinates.

The observer also saves `new-game-player-snapshot-*.bin` at first appearance
and `new-game-player-final-snapshot-*.bin` after the configurable post-player
delay. Once battle drawing begins, its dialogue driver probes the native white
message panel and only sends ENTER while that panel is present, avoiding
accidental battlefield selection between dialogue lines.

The first player-controllable command state is captured, but direct
player-pointer selection, range-pixel comparison and action-menu acceptance
from this exact fresh-game state remain separate oracle work. This document
therefore closes fresh-game branch entry and deployment, not the complete
S00 turn.

## Initial AI closure through slot 40

`observe_live_game.py --seed-new-game-rng 0` now installs the fixed native RNG
state after the battle runtime becomes ready. This removes startup RNG variance
from the S00 differential while preserving the native new-game clock seed
boundary documented at `0x42C223`. The fixed-seed trace is
`analysis/live-startup-20261029-033039`.
The Web debug query `rngSeed=0` exposes the same fixed-state oracle; a normal
non-automated browser session seeds from `performance.now()` as the host
equivalent of `GetTickCount() % 0x7FFFFFFF`.

The opening path found and fixed three independent host-integration defects:

- `0x43AD1C` gates actor flag bit `2` and status-byte mask `8`. The port had
  incorrectly tested actor flag mask `8`, which skipped slot 37 whenever its
  pending-strike bit was set.
- `0x438308` checks living actor-table entries. The Web cost-actor list used
  the mutable view `hidden` field, which could remain stale after an appearance
  transition returned slot 24 to status `3`. The resulting phantom blocker made
  slot 39 choose an adjacent target instead of moving to `(12,16)`.
- `0x44AC28` clears actor flag mask `6` across all `0x73` records at phase
  entry. The Web side loop did not run that registered phase transition, so
  allied acted bits survived into the enemy/player boundary.

With seed `0`, Web and native now match the complete initial action sequence:
actor 20 attacks 40; 18 attacks 38; 19 attacks 39; 37 moves to
`(8,16)`, attacks 19 and takes the 22-point counter; 38 attacks 19 and takes
the 19-point counter; 39 moves to `(12,16)` and attacks 20; 40 moves to
`(13,17)` and defeats 20. The sequence then continues through slots 41 and 42
(actor 41 attacks 18; actor 42 moves to `(13,13)`) and terminates with slots
43 through 48 returning no action. Positions, HP, facing, flags and RNG state
match at the slot-40 boundary and every later action shares the native target,
cell and RNG stream. The deterministic browser regression is
`tests/e2e/native-s00-new-game-entry.spec.ts`.
The same trace records the following player-phase `0x44AC28` reset: final
flags for slots 37 through 42 are `[8, 0, 0, 0, 0, 8]`, while slots 18 and 19
are zero. Web now matches those flags and the post-action cells/HP for the same
range.

The longer capture `analysis/live-startup-20261029-041413` records all actor
entries through slot 48. Completion of the post-AI phase transition and the
first clickable player command remains a separate boundary because the probe's
early `new_game_player_ready` heuristic fires while slots 15-17 are already
active during setup.

`0x44AC28` is now executed as one asynchronous native transaction by the
Canvas host. It retains the palette `0x2D/0x3F` alternating hatch, one-frame
message pump per 48-pixel column, native 10/20-tick phase and turn-label
waits, the `0x44A88A` minimap refresh and the reverse wipe. The phase/turn text
is composed from GDI masks exported with the exact 48/64-pixel
`CreateFontA` arguments from `0x41E9B4`; browser text layout is not used.

Save-loaded actor side classification was also corrected. Actor `+0x04` is
the runtime expansion/cache index, not a faction byte. The loader previously
classified every slot below `0x23` as manually controlled, which made
`0x44E851` skip allied AI actors 18, 19, 21 and 22. Only the principal
unit IDs remain `player`; other low slots are `ally` and slots `0x23..` are
`enemy`. The slot-0 save regression checks the `15/16/17 -> player`,
`18/19 -> ally`, `35 -> enemy` split.

## Full character/common state boundary

`observe_live_game.py` runtime snapshots now include the complete raw
`0x4A1B68` character table (512 x 0x48 bytes) and the raw `0x4B0770` common
record (0x2A8 bytes). Run `analysis/live-startup-20261029-213531` records both
at the native new-game battle-ready boundary. The checked fixtures are under
`tests/fixtures/native-s00-new-game-entry/`.

`tools/capture_s00_entry_state.mjs` now captures Web only after the three
player principals are committed at `(11,5)/(10,5)/(12,5)`, matching the
corrected native deployment probe. The earlier 18-active-actor boundary fired
during the appearance sequence and is no longer used as an oracle.

The common record is now byte-exact at that boundary: R_00's config gauge
`+0x12 == 60` survives the S00 checkpoint restore, and opcode 74 writes the
native five forced plus five excluded dwords to `0x4B09F0/0x4B0A04`. The
native terminal values are `FF FF 00 00` per dword, not four `FF` bytes.

The transition now preserves the clean 512-record table, merges only S00
deployed records from the checkpoint, applies the native battle-actor rank
increment to character 0, and runs registered `0x407757` name formatting for
the leader and every character whose name has actually been displayed. This
reduces the earlier 16,586-byte table mismatch to the focused boundary above.
Live `0x407757` tracing in `analysis/live-startup-20261030-000504` records the
complete native name-cache set reached by this flow:
`[0,3,32,33,146,147,157,181,182,210,211,234,235,334,474,475,476,477,478,479]`.
Web now resolves dialogue speaker tokens through their GBK source records,
formats each acting AI unit on the `0x4430E0` status path, and executes the
Canvas `0x42CB6D` name call.

The full actor table is reset with registered `0x442613` for all 115 slots.
AI ordering is built from all 115 records, so unused `+0x0B` bytes remain
`FF`. Status-one rows receive native `FF/FF` coordinates and class-empty rows
belonging to the ally side receive action state 7. The AI budget path now uses
actor `+0x04` for `0x438178` and the real `0x4AE4E0` movement table.

The complete player-final comparison is now closed. The checked Web capture
matches all `512 x 0x48` character bytes, all `115 x 0x24` actor bytes and the
full `0x2A8` common record with zero differences. This includes the implicit
Cao Cao character maxima of 117 HP / 33 MP. The earlier deployment snapshot is
retained as a diagnostic because polling can observe part of the NPC phase.
