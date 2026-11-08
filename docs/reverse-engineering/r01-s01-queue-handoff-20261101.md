# R_01 segment continuation and S_01 entry (2026-11-01)

This closes the queue boundary after the S00 victory handoff. It is based on
the shipped `R_01.eex` tables, the registered native functions, and the broken
standalone slot-6 restore that exposed the Web-side control-flow error.

## Native control flow

`R_01.eex` has eight segment tables at `0x0A`. Segments `0..6` each contain a
single unconditional opcode-2 marker branch:

```text
0/0 霸王诞生
1/0 废立少帝
2/0 王允之死
3/0 曹操起兵
4/0 徐州之战
5/0 军事会议·汜水关战前
6/0 军事会议
```

Segment 7 contains the event-gated branches. Branch `7/0` is selected only
when opcode 7 finds and consumes `DAT_004AE4C0`. Native `0x41973C` case 3
writes that byte to one after the valid sortie/party path.

The selected `7/0` body is:

```text
opcode 8  mode 0
opcode 20 sortie dialogue
opcode 6  party setup mode 0, limit 1
opcode 29 flush
opcode 36 music 0xFF
opcode 13 terminateScript
```

`0x4143AE` returns status 7. `0x4105A8` records the mode-7 flag while walking
the current row; once the row boundary is exhausted, `0x4180C1` increments
common byte `+7` through `0x418E30` and reloads through `0x417ED2`. The
selector therefore moves from 2 (`R_01.EEX`) to 3 (`S_01.EEX`).

## Web correction

`resumeNativeCampaignSave()` previously returned after the first opcode-0
program boundary whenever the handler status was not 7. It advanced the
campaign segment but never called `0x4100A1`'s next-segment selection. The
host now continues only when the completed segment actually advanced to a new
segment and a branch predicate selects there. If the segment did not advance,
alternative object/event branches remain pending instead of being executed
serially.

For a standalone mode-4 slot-6 restore, the Web now executes:

```text
0:0 1:0 2:0 3:0 4:0 5:0 6:0
```

and stops at segment 7 with `pendingProgram: false`, waiting for the native
sortie event byte. Writing `DAT_004AE4C0 = 1` selects `7/0`, increments the
selector to 3, loads `S_01.EEX`, and enters map 1 with `battleStarted: true`.

## Verification

The focused checks are TypeScript compilation, script-queue/save-route unit
tests, the standalone slot-6 chain/entry E2E, the campaign predicate matrix,
the S00 victory handoff E2E, and the R_01 story presentation E2E.

This closes the R_01 segment chain and R_01-to-S_01 entry boundary for the
checked native save and shipped script tables. It does not claim later S_01
turns, victory/defeat progression, or other campaign routes.

## S_01 actor-table differential (continued)

The campaign entry now has a reproducible actor differential:

```text
node tools/capture-r01-s01-web-state.mjs --out analysis/r01-s01-web-state.json
node tools/compare-r01-s01-actors.mjs \
  --web analysis/r01-s01-web-state.json --seconds 455
```

The first comparison exposed a porting error in `0x41885A`. The original
instruction sequence at `0x4189A3` restores the saved `count / 4` value and
sums the descending-sorted middle slice; it does not continue from the stale
cursor left by the sort loop. With seven selected party members at level 9,
native `0x41885A` therefore returns 9, while Web returned 0 and clamped the
level base to 1. This caused every static and auxiliary enemy to gain six too
few levels during `0x44CC85`.

The corrected implementation reduces the unaligned 35-actor differential from
35 mismatching slots to 7. The unaligned differences are:

- seven reserve units called by opcode 78 are one branch ahead of the sampled
  native state, leaving `actionMode` 1 versus native 2 at the 455-second
  observation point. The native trace stops for input after opcode 90; Web's
  `skipStory` capture continues through opcode 78. This is an execution-time
  alignment difference, not evidence that their final branch values differ.

These remain open. The differential command is the regression gate for the
entry state; it is not a claim of complete battle-loop parity.

The difference is resolved by running Web to the same input boundary as the
captured native process. At native second 455 the original is stopped after
opcode 90. The capture tool supports the same boundary:

```text
node tools/capture-r01-s01-web-state.mjs \
  --stop-after-opcode 90 \
  --out analysis/r01-s01-web-state-aligned-455.json
node tools/compare-r01-s01-actors.mjs \
  --web analysis/r01-s01-web-state-aligned-455.json --seconds 455
```

The aligned result has **zero differing fields across all 35 active actors**.
`skipStory` continues into opcode 78 after that boundary, which explains the
seven temporary `actionMode=1/2` values in the unaligned capture.

The live player-boundary run `analysis/live-startup-20261101-141356` reaches
the same state after the S_01 intro branches and captures the
`campaign-player-ready` actor table before sending player input. A direct
comparison against the Web opcode-90 capture also reports zero differences:

```text
node tools/compare-r01-s01-actors.mjs \
  --web analysis/r01-s01-web-selected-baseline.json \
  --native analysis/live-startup-20261101-141356/events.jsonl --ready
```

The reproducible client-capture path must enable campaign readiness, player
action tracing and party selection together:

```text
python docs/reverse-engineering/tool-sources/observe_live_game.py \
  --open-load --load-slot 6 --complete-load-rpc --confirm-load \
  --capture-loaded-runtime --allow-non-battle-load \
  --campaign-player-ready --trace-player-action \
  --open-party-by-toolbar --confirm-loaded-party \
  --select-party-candidates 7 --advance-story \
  --advance-story-until-player --advance-battle-text \
  --select-player-slot 0 --select-player-click-count 1 \
  --select-player-idle-delay 2 --new-game-final-snapshot-delay 2 \
  --window-size 974x881 --window-capture client --background \
  --disable-native-exception-trace --seconds 1200
```

`analysis/live-startup-20261102-015007/native-player-selected.png` is the
resulting `968x832` client capture (`captureBackend=client`). The four
`id=1387` child buttons are enumerated right-to-left; the observer now chooses
the minimum client `rect.left`, which is the native 出兵 command. The earlier
first-item choice opened 卖出 and is preserved only as a rejected attempt.

At this boundary the seven selected party actors are present and idle with
`actionMode=7`; the independent check is their complete actor bytes, not a
host-derived assumption that manual units must use mode 1. The subsequent
native mouse probe reached the battlefield hover surface, but the first click
did not produce a selection/action-path transition in the observation window,
so the actual first-turn input boundary remains open.

The 2026-11-07 Web differential closes the corresponding input-path harness
gap. `tools/capture-r01-s01-web-state.mjs --native-select-click` now drives
the Canvas pointer path instead of calling `debugSelectSlot`; the latter had
already forced the post-movement menu state and could hide fresh-selection
regressions. With hover cleared after the click, the live S_01 result is
`selected=true`, `actionMenuReady=false`, 48 movement cells and three attack
cells. The pointer transaction is therefore exercised separately from action
menu entry. Later native AI/player-turn boundaries remain tracked in the
current capture section rather than being inferred from this input check.

## Native formation records and opcode 75

The live observer now exposes the S_01 configuration records at `opcode 68`.
The native record table immediately before `0x412230` is byte-identical to the
Web table: record 0 is unit 0 at `(7,0)` and records 1..6 are sentinel entries
with zero coordinates. The native formation is therefore not inherited from
the save.

S_01 writes the formation through opcode 75 (`0x415E31`):

```text
record 0 -> (19, 9)
record 1 -> (18, 8)
record 2 -> (18,11)
record 3 -> (18, 9)
record 4 -> (18,10)
record 5 -> (19, 8)
record 6 -> (19,11)
```

The Web runner previously treated opcode 75 as an accepted preprocessed setup
marker and never wrote the record. It also normalized the fifth parameter to
true for every value except `0xFFFF`; native uses the raw value's truthiness.
S_01 passes zero, so native writes only direction bits (`0x10` for direction
3), while Web wrote `0x14`. Bit 4 makes `0x442B03` skip deployment and leaves
the actor at status 1 with `(0xFF,0xFF)`.

The runner now calls `nativeEexMapObjectHandler`, writes the native record
coordinates/direction/flag-bit order, and no-ops only while replaying a captured
S00 checkpoint. A focused handler/runner test covers this path.

`tools/probe-native-actor-placement.py` independently invokes the original
`0x43F040` with shipped S_01 terrain and movement data. With the old
pre-formation inputs it returns exactly the former Web coordinates, proving
the placement search itself was not the source of the coordinate error.
