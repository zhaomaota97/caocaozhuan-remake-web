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
  Its `showTargetEffect` callback now runs the native `0x7C` sound, two-tick
  wait, `0x45503F` target-centering steps and `0x4544D3` cursor-cell update in
  the shared target-presentation queue; a focused E2E checks the sound and
  final camera-relative cursor cell.
- `0x45461C` preserves cursor clearing, mode-selected rectangle sizes and
  coordinate clamping; `0x421879` preserves screen-position, wait and present.
  Both functions are now registered without a `partial` boundary.
- `0x420422` now includes the native full-HP exclusions for effect `0x28..0x2B`
  and the target `+0x1E` exclusion for effect `0x2E/0x2F`. Its effect `0x39`
  self-target, status-flag and class-byte exclusions now use the native hex
  case rather than decimal 39.
- `0x42097A` now takes the target slot and resolves its native map terrain;
  callers no longer substitute the slot number for the terrain marker.
- `0x425452` preserves target Y/X insertion sorting and all four parallel
  array swaps; `0x40269B` and `0x4217FF` preserve request reset and MCALL
  filename/resource selection. The filename is the native
  `MCALL%02u.E5` form, not an underscore-separated substitute.
- `0x43F98E`, `0x420E25` and `0x420CB2` preserve indexed status levels,
  status-mask application and effect-to-status mapping.
- `0x4214BF` preserves effect dispatch-code remapping, first-target
  coordinates, centered positioning, MEFF request flow, frame count and order,
  including the final `0x41E5F6` frame close after presentation.
- `0x4224A8` preserves target sorting, status/mask mapping, HP/MP subtraction,
  the `0x41C2D0/0x406730` variant advance, `0x453B13` target clear, complete
  `0x450984` argument list, both `0x407A09/0x43FF54/0x40DB3E` counter branches
  and per-target character refresh. Target effects and `0x450984` result
  presentation now share one sequential host queue in target order. The
  compact `+5 != 0` branch renders the exact five HP/MP values, optional four
  item frames and the native `4/8`-tick close. The controller executes against
  private copies of the battle records; each target's copy is committed only
  after its presentation finishes, and queued counter/refresh work runs after
  that commit. The browser E2E observes effect 10's compact branch and values
  `87,82,77,72,67`; during the entire animation both the unit view and
  addressable target memory remain HP `90`, then commit to HP `67` only after
  the presentation returns. The same target path now evaluates the native
  counter prerequisites: equipment category `0x3E` through `0x407A09`, the
  `0x43FF54` class-byte gate, and common consumable `0x57` stock through the
  `0x40DB3E` semantics. Item `0x57` is category `63`, so its counter path now
  runs the registered `0x41DBBC/0x41CCDF` HP restoration controller with a
  deferred result animation; the target HP and optional stock decrement commit
  only after that animation. Other category dispatches remain separate host
  boundaries. Item-growth writes now run through registered `0x4082D6` after
  the result display and before the final actor refresh.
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
The fixture now materialises the ally's actor HP, affiliation byte, position
and global occupancy cell before `0x45533D` starts; native target selection
therefore produces `[0, 15]`, accepts slot `15`, and emits no invalid-target
sound. Moving the fixture actor after target-grid creation correctly leaves the
captured grid unchanged and is not a valid parity setup.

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

Effect playback now preserves both resource origins. Dispatch codes `>=100`
open the native `MCALL00..08.E5` files through `0x402F7F`; their frames play
through `0x421879 -> 0x403014` at the computed client centre, and the single
`0x403262` first-frame/control-3 sound gate covers the clip. The later
`0x4214BF` stage loads the main dispatch entry from `MEFF.E5`, including
entries above `99`, and `0x4224A8` loads each per-target result entry from the
same archive. The browser adapter previously treated the request as always
successful without opening or rendering `MCALL`; it also modelled `0x40269B`
as an advance rather than the native record reset. Both paths are now wired.

Strategy pointer verification now follows the same target lookup as
`0x454003/0x435884`: moving a test actor also writes its slot into the target
occupancy cell. Targets whose native target list depends on geometry are
positioned before starting the persistent `0x45533D` continuation, because the
controller snapshots that list on entry. Effect-57 also mirrors the owner
friendly byte and target class/status bytes into battle-record memory. Under
these native preconditions, effects 10, 31/23, 57, 58 and 64/67 all enter the
real click-to-controller path instead of producing false empty-cell or
out-of-list results.

## Explicit remaining boundaries

- `0x435D06` uses the recovered `DAT_0048DF68` ordered offset table. Modes
  `0..6`, relation filtering and direction walks are covered by unit tests;
  the occupancy and terrain arrays remain explicit memory inputs.
- All thirteen effect entry controllers are registered. Target generation now
  enters `0x43652E/0x435D06`; remaining presentation, resource and
  status-application boundaries stay explicit until the final integration pass.
- `0x423CC0` now calls the ported `0x45461C`, `0x4214BF` and `0x4224A8`
  implementations; `0x4224A8` retains resource/rendering host sinks while its
  native branch semantics are present. The live `0x4B4250` range view is
  passed directly to `0x45461C`; the focused effect-61 E2E changes cursor
  `(9,9)`/mode 2 and observes both renderer and memory coordinates become
  `(0xFF,0xFF)`. The same native clear now also runs from `0x4224A8` before
  per-target processing; the effect-10 real-click E2E passes with that cleanup
  active. `0x420422`, `0x420EFB` and `0x42128B`
  retain their explicitly supplied memory fields.
- `0x422F0D` HP/MP arithmetic is now staged until the queued target
  presentations complete, matching the native `0x4224A8` presentation before
  resource-writeback order. This fixes effects 61/63 being reported successful
  while their paid MP was overwritten by the deferred target record. The
  browser trace pins effect 61 `30 -> 27` and effect 63 `30 -> 22`, with the
  final value present in both actor fields and `0x4B2C50` memory.
- `0x423D6C` now calls the ported `0x4214BF` and `0x4224A8`; `0x420422`
  remains an explicit memory-derived dependency.
- `0x420EFB` and `0x42128B` still accept their memory-derived relationship,
  record and equipment fields explicitly. Their native arithmetic is ported,
  but they are not yet wired into every controller call site.
- `0x4218D6` is now called from the strategy `fallbackPresentation` path. Its
  UNIT_ATK mode selects the native `0x1000/0x5000/0x9000/0xA000` 64x64 surface,
  including the mirrored `0x9000` composition for mode 1. Renderer applies the
  existing `0x45137C` terrain clipping, overlays the frame and restores the
  battle view after the native 20 ms minimum. The effect-10 controller E2E
  observes actor mode 2 and the exact `0x1000` surface call. `0x4214BF`
  now consumes the native battlefield pixel dimensions and reads the target's
  packed actor coordinate from accepted record `+6`. Target origin centering now
  calls the registered `0x45503F` port through Renderer, and the per-target
  refresh updates the native view record before presentation. `0x4224A8` now
  applies the native per-target focus through the same camera center and
  requests a redraw at presentation points. `0x421879` screen positions are
  retained and dispatch-code clips use the native client-centre MCALL path;
  low-code effect 10 correctly keeps its target-cell anchor. The compact
  target-resource branch is active and E2E-verified; the `+5 == 0` full
  `0x450036` detail-panel host surface is now captured for implementation:
  `analysis/live-startup-20261030-143625` contains the hidden native
  `0x450984` invocation, twenty panel frames, the live `0x4AE4C8` surface bank
  and `0x4AEB50` palette/template bank. The panel's live logical crop is
  152x104 and shows the three native status bars plus name, class, level and
  item row. A first structural Renderer conversion is now active: it uses the
  native `0x44FC4B` 4x3 frame projection, the five `0x450036` HP/MP/status
  frames, optional four item frames and the native `4/8`-tick close, and draws
  the 152x104 inner panel with name, level, class and three gauges. Exact
  native pixel composition for the animated glyph/icon/bar surfaces still
  requires comparison against the captured twenty-frame oracle. Target
  target-layer visibility now uses the extracted `0x401C88` native screen
  bounds and actor `+6` coordinates instead of an unconditional true result;
  visible target layers now play from one shared MEFF timeline at every selected
  target position. MEFF playback now consumes the exported palette,
  mask/blend, strength and mask-mode timeline fields through the same indexed
  compositor used by MCall, instead of drawing only the raw image frame. Its
  `control` field now drives the native sound rule through
  `0x4031E8 -> 0x40205E`: frame zero with `control != 2`, or any frame with
  `control == 3`, first stops the shared channel and then starts the layout's
  `Se_m_XX.wav`. This replaces the prior use of the MCall
  `0x403262 -> 0x403147` path and the former single-sound-at-clip-start
  substitution.
  The four MEFF host entry points now match `0x401E5C` order: frame layers are
  drawn first, then the sound control is evaluated, then the frame closes and
  waits. The focused E2E records `draw:9:0` before `sound:25`.
  `finishEffectRequest` now executes the registered `0x4016AB` resource-layer
  reset instead of leaving the per-battle effect layer state uncleared.
  `beginEffectFrame/endEffectFrame` now execute registered
  `0x41E5DB/0x41E5F6` nesting and restore the depth around MEFF target updates.
  The production sink now goes through registered `0x40227F`, and its
  alternate table path is structurally covered by the shared resource-layer
  tests. All `0x4214BF` timing operations now
  use one ordered host queue: screen-position wait/present, MEFF playback,
  frame begin, the trailing `min(0x14,5+5*N)` wait and final present run in
  pseudocode order before target-result presentation. Effect `0x26` now executes the
  registered `0x421CE5` eight-category icon collection and queues matching
  `0x401E5C` MEFF resources; its browser E2E observes non-empty playback.
- The UI clip request selector `0x4217FF` and request reset `0x40269B` are
  now ported; `0x4217FF` returns the native request result stored at `+0x4B0`.
  Effect 3 is browser-verified as `MCALL00.E5` at client `(408,416)`, with
  25 two-tick frames, one sound `16`, and the native four-tick tail. Remaining
  `0x422F0D` matrix entries stay explicit host boundaries.
- The browser target picker currently supplies the clicked target to the
  native `0x45533D` selector instead of reproducing its cursor-grid movement.
  This is an input-host boundary; target relation, effect eligibility, target
  list construction and effect execution remain native.
- `0x44A1F9` now resolves weather selectors through the captured
  `0x0048E100` seasonal table, and `0x449F91` preserves deterministic/random
  weather state updates. `0x423B2F` now plays default MEFF entry `0x2D`,
  applies changed weather through the native transition entry, refreshes the
  weather surface, and restarts the native 500 ms timer. The focused weather
  E2E verifies weather `1 -> 4`, transition entry `53`, default entry `45`,
  timer ordering and the unchanged second default branch.

The action-menu Strategy command is enabled for the S00 controller path once
the native enable check and pending action state permit it. The surrounding
command and enable-state mapping follows the original
`0x45BADB`/`0x45BC23` flow. Effects outside the registered controller matrix
remain explicit host/dynamic-evidence boundaries rather than being silently
accepted.
