# R_01/S_01 fixed-seed turn parity

Captured native evidence:

- `analysis/live-startup-20261107-081144`
- `analysis/live-startup-20261107-131927` (second command-109 boundary)
- native command `--load-slot 6 --seed-rng 987654321 --post-player-command 109`

Matching Web evidence and diff:

- `analysis/r01-s01-web-turn-story-speaker-final.json`
- `test-results/r01-s01-seeded-turn-diff-story-speaker-final.json`
- viewport-matched Web capture:
  `analysis/r01-s01-web-turn-native-height.json`
- viewport-matched diff:
  `test-results/r01-s01-seeded-turn-diff-native-height.json`
- two-turn Web capture:
  `analysis/r01-s01-two-turn-web-effect39-fixed.json`
- second-turn diff:
  `analysis/r01-s01-two-turn-second-effect39-fixed-diff.json`

Both runs finish the same first turn with RNG `587509361`. The final
`characters`, `common` and all `0x73` `actorRecords` regions are byte-exact.
This includes attack targets, counterattacks, HP/MP, actor flags, action mode,
equipment XP/levels and character name-cache bytes.

Reproduce the regression with:

```text
npx playwright test tests/e2e/r01-s01-fixed-seed-turn.spec.ts --workers=1
```

The test loads `Sv06d/e + R_01`, completes the native party chooser, seeds RNG
`987654321`, advances two turns and compares both native actor snapshots.

## Second-turn effect-39 correction

Capture `analysis/live-startup-20261107-131927` extends the same seed through
the second command-109 boundary. The first turn remains byte-exact. On turn two,
`0x42378D` selects effect 39 and `0x43C548` mixes two actor records: `this` is
the current target (HP cap and proc threshold), while `FUN_0043F5E3` reads the
power of `param_2`, the selected source slot. Web previously used the target
record for both and healed slot 17 to `58`; native heals to `59`, then the final
3-damage hit leaves native HP `56` instead of Web `55`. The reverse-value input
now carries explicit power record/slots, and the Web two-turn capture reaches
RNG `588577131` at zero-based turn `2`.

After the correction, second-turn `characters`, `common` and all `0x73`
`actorRecords` are byte-exact. Character and common records also remain exact
from the first turn. The 1266-byte battle-state page is exact after excluding
only `+0x05` (`0x406730` animation phase) and `+0x18` (weather frame phase).
At the capture's `1280x672` client height, both camera dwords match; remaining
`mapView` differences are host desktop/work-area and transient presentation
fields.

## Battle HUD activation boundary

R_01 can register S_01.EEX and open the native party chooser while the
campaign story header is still presenting. Toolbar ownership and map-title
ownership therefore use separate gates: an active campaign story header keeps
the full R_01 presentation, while direct S_NN checkpoints may expose the
compact toolbar after their EEX opening even before attleStarted is set.
Campaign activation still occurs only after 
ativeCampaignBattlePrepared and
runtime mode 3.


01-s01-campaign-resume verifies that the pre-sortie map name comes from the
story header and not a battle title. The two-turn fixed-seed E2E verifies the
real S_01 battle HUD with compact tools and story labels cleared. The native
IMSG table is indexed directly by S-file number: S_00 is Yingchuan and S_01 is
Sishuiguan. The pixel-exact S_01 toolbar fixture rejects a zero-based remap.

## Corrections required for the match

1. `0x40C28C` calls `0x407FE7` for equipment slots 0 and 1 after level
   normalization. The EEX character-state host previously ignored those calls.
   A live native oracle at class 9 / level 9 / lower-tier flag 1 returns item
   `3`, tier `2`, XP `0` for slot 0 and item `38`, tier `2`, XP `0` for slot 1.
   `nativeAutoEquipCharacterSlot` now clamps the tier one step below its normal
   value without changing the rank cohort.

2. The AI effect plan selected `slot 16 -> effect 10 -> slot 35`. The native
   `0x4251E1` availability bit was incorrectly ANDed with the result of
   `0x420422` in the browser adapter. In native control flow, argument 4 to
   `0x420422` only selects rejection feedback; it does not suppress the
   function's 1/0 target predicate. Removing that second gate makes the effect
   execute through the native controller.

3. AI scoring calls `0x43BFAA` with the full `0x43B73F` hit chance. The browser
   magnitude helper had a simplified chance path, producing a 100% hit and
   consuming an extra jitter draw. Scoring and execution now pass the complete
   `0x43B73F` result. The fixed-seed native oracle at the pre-turn state returns
   chance `0` and one RNG advance, matching the browser after the correction.

4. Story dialogue uses `0x42D5F1 -> 0x407757` to write character `+0x37..+0x47`.
   Those cache writes survive scenario expansion in native. The browser now
   rebuilds the transient table only from current chapter speaker tokens using
   immutable DATA source names, then reapplies native available/active actor
   formatting. No non-native cache records remain.

## Remaining raw-state deltas

The same diff still reports timing/viewport fields:

- state `+0x05` is the native `0x4B3D0D` animation phase (0..7).
- state `+0x18` is the four-frame weather animation phase.
- With the host viewport adjusted to the native battlefield client height
  (`--viewport 1280x672`), `mapView` falls from 12 byte differences to 6. Both
  camera origins match at `x=0`, `y=192`, proving the center-and-clamp path is
  identical. The remaining dwords are desktop work-area/source dimensions and
  two UI timing globals, not gameplay or camera selection.

These fields are not used to claim parity. Gameplay records are byte-exact;
the timing/viewport boundary remains explicit.

## Third-turn fixed-seed closure (2026-11-08)

Native capture `analysis/live-startup-20261108-060727` reaches the third stable
command-109 boundary. The matched Web capture is
`analysis/r01-s01-three-turn-web-zero-damage-facing-fixed.json`; the differential
is `analysis/r01-s01-three-turn-zero-damage-facing-fixed-diff.json`. At
zero-based turn `3`, both sides have RNG `3234693653`. Character, common and all
`0x73` actor records are byte-exact.

The focused native facing trace is
`analysis/live-s01-third-turn-facing-trace.json`, generated by
`tools/extract-s01-third-turn-facing-trace.mjs` from the lightweight
`--trace-ai-attacks` hooks. It records the permanent slot-17 orientation after
attacks 42 and 43, then the prefix restore and final flag restore after attack
44, ending at direction `1` / flag `8`.

Two native call-flow details were exposed while closing the final two actor
bytes:

1. In `0x40639A`, the second `0x407A09(..., 0x2C)` call reads the character
   record at attack-context `+0x08`. `0x4061FC` derives that pointer from the
   attacking unit id at `+0x04`; it is not the defending character already read
   through `0x45F670`. Web previously used the defender for both equipment
   predicates.
2. In `0x4044E9` cases `0x0D/0x0E`, a living target that took neither HP nor MP
   damage is oriented through `0x435829(defender, attacker)`. This write is not
   restored. Web treated every attack-facing write as temporary, so slot 17's
   zero-damage orientation from attacker 43 was overwritten before attacker 44
   used direction `2`. Native finishes slot 17 at direction `1`, flag `8`; Web
   now produces the same bytes.

The state page differs only at `+0x18` (four-frame weather phase); the documented
`+0x05` animation phase was zero in this capture. Camera dwords `[4..12)` match.
The remaining `mapView` bytes are host desktop/work-area and transient
presentation fields, not camera selection.

At third-turn closure, `tests/e2e/r01-s01-fixed-seed-turn.spec.ts` exercised all
three turns and checked the complete character/common/actor regions against
native. The next section extends the same test to a fourth turn. The later
fixed-seed progression item remains open for additional turns, later scenarios,
and story/AI state combinations beyond this captured S_01 path.

## Fourth-turn fixed-seed closure (2026-11-08)

Native capture `analysis/live-startup-20261108-070816` extends the same seed
through the fourth command-109 terminal. The matched Web capture is
`analysis/r01-s01-four-turn-web.json`; the differential is
`analysis/r01-s01-four-turn-web-diff.json`. Both sides reach RNG `129175155`
with zero unsupported leaves.

All character bytes, common bytes and `0x73` actor records are byte-exact.
Slot 17 is now dead at HP `0`, direction `2`, flag `0` on both sides. The state
page differs only at animation/weather phase `+0x05/+0x18`; camera dwords
match. This confirms that the third-turn facing correction remains stable when
the target is retired on the following side pass.

The E2E now advances four turns and checks every complete gameplay table. This
extends but does not close the later-turn/later-scenario open scope.

## Fifth-turn fixed-seed closure (2026-11-08)

Native capture `analysis/live-startup-20261108-102149` extends the same seed
through the fifth command-109 terminal. Both sides finish at zero-based turn
`5`, RNG `1196232886`, map `1` and zero unsupported leaves. Character, common
and all `0x73` actor records are byte-exact. The state page differs only at the
documented animation/weather phase bytes `+0x05/+0x18`; camera dwords `[4..12)`
match. The remaining `mapView` differences are host desktop/work-area and
transient presentation fields.

The first failing difference was native slot 42 at `8 HP` versus Web slot 42
at `0 HP`. A native `0x43BC4B` probe at the fourth player boundary returns base
damage `78` for `slot 15 -> slot 42`, while slot 42 has `68 HP`; therefore the
Web result was not a damage-formula defect. Web target scores then exposed a
tie: slot 42 and slot 44 both score `79`. Native `0x438965` keeps the first
candidate on equal scores (`local_10 < score`, not `<=`). The candidate order
must therefore come from the ordered `0x436586` shape walk.

Web had sorted range cells by map index in `nativeFillAiAttackRange`. Slot 15's
native shape order is `down (44), left (42)`, but map-index sorting changed it
to `42, 44`, so Web attacked the wrong target and every later actor/RNG/weather
result diverged. `nativeFillAiAttackRange` now preserves
`nativeOrderedShapeOffsets` order, while shape 10 still enumerates the complete
map and shape 11 remains empty. The focused AI unit test covers an equal-score
down/left pair and requires the down candidate.

The `0x40639A` counter path also now invokes the full registered
`0x436586`-equivalent shape, occupancy and preferred-target selection instead
of the previous distance-only shortcut.

Evidence:

- `analysis/live-startup-20261108-102149`
- `analysis/live-startup-20261108-124845` (`native-ordinary-base-damage-probe`)
- `docs/native-main/pseudocode/00438965.c`
- `docs/native-main/pseudocode/00438a20.c`
- `tests/unit/ai.test.ts`
- `tests/e2e/r01-s01-fixed-seed-turn.spec.ts`

The fixed-seed E2E now advances five turns and passes all complete gameplay
tables. This extends but does not close the later-turn/later-scenario open
scope.

## Sixth-turn fixed-seed closure (2026-11-08)

Native capture `analysis/live-startup-20261108-193657` extends the same seed
through the sixth command-109 terminal. Both sides finish at zero-based turn
`6`, RNG `10606773` (`0x00A1D8B5`), map `1` and zero unsupported leaves.
Character, common and all `0x73` actor records are byte-exact. The state page
differs only at the documented animation/weather phase bytes `+0x05/+0x18`,
and camera dwords `[4..12)` match.

The only Web/native actor difference was slot `42` actor byte `+0x0D`: native
`0` versus Web `8`. Slot 42 reaches HP zero on this turn. Native
`0x44CC03` invokes `0x441744(actor,0,0)` for each defeated row, and that
function calls `0x443120(actor,3)`, zeroes `+0x1E`, updates the terminal
character counter and finally executes `0x43FD34(actor,0)`. `0x43FD34` clears
mirrored-presentation bit `0x08`. The Web opcode-84 cleanup previously wrote
status 3 and `+0x1E` directly, bypassing that retirement tail.

The cleanup now enters the already registered retirement-state implementation,
and the end of each side pass enforces the native invariant that a status-3
actor cannot retain bit `0x08`. The focused E2E advances six turns and
requires complete character, common, actor, state-page and camera parity.
Evidence:

- `analysis/live-startup-20261108-193657`
- `analysis/r01-s01-six-turn-web-debug.json`
- `docs/native-main/pseudocode/0044cc03.c`
- `docs/native-main/pseudocode/00441744.c`
- `docs/native-main/pseudocode/0043fd34.c`
- `tests/e2e/r01-s01-fixed-seed-turn.spec.ts`

## Seventh-turn fixed-seed closure (2026-11-08)

Native capture `analysis/live-startup-20261108-202343` extends seed
`987654321` through the seventh command-109 terminal. The state reaches
zero-based turn `7`, RNG `1862748578` (`0x6F0749A2`), map `1`, turn limit `20`
and zero unsupported leaves. Character, common and all `0x73` actor records
match byte-for-byte. The state page still differs only at the documented
animation/weather phase bytes `+0x05/+0x18`, and camera dwords `[4..12)` match.

The seventh boundary required no additional gameplay correction after the
sixth-turn retirement-tail fix. The focused seven-turn E2E now advances the
same save and party transaction through this boundary and passes every raw
table assertion.

Evidence:

- `analysis/live-startup-20261108-202343`
- `analysis/r01-s01-seven-turn-web-debug.json`
- `tests/e2e/r01-s01-fixed-seed-turn.spec.ts`

This extends verified fixed-seed progression to turn seven. Later turns and
later scenarios remain inside the open progression scope.

## Eighth-turn fixed-seed closure (2026-11-08)

Native capture `analysis/live-startup-20261108-204910` extends the same seed
through the eighth command-109 terminal. The state reaches zero-based turn `8`,
RNG `2588520780` (`0x9A49B14C`), map `1`, turn limit `20` and zero unsupported
leaves. Character, common and all `0x73` actor records match byte-for-byte.
The state page again differs only at `+0x05/+0x18`, and camera dwords match.

The eighth boundary also required no additional gameplay correction. The
focused E2E now advances eight turns and covers every raw table at both new
terminals.

Evidence:

- `analysis/live-startup-20261108-204910`
- `analysis/r01-s01-eight-turn-web-debug.json`
- `tests/e2e/r01-s01-fixed-seed-turn.spec.ts`

Later turns and later scenarios remain inside the open progression scope.

## Ninth-turn fixed-seed closure and effect ordering (2026-11-08)

Native capture `analysis/live-startup-20261108-211342` reaches the ninth
command-109 boundary at RNG `3765667860` (`0xE0738814`), map `1`, turn limit
`20` and zero unsupported leaves. Character, common and all `0x73` actor
records match byte-for-byte. The state page differs only at the documented
animation/weather bytes `+0x05/+0x18`; camera dwords match.

The first ninth-turn differential was a target swap between slots 23 and 24.
A late native AI trace showed that actor 22 completes effect 10 against slot
43 before actor 23 is scored. Native `0x43AD1C` calls `0x43DC99`
synchronously, but its Web host is asynchronous. The port had called it
without `await`, allowing actor 23 to choose a target while the effect damage
was still pending. `nativeRunAiActorTurn43ad1c` now awaits the complete
`0x43DC99` target transaction.

The second differential was actor 22's post-effect direction: native `3`
versus Web `2`. `0x441488` establishes the source actor's facing toward the
selected target; effect-only actions never enter the ordinary-strike facing
path that had previously masked this omission. The session host now performs
that facing write after the native target-preview transaction.

Evidence:

- `analysis/live-startup-20261108-211342`
- `analysis/live-startup-20261108-215038` (late AI actor/damage trace)
- `analysis/r01-s01-nine-turn-web-debug.json`
- `docs/native-main/pseudocode/0043ad1c.c`
- `docs/native-main/pseudocode/0043dc99.c`
- `docs/native-main/pseudocode/00441488.c`
- `tests/unit/ai.test.ts`
- `tests/e2e/r01-s01-fixed-seed-turn.spec.ts`

Later turns and later scenarios remain inside the open progression scope.

## Tenth-turn fixed-seed closure (2026-11-08)

Native capture `analysis/live-startup-20261108-225817` extends the same
seed through the tenth command-109 terminal. The snapshot event is
`post-player-followup-command-snapshot` index `9`; the state bytes report
zero-based turn `10`, turn limit `20`, map `1` and no unsupported leaves. The
native RNG is `242288207` (`0x0E71064F`).

The focused ten-turn E2E passed in `372` seconds. Character, common and all
`0x73` actor records match byte-for-byte; camera dwords match; the state page
matches except for the same documented animation/weather bytes `+0x05/+0x18`.
No new gameplay differential appeared at the tenth boundary.

The same audit found and corrected an independent opcode 66/67 defect.
Native `0x411D63/0x411D8E` first execute `0x44C658/0x44C74D`, which may write
row 5/6 through `0x44F840/0x44F880`, and only then compare the selected row
with one. A nonzero `DAT_004B3D09` mode byte short-circuits the scan without a
write. Web now passes the live mode byte, preserves the row writes and performs
the read-after-write comparison instead of using the signal return as the
register value. The queue initializer now also applies the native `0x4865F0`
row lengths with `0xFF` payloads.

Evidence:

- `analysis/live-startup-20261108-225817`
- `analysis/r01-s01-ten-turn-validation.json`
- `docs/native-main/pseudocode/004119e7.c`
- `docs/native-main/pseudocode/00411d63.c`
- `docs/native-main/pseudocode/00411d8e.c`
- `docs/native-main/pseudocode/0044c658.c`
- `docs/native-main/pseudocode/0044c74d.c`
- `tests/unit/scenario-predicates.test.ts`
- `tests/unit/battle-turn.test.ts`
- `tests/e2e/r01-s01-fixed-seed-turn.spec.ts`

Progression after the tenth turn and later scenarios remain open.

## Native capture harness corrections (2026-11-08)

The sixth-turn recapture exposed observer prerequisites rather than Web
gameplay differences:

- `battle_loaded_for_capture` was only assigned inside the optional
  `--capture-loaded-runtime` dump. A successful `--complete-load-rpc` now
  records load completion independently, so the later toolbar/player probes
  cannot remain permanently disabled when the large runtime dump is omitted.
- The campaign player-ready diagnostic could reference an uninitialized
  `input_state` variable. The probe now records either the native input-window
  state or an explicit unavailable result.
- Follow-up stability already accepted
  `--post-player-command-no-confirmation`, but the follow-up confirmation gate
  still required a confirmation dialog. It now uses the same condition as the
  initial boundary: a confirmed command or the explicit no-confirmation mode.
- The UI battle-surface detector did not enable itself for
  `--campaign-player-ready` unless another, unrelated probe was also active.
  Campaign readiness is now a first-class detector input.
- Slot-6 is a campaign save, so its reproducible path must pass
  `--allow-non-battle-load`; otherwise the load can reach battle-shaped actor
  state without restoring the same campaign command context.
- Structural player-state mismatches now emit a
  `campaign-player-readiness-gate` record containing platform activity, the
  native input state and the blocking presentation flags.

`command-109` in this S_01 path presents the native end-all-orders
confirmation. Stable evidence requires a changed turn byte and RNG, live
command byte `0x4B3D09 == 0`, and multiple identical actor-state samples.
Attempts that stopped in command state
`6`, did not advance the turn, or lost the native process before a snapshot are
diagnostic harness traces and are not parity oracles. In particular, several
runs reached the same seven `actionMode=7/flags=0` player rows as the historical
successful boundary but command 109 left zero-based turn `0` unchanged while the
native window changed from 976x643 to 784x514. Those runs do not establish a
sixth-turn snapshot and are excluded from parity evidence.

A follow-up comparison against successful capture
`analysis/live-startup-20261108-102149` found one more concrete distinction.
Five seconds after its command 109, native exposed a visible `#32770` with
Yes/No/Icon controls and the observer confirmed it before the AI turn reached a
stable terminal. Failed recaptures in the current load context never exposed
that dialog, even with an independent isolated-desktop watcher, and instead
changed the root window from `976x643` to `784x514`. The missing confirmation is
therefore downstream of a different native command context, not a dropped click
by the observer. Those captures remain excluded and the next sixth-turn attempt
must start from a load path that reproduces the successful executable state
before command 109.

The source partition was also ruled out as a variable. The native runtime and
Web copies are byte-identical: `Sv06d.e5s` SHA-256
`5EC55240790F3C55BE977A853DA8A779862EFB3311B3171E242FDA21275ABFE3` and
`Sv06e.e5s` SHA-256
`35F6C4BDB916D36EB32A37CD2AFD529ABB5FBEBB4E0A4F3848A60B28E591F3BC`.
The remaining difference is therefore in the native load/command transaction or
host session state, not in different save inputs.

### Premature player-readiness correction

The failed capture `analysis/live-startup-20261108-173036` exposed the actual
observer defect. Its `campaign-player-ready` record contained idle controlled
rows and command state zero, but actor slots `37,38,42,43,44,45` were still at
status `+0x0C == 1`, HP greater than zero and coordinates `FF/FF`. Native
`0x44D427` uses exactly that state for scenario actors that have not yet been
deployed. The successful boundary has no such rows.

The campaign readiness predicate now rejects any nonzero-HP status-one actor
and also requires the configured number of identical player-row samples. This
prevents command 109 from being posted while the native deployment transaction
is still incomplete. The diagnostic record includes the pending slots, and the
focused verifier reproduces the distinction:

The observer emits `campaign-player-deployment-pending` while these rows exist
and `campaign-player-deployment-complete` when the last one leaves status 1.
This makes a future timeout identify whether the native deployment or the
player-command gate is still active.

A second readiness defect appeared after deployment completed. The observer
enumerates both the battle root and a small-map child every polling cycle. The
child has no visible `ToolbarWindow32` or `HexTurnName`, so its
`turnNameVisible=false` result reset the stability counter immediately before
the root produced `true`; the sample count therefore never exceeded one. The
campaign readiness probe now runs only on the window that owns a visible
`ToolbarWindow32`. The two-window alternation is present in both the successful
and failed captures, so this is an observer-state defect rather than a native
game state difference.

Party selection also now completes as one transaction. Whenever
`--select-party-candidates` is supplied, the observer enables
`--confirm-loaded-party`; previously it could select all seven cards, enable the
native confirm button, and then wait forever without sending command 1.

```text
python docs/reverse-engineering/tool-sources/verify_campaign_player_readiness.py
Campaign player readiness gate: success pending=0, premature pending=6
```

Report: `analysis/campaign-player-readiness-gate-validation.json`. The two
captures start from byte-identical loaded actor tables, so this is not a save
difference. The corrected capture is `analysis/live-startup-20261108-193657`;
earlier failed traces remain excluded.

## Twelfth-turn fixed-seed extension (2026-11-09)

Capture `analysis/live-startup-20261109-001445` extends the same
seed-`987654321`, slot-6 `R_01 -> S_01` path through command-109 follow-up
indexes `10` and `11`. The eleventh zero-based turn reaches RNG
`1145498986` (`0x4446ED6A`); the twelfth reaches `2464548805`
(`0x92E607C5`). Both terminal pages are map `1`, turn limit `20`, with command
mode cleared and no unsupported leaves reported.

The focused twelve-turn E2E passed in `8.2m`. Character tables, the common
record, all `0x73` actor records and both turn bytes match byte-for-byte at
each newly captured boundary. The state page matches except for the same
documented animation/weather phase bytes `+0x05/+0x18`; camera dwords match.
The compact proof is `analysis/r01-s01-twelve-turn-validation.json`; the raw
Web result is `analysis/r01-s01-twelve-turn-web-validation.json`.

This extends, but does not close, the later-scenario progression scope.
Uncaptured turns after the twelfth and other scenario/AI state combinations
remain open.

## Thirteenth-turn fixed-seed extension (2026-11-09)

A native rerun in `analysis/live-startup-20261109-073328` first replayed the
previous trajectory byte-for-byte: the initial boundary and follow-up indexes
`1..11` have identical character, common and actor tables. It then captured
follow-up index `12` at zero-based turn `13`, RNG `2652438124`
(`0x9E18FE6C`), with command mode cleared and no unsupported Web leaves.

The focused thirteen-turn E2E passed in `7.9m`. Character tables, the common
record, all `0x73` actor records, turn bytes and camera dwords match at turns
`11`, `12` and `13`. The state page again differs only at the documented
animation/weather phase bytes `+0x05/+0x18`. The compact proof is
`analysis/r01-s01-thirteen-turn-validation.json`; the raw Web result is
`analysis/r01-s01-thirteen-turn-web-validation.json`.

Turns after the thirteenth and other scenario/AI state combinations remain
open.

## Turn-limit terminal input guard (2026-11-09)

The fixed-seed twenty-turn replay reaches zero-based turn `20`, which equals
the configured S_01 limit. Native `0x44EEC5` gates the ordinary side loop on
state byte `+0x01 == 0`; when the limit is exhausted, the tail writes
`+0x01 = 3` and clears the terminal camera rather than authorizing another
player pass. The Web `endTurn()` previously checked only its host lifecycle
booleans, so a second click after turn 20 could still enter the ally/enemy
controllers against a retired native session.

`endTurn()` now applies the same live `0x4B3D09 != 0` rejection before any
presentation or turn mutation. The existing twenty-turn E2E adds one attempted
advance after the final snapshot and requires it to return `false` with RNG,
turn index and native state unchanged. The complete twenty-turn regression
passes in `10.7m`.

The native twenty-turn capture itself contains the terminal evidence rather
than merely running out of samples. Its final file
`post-player-followup-19-command-109-state.bin` records state `+0x01 = 3`,
turn index `+0x02 = 20` and limit `+0x03 = 20`; all earlier command-109 states
in the sequence have `+0x01 = 0`. `tests/unit/r01-turn-limit-terminal.test.ts`
pins all twenty state files, proving there is no native turn-21 state to port
for this configured battle. Later scenarios and a different configured limit
remain separate coverage.

The visible end-turn control now consumes the same state byte in `updateStatus`
instead of relying only on host booleans. A focused browser test toggles the
native terminal byte and requires the control to become disabled and then
enabled again when the native gate returns to zero. This keeps the host button
state and the controller guard on one authoritative native condition.
