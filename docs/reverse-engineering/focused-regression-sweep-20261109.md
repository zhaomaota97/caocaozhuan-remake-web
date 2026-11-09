# Focused regression sweep (2026-11-09)

This sweep was run after making `0x49CF68` memory-backed and removing
unit-bound actor records from the battle effect-sequence prune path.

## Verified clusters

- Effect lifecycle: 10/10 Playwright tests covering live item-source
  availability, source binding, map reload invalidation, opcode 48, global RNG,
  opcode 50 path creation and release, the 50 ms scheduler and the first
  scheduled tick.
- Input and camera: 10/10 tests covering hover cell projection, canvas resize,
  edge scroll, overlapping-unit hover and click, pointerdown cell
  materialization, `0x44E1D3`, range suppression during movement, action-menu
  gating and movement cancellation.
- Modal surfaces: 10/10 tests covering main menu, environment settings,
  unit-information resize, application menus, strategy menu, action/item menu
  keyboard input, numeric dialog, save alignment and settings persistence.
- Range and drawing: 5/5 tests covering the captured slot-0 range surface, real
  S00 selection, live actor range origin, attack/strategy range cells and unit
  terrain interpolation.
- AI and turn processing: 8/8 tests covering live class projection, candidate
  filtering, arena strategy execution, enemy path search, occupancy release,
  stale-cache resistance, full enemy-turn invariants and action controllers.
- Battle information: 8/8 tests covering the `0x44049E` row, target-resource
  growth, multi-target rewards, `0x42CB6D` battle text, GDI text origins,
  equipment fields, actual HP/MP damage fields and live maximum HP.
- Unit information: the complete resource-166 client replay passed. All five
  captured 279x311 client pages are zero-different after native child surfaces
  are composed, and the native text verifier passed.
- Scenario entry: the 17 checked-in scenario entry fixtures passed, including
  the post-map actor tables for S_01, S_03, S_06, S_07, S_10, S_17, S_27,
  S_29, S_30, S_33, S_37, S_38, S_41, S_44, S_47, S_50 and S_55.
- Dynamic scene-entry audit: all 357 opcode-39 scene commands resolve through
  the `0x40BC37` selector to 54 existing resources and 49 PMAP resources with
  zero missing entries.
- Choice and strategy geometry: 10/10 tests passed for the ordered S_33, S_41,
  S_42 and S_17 choice paths plus the dynamic resource-282 strategy popup
  geometry.
- Shipped branch predicates: the complete EEX audit passed in 2.1 minutes and
  verified that every shipped scenario branch predicate reaches a registered
  native Web bridge.
- Startup and new-game lifecycle: 14/14 tests passed across parameterless
  startup, persisted debug suppression, earliest audio unlock, native startup
  reveal timing, third-wave pixels, startup mute/skip gates, R_00-to-S_00
  handoff, pending S00 labels, HUD isolation, GAME OVER and KOEI exit/retry.
- Save-partition restoration: 5/5 tests passed for full active-roster restore,
  captured S partitions, E-partition script flags, native markers/terrain and
  slot-5 Gate overlays using the loaded map palette.
- Campaign continuation transactions: 3 focused save/object tests and the
  complete mode-4 slot-3 R_45-to-S_45 path passed after separating an input
  that continues the current native selection transaction from a later input
  that rescans branch predicates. The synthetic object-index heuristic was
  removed from the queue boundary. R_45 now advances from segment 0 at `1535`
  to the segment-1 predicate scan and stops at the uncleared sortie branch
  terminator `2186`; confirming party setup then enters branch `1/6` at `2196`.
- Fixed-seed turns: the complete S_01 seed-987654321 twenty-turn replay passed
  in 9.2 minutes, retaining the exact character, common, 115-actor, RNG,
  occupancy and camera comparisons.

## Explicit boundary

Passing these clusters does not close the four open areas in
`analysis/open-work-items.json`: later opcode-45 object-table states, dynamic
indirect render-entry state combinations, progression beyond the captured
twentieth turn, and R00 exact wall-clock/palette phase. Results here only prove
that the recent shared-table and prune-path changes did not regress the covered
native paths.
