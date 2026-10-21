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

The enemy turn now uses this ordinary score for candidate ordering with the
currently known inputs: predicted damage, current/max HP and target flags.
Identity/leader and coverage values remain explicit at their controlled
defaults until those fields are recovered from each scenario controller.
Those defaults are incomplete integration placeholders, not evidence of
the native values in actual campaign state. The current turn selector is
therefore still not a faithful complete native AI implementation.

Scenario attack mode now comes from captured actor byte `+0x0E` rather than
constant zero. The class-filter input now follows the static native chain
`0x43FFED -> 0x43B470 -> 0x4077D0`: classes below 39 map by integer division
by three, classes 39..52 subtract 26, and other classes map to 27. Types
8/9/10/11/18/19/20 enable the low-score filter. This field mapping is based
on native pseudocode; the existing 2,880-case matrix controls the filter
leaf and does not independently validate this class-to-type chain at runtime.
Saved slot-08 mode, leader identity, candidate coverage and full native
movement-cell ranking remain incomplete integration inputs.

Further integration now supplies target identity from the saved roster or
scenario `unitId`, and supplies the actual target slot for the slot-35 bonus.
Counter-coverage risk is evaluated with the defender's native attack range
geometry at the attacker's current candidate position. It is no longer
hardcoded false. The leader-match word remains unresolved in live scenario
state. Full candidate-cell scoring and native candidate enumeration order
are still missing, so this remains a partial AI integration. The prior
paragraph's candidate-coverage gap is superseded for this ordinary geometry
path; special target contexts remain outside this claim.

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
