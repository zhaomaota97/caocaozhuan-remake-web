# Scenario entry parity - 2026-10-29

## Scope

The S01-S57 startup path is no longer compared against the pre-script
`native-units` template. `tools/capture-native-scenario-entry.py` starts each
scenario from its captured pre-map interpreter state, installs the actual map
and DATA tables, executes the original root branch after opcode 39, and records
the initial/final 115 x 36-byte actor tables, occupancy, terrain, terrain
overlay commands and scripted-actor placement calls. UI, waits, resource
drawing and other presentation sinks are replaced only after their native state
writes have been preserved.

`tools/verify-scenario-entry-parity.mjs` loads the same scenarios in Web and
compares map identity, all 115 actor records at scenario construction and after
the opening script, every occupancy byte, every terrain byte, the ordered
terrain and scripted-actor command traces, the executed EEX command sequence,
the parsed dialogue segments, ordered show/move commands and `0x4591A1`
placement arguments/return values. The latest checked full run is
`analysis/scenario-entry-parity-1793691687746.json`: all 57 native scripts
completed without an exception and all 57 Web scenarios matched every compared
field with zero failures.

## Native findings and Web corrections

- The direct-entry loader captured the runtime mode after `renderer.load()`.
  Native `0x42B95E` startup calls `0x40BE00(0x4AC63C,0)` first, so that capture
  stored zero instead of the scenario checkpoint's mode 3. The loader now
  snapshots the expanded native state before startup and reinstalls it after
  all S_01-S_57 initialization. S_07 and other mode-gated movement paths now
  execute the correct opcode-50 branch.
- Opcode 85 calls `0x41591C -> 0x4591A1`, not opcode 50's
  `0x4132D4 -> 0x459487`. The runner keeps those paths separate. A unit test
  rejects routing opcode 85 to `moveActor`, and the verifier compares every
  `0x4591A1` unit, coordinate, direction and return value.
- The native scenario capture now records `0x442718`/`0x406690`/`0x443140`
  actor-flag writes and every `0x4591A1` entry. Full recapture removed stale
  fixture-only differences, including S_18's retired actor flags.
- `npm run audit:eex-handler-routes` maps every registered native function
  address back to the 108-opcode semantics table and checks each direct-native
  runner case for its expected root handler. It currently covers 2,269
  registered functions and 88 runner cases with no cross-handler routing. This
  is a static route audit, not dynamic proof of each handler's side effects.

- The Web loader previously rebuilt the captured scenario prefix and then ran
  the complete root branch again, repeating opcodes 68/69/70/71/75. S01-S57 now
  resume at the command immediately after native opcode 39.
- Scenario configuration records at `0x492F90 + 0x2044 + slot * 0x40` were
  stored in the same field as the persisted scenario-object records. They are
  now separate (`nativeScenarioConfigRecords`); opcodes 69/70/72/76/78 consume
  the runtime configuration table while save serialization retains the object
  table.
- `0x45A80F` does not filter by actor facing. It calls `0x43FC1A`, which returns
  actor `+0x05` when below four and zero otherwise. Area effects and area
  retirement now use that selection class. This corrected scripted HP changes,
  including the six S01 units reduced by 50.
- `0x457428` has three distinct paths: direction-only (`target == 0xFFFF`), a
  living target, or no target. A missing non-sentinel target must not enter the
  direction-only path. The previous implementation wrote direction `0xFF` for
  missing targets.
- Opcode 79 now forwards all three native presentation flags through
  `0x415F65` into `0x457428`. The previous host path discarded transition,
  setup-refresh and completion-refresh flags and hardcoded them.
- The `0x457428` host now executes its `0x45503F` setup call against the live
  `0x4B4250` view record and copies the resulting camera dwords back to the
  renderer. Setup and completion waits now run through a host `waitTicks` sink
  at the native call sites, so each enabled branch waits 8 ticks and an early
  facing-unchanged return waits zero. The former host waited 8 ticks
  unconditionally after the call.
- `0x4146D4` mode-zero scenario presentation uses tag 7 as the `0x459D8B`
  presentation mode. Tag 3 belongs to the area relation field. Single-target
  appearance modes now use the traced tag-7 value.
- `0x459487` restores actor coordinates `+9/+10` through `0x45B6D0` and restores
  action mode `+0x0E` through `0x442669`. Both host calls now execute instead of
  returning inert placeholders. The scripted-path target is captured during
  the native `0x43AD1C` handoff before that restoration.
- `0x45AA5C` writes effect bytes 0-5 to actor `+0x18..+0x1D` and effect 6 to
  `+0x1E`. Web previously updated only the view model, leaving saved/runtime
  actor bytes unchanged.
- Opcode 77's optional pair has native order `effectKind=optionalEffect`,
  `value=mapped(optionalKind)`. Web previously reversed those two arguments,
  producing valid-looking but incorrect actor modifiers.
- Area retirement uses `0x43FC1A` against live actor coordinates and status,
  not cached view-side direction.
- The native scenario probe now initializes all 250 five-byte overlay records to
  `0xFF`. The earlier zero-filled BSS made every first S07 `0x456140` call fail
  to find a slot, creating 45 false terrain differences instead of proving a
  Web defect.
- Controlled opcode 18 choices now select the script's declared default option,
  matching the Web `skipStory` path. S30 had been compared against an oracle
  that always returned option 1 while Web used option 2, which changed the
  following actor, occupancy and terrain branch. Native `0x411DB9` clears the
  low word when EEX tag 2 is `0xFFFF`, so `0x42DE12` receives default `0`; the
  Web runner previously forwarded `0xFFFF` even though both normalized to the
  first row. The call argument is now `0` as well.
- Opcode 76 mode 1 uses its third tag-4 value as the battle actor index; tag 2
  is ignored in this mode. Web previously tested tag 2 (`0xFFFF`) as the slot,
  so the S37/S55 slot-0 entrances never ran.
- When a status-1 deployment record has `+6/+7 == 0xFF/0xFF`, `0x459487`
  restores `+9/+10` through `0x45B6D0` and searches from that entrance pair.
  Web now seeds the scripted path from the restored pair only for that hidden
  placement case. This corrected S29 and preserved already placed actors.
- Direct S01-S09 entry uses the captured post-opcode-39 runtime mode. The
  legacy `Sv0Nd` payload is still loaded for character/scenario data, but it no
  longer overwrites checkpoint bytes `+0x2DA/+0x2DB`; S07's mode must remain 3
  for opcode 50 to take `0x4132D4`'s battle branch.
- `0x413EFB` opcode 33 always restores for action 1. Its fourth argument is the
  `0x4567C1` camera-center flag, not a condition for skipping restoration.
- Opcode 3 (`0x4112DF`) is an interpreter control status (`6`) used as the
  `else` branch of a consecutive conditional chain. Web previously treated it
  as unconditionally false, then incorrectly as unconditionally true. The EEX
  runner now tracks whether the preceding sibling conditional matched, executes
  opcode 3 only when it did not, and resets that state after the else branch.
  This corrected S_41's two missing conditional dialogues and S_33's one extra
  else dialogue.
- S_44 exposed a host-only replay after `0x4146D4`. Native `0x459D8B` records
  mode `2`, then mode `1`, then four ordered mode-`0` transitions for units
  35/76/78/88; those final single-target calls set actor `+0x0E = 3`. Web's
  browser-timer replay of the earlier mode-1 area ran after those calls and
  reset the same four actors to `1`. The timer replay is removed. Deferred
  mode-one areas are now re-evaluated only by a real subsequent movement step;
  no call absent from the native link sequence is manufactured. The added S_44
  fixture checks the complete actor table and now matches `0/115` actor
  mismatches. The post-fix full matrix
  `analysis/scenario-entry-parity-1794009198956.json` has
  `scenarios=57 failures=0`.

## Reproducible evidence

- Native execution:
  `python tools/capture-native-scenario-entry.py`
- Native/Web differential:
  `node tools/verify-scenario-entry-parity.mjs --url=http://127.0.0.1:5175`
- Non-default choice differential:
  `node tools/verify-scenario-entry-parity.mjs --choice=1 --native=analysis/native-scenario-entry-choice1 --scenario=33 --url=http://127.0.0.1:5175`
- Ordered multi-choice native capture:
  `python tools/capture-native-scenario-entry.py --scenario 42 --choice-sequence 2,2,2`
- Ordered multi-choice differential:
  `node tools/verify-scenario-entry-parity.mjs --scenario=42 --choices=2,2,2 --native=analysis/native-scenario-entry-multi-choice-s42-222 --url=http://127.0.0.1:5175`
- Focused checked-in fixtures:
  `python tools/export-scenario-entry-fixtures.py`
- Focused E2E:
  `npx playwright test tests/e2e/native-scenario-entry-parity.spec.ts --workers=1`

The focused fixtures currently cover S01, S03, S06, S07, S10, S17, S27, S29,
S30, S33, S37, S38, S41, S44, S47, S50 and S55. Each fixture compares the complete
initial actor table, final active actor rows, occupancy and terrain; fixtures
with captured dialogue traces also compare every parsed dialogue segment. The set covers
area HP/retirement, orientation,
post-map fire terrain, runtime configuration separation, status flags,
presentation mode, deployment-start movement, default-choice branching,
mode-1 appearances and mixed scripted-actor handoffs.

S_33 and S_41 also have native choice-1 and choice-2 captures under
`analysis/native-scenario-entry-choice{1,2}`. `native-scenario-choice-parity.spec.ts`
loads those four fixtures through the debug-only Web choice override and verifies
the complete actor/occupancy/terrain tables plus every dialogue segment.

S_42 provides the first ordered multi-choice closure. With sequence `2,2,2`,
native control flow reaches three consecutive opcode-18 calls, all with default
`0` and selected result `2`; Web matches all 115 actor rows, occupancy, terrain,
terrain commands, executed EEX opcodes, 40 dialogue segments and the ordered
choice trace. The checked fixture is
`tests/fixtures/native-scenario-entry-multi-choice-s42-222/`. The debug-only
`choices=2,2,2` query and native `--choice-sequence 2,2,2` use the same
call-order rule; the older `choice=N` query remains a global override for
single-choice captures. A second S_42 capture with sequence `2,1` stops after
the second choice and matches its two-result trace, proving that the second
override is selected by call index rather than reapplying the first value.

The broader choice-2 sweep also corrected the scenario probe's partial
`0x441744` replacement. Its actor-mode reset loop compares candidate `+0x08`
with the retiring actor's `+0x04`; it is not a same-side scan. The old
approximation produced three false S_17 actor-mode differences. The probe now
follows the pseudocode comparison, and Web applies the same conditional
`+0x08 = 0xFF`, `+0x0E = 1` writes when the candidate mode is `0` or `4`.
After recapturing all scripts, the ordered choice-2 differential
`scenario-entry-parity-1793481760883.json` has zero failures across S01-S57.
The corrected S_17 state is pinned by
`tests/fixtures/native-scenario-entry-multi-choice-s17-2121/` and the focused
choice E2E.

Choice-1 and choice-3 matrices were recaptured after the retirement-probe fix.
An initial choice-3 run produced eight apparent failures, but every affected
choice had only two rendered options; the old probe nevertheless returned row
three, a result the native UI cannot produce. The probe now counts the actual
lines passed to `0x42DE12`, rejects an injected row outside `1..optionCount`,
and applies the script default exactly as the Web path does. New captures
record `optionCount`, and the verifier compares it when present. The validated
runs `scenario-entry-parity-1793482480961.json` (all choice 1) and
`scenario-entry-parity-1793483244495.json` (all choice 3) each have zero
failures across all 57 scenarios.

S_42's reachable multi-choice tree is now exhaustive for the controlled opening.
Its first node has two rows; row two reaches a two-row second node; row two
again reaches a two-row third node. The three real paths `2,1`, `2,2,1` and
`2,2,2` all match complete native state and traces. Injecting `2,2,3` is
out-of-domain at the third node, and both sides fall back to its default row,
also with zero differences. Fixtures and browser tests pin `2,2,1` and the
`2,2,3` fallback in addition to the prior `2,1` and `2,2,2` paths.

## Remaining boundary

The native probe is a controlled scenario-entry oracle, not a complete campaign
playthrough. It supplies captured pre-map interpreter state and default
configuration, replaces presentation resources and waits, and does not claim
cross-scenario progression, arbitrary multi-choice command history or final
campaign state. S_42 verifies ordered multi-choice dispatch for its three-call
opening path, but this is not generalized to choice-bearing scripts reached
through later campaign state. Static opcode-18 counts are not treated as a
coverage claim. The current controlled S_01-S_57 entry matrix has no remaining
actor, occupancy, terrain, EEX, dialogue, choice, show/move-command or
`0x4591A1`-placement differences. Later campaign-state scripts, arbitrary turn
histories and live presentation sinks still require their own native traces.
The shipped corpus contains 110 static opcode-85 sites. The default entry route
reaches two S_33 early-return cases. A controlled follow-up now places S_33
unit 83 after the normal opening and closes the successful direct branch of
`0x4591A1`: return value, placed actor record, changed occupancy cells, all 115
runtime config records and the placement trace match the native oracle exactly. Evidence:
`analysis/native-unit-placement-success/S_33.json` and
`npm run verify:native-unit-placement-web`.

S_57 unit 163 exercises the transition-capable branch through actor type
`0xA3`. Its return value, placed actor record, occupancy delta, config table
and complete ordered call sequence match: camera centering, sound, twelve
resource/slice transactions, the first-slice double close, wait scheduling and
roster refresh. Evidence:
`analysis/native-unit-placement-transition/S_57.json`. The remaining boundary
is the actual indexed pixel output of each transition slice; the current
differential proves control flow, state and call arguments, not color-for-color
surface identity.

The placement probe now accepts `--placement-resource` and
`--placement-resource-frame`, and injects the selected UNIT_SPC frame into the
48x48 buffer passed to every `0x45137C` call. All twelve indexed buffers match
Web by FNV-1a hash and nonzero-pixel count. The native-draw probe also injects
the ten verified MARK mask rows from `unit-terrain-masks.json`. At S_57
`(31,20)`, terrain 9, the post-`0x430A07` buffers match for all twelve
slices; this exposed and fixed the Web view still using the pre-`0x44274C`
coordinate when selecting the terrain mask. Native mask output and Web slice
RGBA also match for all twelve slices after applying the native palette channel
order and transparent index zero. Web's final Canvas composition is separately
checked against an explicit alpha rule for all twelve slices. The remaining
boundary is not placement drawing itself: it is the absence of a native
battlefield-tile/background buffer captured alongside this placement oracle.
Background parity therefore remains covered by the separate map/tile
verifiers rather than this cross-system fixture.
