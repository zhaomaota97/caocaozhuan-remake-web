# Native strategy controller port

## Ported control flow

- `0x4251E1` is a complete initializer port. It preserves the native state
  offsets, pointer addresses, availability dword, effect definition bytes,
  four `0x74`-byte fills and scene actor-id write.
- `0x425349` preserves the native current-target copy, candidate iteration,
  direct `0x43652E/0x435D06` candidate generation, `0x42097A` target-slot
  terrain filtering, in-place compaction and `0xFF` sentinels.
- `0x425627` preserves the native initialization and availability calls, the
  dispatch-code table, every switch mask and the order of controller, clip
  commit and result-writeback calls.
- `0x423CC0` preserves the single-target current-target selection, eligibility
  gate, presentation/execution order, score writes and success flags.
- `0x423D6C` preserves both native coordinate layouts, `0x40724A` clamping,
  primary/ambush score writes and the presentation-then-execution call order.
- `0x42378D` preserves effect `0x27..0x2D` target filtering, reversed values,
  all three score channels, per-target masks and maximum writebacks.
- `0x423960` preserves the chance-gated effect `0x39` loop and its native
  `0xB8/0` per-target masks.
- `0x423B2F` preserves weather selectors `2/0/1`, masks `0xC0/0xC1/0xC2`,
  current-value comparison and primary/ambush score writes.
- `0x42313E` preserves mode-2 selection, mode-0 filtering, 0x43BFAA magnitude
  masks and all three score channels.
- `0x42335B` preserves argument-selected mode `2/3`, filter `0/1`, chance masks
  and all three score channels.
- `0x423549` adds the 0x43BFAA magnitude write between chance and score.
- `0x42423A` preserves the 0x73-record scan, runtime byte +0x0C and side filters,
  0x40 magnitude masks, score channels and 0x4218D6 no-target fallback.
- `0x424513` preserves same-side scanning, reversed scores, chance masks,
  0x43F6CD HP clamping and the final 0x420E25 effect-target pass.
- `0x423EDC` preserves the 0x47FB13(8) random mode selector and all eight
  fixed magnitude/mask/reverse branches.
- `0x424E9E` preserves the five-success random draw loop, dead-candidate
  removal, replacement semantics and per-draw presentation/execution order.
- `0x424810` preserves the 0x73-record scan, 0x47FB13(7) mask selection,
  score channels, status/HP apply pass and per-target presentation.
- `0x45461C` preserves cursor clearing, mode-selected rectangle sizes and
  coordinate clamping; `0x421879` preserves screen-position, wait and present.
- `0x420422` now includes the native full-HP exclusions for effect `0x28..0x2B`
  and the target `+0x1E` exclusion for effect `0x2E/0x2F`. Its effect `0x39`
  self-target, status-flag and class-byte exclusions now use the native hex
  case rather than decimal 39.
- `0x42097A` now takes the target slot and resolves its native map terrain;
  callers no longer substitute the slot number for the terrain marker.
- `0x425452` preserves target Y/X insertion sorting and all four parallel
  array swaps; `0x40269B` and `0x4217FF` preserve request advance and MCALL
  filename/resource selection.
- `0x43F98E`, `0x420E25` and `0x420CB2` preserve indexed status levels,
  status-mask application and effect-to-status mapping.
- `0x4214BF` preserves effect dispatch-code remapping, first-target
  coordinates, centered positioning, MEFF request flow, frame count and order.
- `0x4224A8` preserves target sorting, status/mask mapping, HP/MP subtraction,
  counter gates and per-target character refresh.
- `0x45533D` preserves grid setup, mode-based cursor size, polling, side
  validation and the complete selection cleanup/error order.
- `0x43C548` preserves reverse-value effect groups, 200/6 RNG bonuses and
  HP/MP cap corrections.
- `0x43B4B0` preserves the fixed-direction `0x43B50D` mode-1 branch, the
  `0x43B73F` fallback branch and the single `0x47FB32` draw.
- `0x43B73F` preserves native battle-pair direction, `0x420422` eligibility,
  all strength bands, `4/6/7` equipment modifiers, every effect multiplier,
  effects `0x09/0x15` leader rules, `0x2E/0x2F` status gates and the final
  `0x14` movement-type multiplier. All 512 probe rows match.
- `0x43B50D` preserves direction reversal, weapon-group/category `8`, target
  status bit 8, all strength bands and the `'`, `5`, `7` equipment modifiers.
  `0x43F631` preserves its capped strength calculation and battle-record
  state byte `+0x1B`; `0x43F67F` reads the native dword-pointer state byte
  `+0x1C`.
- `0x43E3F0` preserves target battle-record to character-level lookup.
- `0x43E4D6` preserves the first matching character id across the 0x73 battle
  records; `0x43E515` preserves the presentation-group mapping for record
  byte `+0x0F`.
- `0x407126`/`0x407157`/`0x407188`/`0x4071B9`/`0x4071EA` preserve equipment
  attributes 0/1/2/3/4. `0x43F4FE` and `0x43F595` preserve attack/defense
  battle modifiers; `0x43F5E3` and `0x43F67F` preserve target strength and
  proc-threshold state modifiers.
- `0x40681A` and `0x4072BD` preserve the shared equipment classification and
  attribute-8 score leaves consumed by strategy scoring.
- `0x420EFB` and `0x42128B` preserve relation, level, target-HP, active-unit,
  classification and equipment-score branches.
- `0x4213A3` preserves the tertiary target-side, selected-result, level and
  target-equipment scoring branches.
- The chance controllers `0x423960`, `0x42335B`, `0x423549` and `0x424513`
  now call `0x43B4B0/0x43B73F` directly rather than accepting a target-chance
  callback.

Machine-code inspection of `0x4256BB..0x4256C9` confirms that the value
returned by `0x4217FF` is stored at state `+0x4B0`; this is not a decompiler
artifact.

The complete 70-byte effect definitions from `DATA.E5` entry 5 are now present
in `data/rules/native-effect-table.json`. `nativeEffectDefinition` restores the
original bytes for controller inputs, and `nativeLearnedStrategies` resolves
the native class/level order into named definitions. For the first class at
level 1 this resolves effect `10` (`旋风`) with its captured definition.

`0x425349` now preserves the native initial target write at `+0x0D`: the
current target is retained first, candidates from `0x43652E` are appended from
`+0x0E`, then the combined list is terrain-filtered and compacted. Earlier port
coverage overwrote `+0x0D` with the generated list and omitted the selected
target.

The first playable strategy chain is now wired:

- class 0 / level 1 resolves effect `10`;
- `0x425627` dispatches to `0x42313E`;
- `0x43BFAA` computes the target magnitude;
- `0x4214BF` prepares presentation;
- `0x4224A8` applies target state;
- `0x422F0D` pays the native MP cost.

The browser regression `S_00` fixture verifies owner MP `30 -> 24`, target HP
`90 -> 70`, and identical values in actor memory.

At class-0 level 6, effect `39` now executes through `0x42378D`. Its target
relation uses the native `0x406710` slot test (`battle slot +4 < 0x23`), so the
primary and auxiliary slots are both same-side. The browser fixture verifies
owner MP `30 -> 24`, unchanged ally HP, and the acted state.

The session-level controller adapter now also covers these representative
native paths:

| Effect | Controller | Browser result |
|---:|---|---|
| `23` | `0x42335B` | MP `30 -> 24`, enemy HP unchanged |
| `31` | `0x423549` | MP `30 -> 22`, target HP `90 -> 86` |
| `14` | `0x42423A` | MP `30 -> 6`, target HP unchanged |
| `38` | `0x423EDC` | MP `30 -> 10`, target HP `90 -> 49` |
| `62` | `0x423D6C` | charging controller completes and advances the acted state |
| `64` | `0x424E9E` | five-draw controller completes, MP `30 -> 0` |
| `67` | `0x424513` | same-side controller completes, ally HP unchanged |
| `61` | `0x423CC0` | self-target controller completes, MP `30 -> 27` |
| `63` | `0x423CC0` | self-target controller completes, MP `30 -> 22` |
| `57` | `0x423960` | valid status target, MP `30 -> 6` |
| `58` | `0x423B2F` | heavy-rain weather state `0 -> 4`, MP `30 -> 14` |

The session adapter also guards `0x4214BF` when a scan controller produces an
empty target list, and keeps `0x424E9E`'s random-selection preparation separate
from effect presentation.

Effect playback now follows the `MEFF.E5` origin used by both controller
stages. `0x4214BF` loads the main dispatch entry from `MEFF.E5`, including
entries above `99`; `0x4224A8` loads each per-target result entry from the same
archive. The browser adapter previously misclassified entries above `99` as
`MCALL` resources. It now plays the main MEFF entry first and then the native
per-target MEFF entries in sorted target order.

## Explicit remaining boundaries

- `0x435D06` uses the recovered `DAT_0048DF68` ordered offset table. Modes
  `0..6`, relation filtering and direction walks are covered by unit tests;
  the occupancy and terrain arrays remain explicit memory inputs.
- All thirteen effect entry controllers are registered. Target generation now
  enters `0x43652E/0x435D06`; remaining presentation, resource and
  status-application boundaries stay explicit until the final integration pass.
- `0x423CC0` still requires native implementations for its direct call
  boundaries: `0x45461C`, `0x420422`, `0x4214BF`, `0x4224A8`, `0x420EFB` and
  `0x42128B`.
- `0x423D6C` still requires native implementations for `0x420422`, `0x4214BF`
  and `0x4224A8`.
- `0x420EFB` and `0x42128B` still accept their memory-derived relationship,
  record and equipment fields explicitly. Their native arithmetic is ported,
  but they are not yet wired into every controller call site.
- The UI clip request selector `0x4217FF`, request commit `0x40269B` and
  resource writeback call `0x422F0D` are explicit adapters. The existing
  native resource matrix covers part of `0x422F0D`, but it does not make the
  full controller chain complete.
- The browser target picker currently supplies the clicked target to the
  native `0x45533D` selector instead of reproducing its cursor-grid movement.
  This is an input-host boundary; target relation, effect eligibility, target
  list construction and effect execution remain native.
- `0x44A1F9` now resolves weather selectors through the captured
  `0x0048E100` seasonal table, and `0x449F91` preserves deterministic/random
  weather state updates. Timer, MEFF transition and `WEATHER.E5` rendering
  calls remain explicit host sinks.

The strategy button remains disabled through native action-menu flag `+0x38`
until these boundaries have native implementations and the full controller
chain passes a browser fixture. The surrounding command and enable-state
mapping is now the original `0x45BADB`/`0x45BC23` flow.
