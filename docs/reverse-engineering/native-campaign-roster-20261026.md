# Live campaign roster capture (2026-10-26)

Resource 186 was previously opened only under the default `[Cao Cao:0]` fixture
and produced no rows. A background native run loading save slot 8, confirming
the load and posting toolbar command `105` now opens a populated roster with 15
visible rows.

The six captured states are checked in as
`native-live-ui-states-20261025/roster-list-{normal,hover,pressed,selected,
scrolled,disabled}.png`. All six files have SHA-256
`541eaf714323dc1d3167c6026eba02277d016f98ffcdeab26d9c230c36aed6d0`.

measured from the live ListView:

- dialog client `581x266`; ListView control rect `(6,3,569,230)`;
- header separators at `91,161,189,222,283,344,386,428,470,512,554`;
- row text begins at `y=22` and advances exactly 14 pixels;
- 15 rows fit before the clipped bottom row.

The native LVM width samples include the special first-column sample
`最多武将数` (60 pixels), followed by `部队属性=48`, `Lv=12`, `MAX=18`,
`999/999=42` and the five 24-pixel stat labels. `0x4640CD` scales the raw
requested widths to the 548-pixel ListView client, producing the measured
separators.

Canvas now applies the same `0x4640CD` fit once and uses that fitted array for
drawing, row painting and header hit testing. It also uses the campaign
ListView's 14-pixel row advance, client origin, clipping and the 12px dialog
glyph source for headers and cells. S00 pins all 11
header separators; `verify-native-list-surface-strips.py` rechecks state hashes,
row count, row advance and separator geometry from the checked-in captures.

## Non-zero row oracle

The six list-surface captures above were taken before the campaign character
rows had been initialized, so their `群雄 / 0 / 0/0` content must not be used as
a text oracle. The cause was the old observer sending Enter/Space to whichever
window happened to be foreground and opening resource 186 without waiting for
the new-game story path.

The observer now finds the process-owned main-menu dialog and clicks its real
button 1027, then sends story input only to the process-owned battle window.
Capture `analysis/live-startup-20261026-072339/window-30-0.png` was taken after
30 seconds of that path and contains one initialized roster row:

| Column | Native text |
| --- | --- |
| name | `曹操` |
| class | `群雄` |
| level | `3` |
| experience | `0` |
| HP | `117/117` |
| MP | `33/33` |
| attack | `66` |
| spirit | `55` |
| defense | `68` |
| agility | `49` |
| luck | `51` |

The durable copy is
`native-live-ui-states-20261025/native-roster-cao-cao-new-game.png` (581x266,
SHA-256 `ac05dc9853bca78441fd4d989ff82ffd69399eba9b2f9250619ebc1d3b617fe9`).
`tests/unit/roster-overview.test.ts` now feeds these exact native values through
`0x47A64F` and checks the eleven cells emitted by the port.

This closes the non-zero row-formatting oracle. It does not by itself prove the
entire populated-list history (multi-row ordering, scrolling extremes or all
actor state combinations); those remain covered by the separate state and
selection audits rather than being inferred from this single frame.

## Save-slot multi-row restore

The native observer can now seed the two captured binary snapshots through the
original `0x409188` character loader and `0x42E26` actor loader. Snapshot
`analysis/live-startup-20261025-215224` came from a live load of slot 1 and
contains 15 friendly plus 36 enemy status-2 actors. Reopening resource 186
renders all 15 friendly rows in native unit-id order. The durable capture is
`native-live-ui-states-20261025/native-roster-slot1-15-rows.png` (581x266,
SHA-256 `8e6cb62cf566cd7df9c73a64bffa58c809a7ff1cc8a3139ebbd165b797225d`).

The Web save path exposed a real state-rebuild defect: `loadNativeBattleSave`
decoded all 115 actor records into native memory but only updated units that
already existed before the load. Restoring slot 1 therefore left one roster
row instead of 15. The loader now rebuilds `state.units` from every restored
status-2 actor and uses the captured 512-record character-name table when a
saved character record has no embedded name. The restore order also follows
the native chain: common/character data first, then the S-partition actor
stream, then occupancy. The E partition is now decoded through `0x417A54`
into all 115 scenario records before installing the victory/defeat lookup, so
later reinforcements and scene callbacks retain their native source records.
The E2E compares every installed 64-byte record against the independently
decoded `0x417A54` scenario object before asserting the lookup count.
Saving now re-encodes through `0x417C84` using the current 115 session records
while preserving the decoded object unknown fields. The E2E mutates one
scenario-record byte, confirms it survives readback, verifies a clean object
round-trip has zero differences, and verifies the serialized block after the
records remains byte-identical.

`tests/e2e/native-save-roster.spec.ts` restores the real `Sv01S/D/E` trio and
asserts 95 reconstructed actors (51 active plus 44 hidden status-1 records),
15 friendly rows, 36 enemy rows, the complete sorted friendly-name sequence,
level/experience/max-HP/max-MP of the first row, and
resource-186 `rowCount=15` / enemy `rowCount=36`. This closes save-slot row
reconstruction. The all-slot E2E then verifies every immediate post-load actor
tuple and occupancy for `Sv00` through `Sv09`; turn-progressed actor-state
matrices still need their own sampled closures.

The same suite now restores the real `Sv08S/D/E` trio against a live native
snapshot. The native 115x26 actor stream matches `Sv08s.e5s+0x515` exactly;
Web restores all 40 records, 32 active units, 8 hidden units, every active
HP/MP/coordinate tuple and the complete occupancy map with no duplicate cells.
It also caught a missed map rebuild: the state-prefix map byte had been copied
to native memory but not to the view state, so map ID, dimensions, terrain and
map-dependent resources stayed on S00. Save load now restores map ID,
`40x28`/`20x32` dimensions, native terrain, occupancy slicing and reloads the
battle/minimap images, palettes, weather and acted-art bank. See
`native-save-slot8-live-diff-20261026.md`.
It also restores the current turn from `S[2]`; the all-slot pass pins
`2,1,1,9,1,1,1,5,2,2` rather than leaving the HUD on the previous session's
turn.

Normal movement art is also part of the map transition now. For every active
unit restored from a save, `BattleCanvas.reloadNativeMap()` loads the missing
`mov-NNN.png` and raw `Unit_mov` resource. The all-slot test asserts neither
cache is missing for any active art across all ten saves.

The all-slot pass uses the native S partitions as the actor/occupancy oracle
and verifies ten distinct map IDs and dimensions. Each slot also waits for its
own battle image to replace the previous map's image, so map changes are not
only reflected in state fields.

For slot 8, the observer now executes native end-turn command `109`, answers
the player-phase confirmation, and directly samples the runtime actor table.
Across 51 samples every actor position, HP, MP and flag remains identical;
Web `endTurn()` now matches the complete 32-actor native tuple set, turn `3`,
player phase and occupancy with no duplicate cells.
