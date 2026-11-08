# Native ordinary AI attack score

`src/rules/aiAttackScore.ts` ports the explicitly documented ordinary branch
of native `0x438A20`. It covers lethal prediction (80), nonzero damage ratio
(16), low current-HP ratio (16), attacker mode 1 (10), default score (2),
target flag bit 3 (+8), identity below 174 adjustment (+8 for leader match
or target slot 35, otherwise +4), and the candidate risk decrement boundary.
Identity 174 itself receives no identity bonus. Same-side input skips the
base score but can still receive flag and identity bonuses in this leaf;
the caller must filter allied candidates before invoking it.

The class-filter input (historically named `covered` in the Web interface)
rejects only scores below 75. Candidate attack coverage subtracts one only
when the score exceeds one. These branches were corrected after direct
comparison with all 2,880 native return records; every record now matches.

The leader-match bit and candidate coverage are explicit inputs. They are not
hardcoded from a saved slot because the native probe controlled those fields.
Special-range multi-target scoring, full terrain/coverage map scoring and the
complete AI turn remain separate paths. This helper therefore does not claim
to replace the current turn selector until those inputs are wired from native
scenario state.

The enemy turn now supplies the live values consumed by the ordinary score:
predicted damage, current/max HP, target flags, target identity, the runtime
leader word at `0x492F90+0x3D06`, the native class-filter chain and target
attack-coverage risk. `0x43AAFB` is called through `0x43AD1C`; these are no
longer fixed integration placeholders. Remaining AI boundaries are the host
presentation sinks, resource effects and scenario-specific turns without a
fixed-seed native terminal trace, not these score inputs.

Scenario attack mode now comes from captured actor byte `+0x0E` rather than
constant zero. The class-filter input now follows the static native chain
`0x43FFED -> 0x43B470 -> 0x4077D0`: classes below 39 map by integer division
by three, classes 39..52 subtract 26, and other classes map to 27. Types
8/9/10/11/18/19/20 enable the low-score filter. This field mapping is based
on native pseudocode; the existing 2,880-case matrix controls the filter
leaf and does not independently validate this class-to-type chain at runtime.
Saved slot-08 mode, leader identity and candidate coverage now come from the
runtime actor/character records. Movement-cell ranking is driven by the
registered `0x438308 -> 0x43A529 -> 0x43AD1C` path; arbitrary campaign turns
still need their own fixed-seed terminal evidence.

The Web enemy movement-cell scanner now calls the registered `0x43AAFB` target
scoring helper instead of constructing a reduced score in the session. For each
candidate position, the helper reads the live actor record, target identity,
leader word `0x492F90+0x3D06`, target attack-coverage geometry, class filter and
special-range multi-target aggregate. `0x438A20` then returns the final score
used by `0x438965`.

The same scanner now invokes `0x43A28A` before candidate evaluation.
`scoreMap+0x640` supplies the `0x43A529` cell base score instead of a host
constant zero, so the native low-health/terrain branch contributes the original
`+0x32` markers. `0x43A4BF` separately reads terrain through `0x435991` from
`actorMap+0x640` (`DAT_004AEB38`); it must not receive the occupancy layer at
`+0xC80`. The complete native turn state machine now drives this enumeration.

Enemy phase startup also runs the native `0x44E851` status pass. Slots
`0x23..0x72` are sent through `0x43C7D6`; emitted `0x82/0x84/0x88/0x90`
status operations call `0x45AA5C` and are written back to actor byte `+0x1E`
and state bytes `+0x18..+0x1D`. This restores the native recovery/status side
effects before the AI action order is evaluated. A browser E2E sets actor
flags `+0x0D` and status flags `+0x1E` to `0x1E`, provides the native
equipment-category `0x14` path that resolves the behavior value to 100, and
verifies both the unit view and native actor memory return to zero.

This integration also exposed why the old test-arena expectation was invalid.
The S00 enemy Zhang Bao has class `30`, which maps through
`0x43FFED -> 0x43B470 -> 0x4077D0` to filter type `10`. A non-lethal ordinary
attack scores below 75 and is therefore filtered to zero by the native scoring
leaf; the enemy correctly waits and the side returns to the player. The test
arena still grants infinite HP and complete strategy/item access, while a
separate allied-AI browser test continues to cover a valid attack path.

The movement destination ranking and effect/strategy candidate scan now enter
the registered `0x43AD1C` state machine and the `0x4391DC/0x4395AE` effect
path. This closes the former target-score placeholders, but does not close
every presentation, resource-writeback or scenario-specific AI trace.

The class-to-filter chain above now has direct dynamic proof. The probe
executes the original `0x43FFED -> 0x43B470 -> 0x4077D0` with actor unit
index zero and every class byte 0..255, restoring the modified class byte
after capture. All 256 native type/filter pairs match; this covers the 53
valid classes plus invalid-byte fallback behavior. The process is suspended
throughout, so no game window or sound starts. Raw evidence is
`native-ai-class-filter.json`; reproduce in the reverse workspace with
`python tools/verify_ai_class_filter_native.py`. The Web class-filter test
now compares every captured native result instead of testing only a
separately handwritten range formula. This supersedes the earlier
static-only limitation for this mapping, not the complete AI-turn gaps.

The weapon-group predicates `0x4400A2` and `0x4400E1` are ported directly.
Both consume the result of `0x43B470`; their native movement-type sets are
`{2,4}` and `{0,1,7,9,10,14,15,18}` respectively.

`0x407872` and comparator `0x45DD32` preserve the extracted 27-byte
`DAT_00486408` weapon-class order table. The comparator returns
`order(second) - order(first)`. `0x45DCEE` preserves the separate first-word
comparator and returns `word(first) - word(second)`.
The table was reread from the original PE and now has a full SHA-256 gate:
`3611fe0feed150b91bf2b61571a337f1b263b452057ee8f2e349b8654e4d4ca0`.

The `0x43AD1C` total-turn tests now explicitly cover modes `0`, `1`, `2`,
`3` and `4`, both mode-3 status results, valid and stale pending-target
records, the `0x43B490` coordinate copy, hidden actors, and the temporary-flag
friendly/leader route. Assertions include the ordered `0x438308`,
`0x438178`, `0x437E2E`, `0x43A7C9` and `0x43AAFB` calls plus the mode-4
post-action suppression. This complements the fixed-seed complete-turn
terminal snapshots rather than substituting unit coverage for them.

The slot-1 browser differential now runs the complete fixed-seed AI turn and
compares `34` native state samples with `8` ordered actor fingerprints. It
also traces attack generation/writeback, strategy execution, unit-information
rows, camera/cursor sequencing, mouse gating, four phase transitions and the
ordered actionable slots. The test passed independently after the state-machine
branch expansion; slot-8 supplies the separate acting/no-action terminal
comparisons.
