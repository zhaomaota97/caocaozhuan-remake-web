# AI candidate filter in Web battle turns

Native `0x437A04` filters candidates before score calculation. The verified
conditions are map bounds, occupied-cell validity, nonzero target HP and the
caller-selected opposing/allied relation. Candidate order is not itself the
final AI score; the registered ordinary `0x438A20` and effect `0x4395AE`
leaves are now wired through `0x43AD1C`. Their presentation and
scenario-specific terminal-state coverage remain separate boundaries.

`src/rules/aiCandidateFilter.ts` implements only this verified boundary and
uses the existing native slot-side grouping represented by Web unit sides.
Enemy turns now use the filtered candidates before their current nearest
candidate fallback. After movement they are filtered again and the target
must be in the native range geometry before an attack is attempted.

The browser tests cover dead, hidden, out-of-map and allied records and the
post-movement stale-target case. This does not claim complete native AI
scoring, strategy selection, or campaign turn execution.

`src/rules/aiCandidateSelection.ts` now implements the separate native
ordered-list selector. All 6,144 captured native records match its final
score and target when supplied the captured ordered candidate list and
controlled score-leaf returns. It truncates scores to eight bits, replaces
only on strict improvement, and leaves target 255 when no positive score
exists. Boundary tests also check equal-score order and termination at
invalid/sentinel slots; the invalid-list case is static evidence only.

The test now independently generates the candidate list with
`collectNativeAdjacentCandidates` before selection. All 6,144 lists and
selected results match native outputs for shapes 0/1, including map corners,
group masks and HP masks. Shape 1's diagonal occupancy is absent from the
captured matrix; diagonal order is supported by the original constant table
and static call sequence, with a separate Web test rather than claimed
dynamic diagonal validation. Other ordered shapes throw explicitly.

Web no longer uses distance or lexical tie breaks for the registered
post-movement ordinary-target path. The ordered collector feeds
`selectNativeAiCandidate`, and `0x43AD1C` owns movement-cell enumeration and
destination/action selection. This report still does not claim fidelity for
unobserved presentation sinks or arbitrary turn states.

The diagonal coverage gap above has now been probed directly: native shape
1 with units in all eight neighboring cells passes 216/216 controlled cases.
These vary side/HP masks, tied and byte-overflow scores, center and corner
origins. Web generation and selection independently match all 216 native
lists and winners. The original score leaf and resource buffers remain
controlled; this does not validate complete AI scoring or campaign turns.
Reproduce in the reverse workspace with
`python tools/verify_ai_diagonal_candidates_native.py`. Raw evidence:
`native-ai-diagonal-candidates.json`. No native UI or sound was started.

Battle integration now uses the ordered collector and selector for the
post-movement ordinary target choice when the attack shape is 0 or 1.
Candidates are generated at the actor's actual position, then scored with
the current ordinary-score inputs. Ties retain native enumeration order;
all-zero scores leave no attack target. This replaces global score/distance/
lexical sorting for that specific stage and those two shapes. The movement
destination selector, pre-movement approach target, other shapes and effect
AI still use incomplete workflows and must not be described as original AI.

The outer effect scan `0x4391DC` is implemented by the existing
`nativeEvaluateAiEffects` export. It preserves the effect-list sentinel,
range versus alternate target-list branch, target iteration order, same-target
`+10`, alternate-score clamp to 255, final byte truncation and strict
improvement replacement. Unit tests cover range accumulation, alternate
wrapping and equal-score retention. The target-list generators and
`0x4395AE` effect-score leaf remain explicit native host contracts; this is not
yet a complete effect AI turn.

A suspended-process probe now records every argument that `0x4391DC` passes
to `0x436586` for effects `0`, `22`, `26`, `39`, `40`, `44`, `64` and `67`
across shapes `0`, `1`, `12` and `13`. The observed shape byte is always
`shape | 0x80`; the relation byte is `0x80` for enemy-target effects and
`0x81` for the same-side branch. The Web scan now passes the corresponding
`nativeEffectClassGroup` value instead of a fixed relation zero, and a unit
case verifies that effect 39 selects an adjacent ally while excluding an
enemy. Reproduce without showing the game through
`python tools/probe-native-ai-effect-scan.py`.

The enemy movement-cell loop now scores learned strategies through the same
`0x4391DC` outer scan and `0x4395AE` score composition used by the attack
branch. `0x43A529` receives both scores and chooses the native effect branch
when it is strictly greater; the resulting target is executed through the
existing strategy controller chain. The browser arena now observes an enemy
strategy action instead of the previous no-action fallback. Nonzero effect
shapes use the same `0x438D96` multi-target aggregation, including native
categories 0 and 5, before the score returns to `0x43A529`. The captured
effect table contains no `targetShape=0xFF` row, although the native dynamic
branch remains implemented for completeness.

`0x438308` now owns the enemy movement-cell search used by the AI decision
path. It preserves wave selection, restricted expansion, the enemy-stop
predicate, movement budget, directional expansion, map markers, target hit
(`flags & 2`), status hit (`flags & 8`) and per-cell `0x43A529` scoring
(`flags & 4`). The host supplies the two native map buffers and the registered
score leaf. The complete search reproduces every stored actor cost map in
`data/saves/slot-08.json`; a browser fixture places a distant enemy and
verifies a non-empty path before that enemy executes its action.

`0x43F74F` consumes runtime actor byte `+0x1D` through `movementTier`; it is not
the class base-movement value. Slot 0 exposed this distinction when slot 17's
native budget stayed 6 while Web incorrectly applied the `>= 4` bonus and used
8. The host now synchronizes `movementTier` from `+0x1D` in scenario, save and
runtime actor refresh paths.

The path-target fallback is also part of the score state. `0x437E2E` starts at
the actor's current cell and descends the `0x438308` cost map toward the target,
using the native terrain step cost and remaining movement budget. If it
stalls, it calls `0x438178` at that cell with amount 10 (empty) or 20
(occupied); `0x438178` writes and recursively propagates into
`DAT_004AAB68+0x640`, which is the exact layer later read by `0x43A529`. Slot 0
proved this boundary: the fallback stalls at `(10,9)` with amount 10, writes 9
at `(10,8)` and 10 at `(10,9)`, and makes the final score maximum 11. Web now
passes the live score map into this fallback instead of discarding a detached
budget array.

The browser turn no longer selects a destination or action from a host-built
score list. `S00Session` invokes the registered `0x43AD1C` per-actor state
machine with the native actor record and map layers. The state machine drives
`0x43A28A`, `0x438308`, `0x43A7C9`, `0x438178`, `0x43A956`, `0x440252` and
`0x43AAFB` in their original order; the host records the resulting direction
path, target slot and effect kind only for animation and action presentation.
