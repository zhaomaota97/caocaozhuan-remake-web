# Battle unit-information row probe
`0x44049E` enters `0x4404BD`. The recovery script now captures exactly the
4x2 frame whose geometry is supplied inside `0x4404BD` to
`0x47E251(..., 0xC0, 0x60)`, rather than sampling the first nested
`0x41E5DB/0x41E5F6` pair that happens to return to the base depth.

The earlier depth check ran after `0x41E5F6` had decremented the nesting
counter but compared against `base + 1`. It could therefore never identify the
outer row frame and generated only one-cell fallbacks or unrelated nested
sub-frames.

Reproduction:

```powershell
python docs/reverse-engineering/tool-sources/observe_live_game.py `
  --background --skip-intro --load-slot 8 --confirm-load `
  --complete-load-rpc --invoke-unit-information-row 0 --seconds 45
```

Captured evidence:

The CLI flag now takes an explicit mode number; omitting the value retains the
historical mode 1 default. The 2026-11-01 run below was actually launched by
the former Boolean flag and therefore records `preview.rowMode = 1`. Its
`frame-00` must not be described as the mode-0/default row. A separate mode-0
capture is required before the default row can claim an exact screen oracle.

That mode-0 capture now exists in `analysis/live-startup-20261103-000543`:
`preview.rowMode=0`, row/client origin `(48,56)/(432,392)`, dimensions
`192x96`, and a distinct native index frame SHA-256
`13b17607b2a2a822fc17fda3d2b249a547b210a7490a01ec81d5e6a3997194a3`.
The observer condition now treats numeric mode `0` as enabled instead of
truthiness, which was the reason a first explicit-zero run scheduled no work.

- `analysis/live-startup-20261031-074916`: one `0x4404BD` entry and one
  192x96 frame at the geometry supplied by its `0x47E251` call.
- `analysis/live-startup-20261031-075459`: the observer captures the battle
  client DC in-process at `0x4404BD` return with the business surface size
  `968x832`.
- `analysis/live-startup-20261101-013441`: the observer also captures the
  client DC after each `0x40FAA0` text call while `0x4404BD` is active.
  `unit-information-row-frame-00.bin` and
  `unit-information-row-diagnostic.bin` have the same SHA-256 and are both
  192x96 indexed surfaces containing the text and gauges. The earlier statement
  that text was absent was based on the pre-return capture and is superseded.
- The complete default frame is available at client origin `(432,392)` and
  the `0x441488` mode-1 frame at `(384,728)`. Their text and gauge pixels are
  not a separate target; they are present in the indexed frames after the final
  `0x4404BD` draw transaction.

Web integration separately calls the registered
`nativePaintDefaultBattleUnitInformation` path for `0x44049E`. A focused E2E
now loads the native slot-8 state, renders both the default row and
`0x441488` mode 1, and requires their captured origins `(432,392)` and
`(384,728)`, dimensions `192x96`, and more than 17,000 painted pixels. This
exposed and fixed three host errors: the `0x38` battle-view origin
was omitted, the local surface was initialized with draw mode `4` instead of
raw mode `7`, and 4-bit palette components were written without `<< 4`.
Together those errors reduced the overlay to 32 painted pixels. The generic
Canvas host also covers operation modes 1-4. Mode 1's `0x43BC4B` call supplies
`param_2 = 0`, so the preview computes the base amount without consuming
either the hit roll or the seven-value damage roll. A unit test locks that
zero-RNG contract, and fixed-seed slot 0/1 turns remain byte-for-byte valid.
Modes 2/3 consume effect magnitude/accuracy and reverse-effect inputs from the
live records; mode 4 consumes the selected item category and target maxima.
The exact name bytes were recovered from the executable pointer tables:
`0x0048BD40` contains the 24 effect-type labels and
`0x0048BC00 + type*4 + 8` contains weather/status labels `0x3F..0x4C`.
`battleEffectTypeNames.ts` stores those GBK bytes directly, and a unit test
decodes and pins representative labels plus unknown-index failures. A complete
state-matched RGB comparison across every mode remains open. In particular,
the 4x2 row includes live battlefield cells around the panel, so a full-frame
comparison also needs the captured map/actor/animation surface state. The
mode-0 geometry and nonzero frame oracle are now distinct from the mode-1
attack-preview capture. The default-row E2E restores actor/character/map-view
records and the captured phase; its 20x32 terrain array is byte-identical to
the native snapshot.

## Runtime call-order correction (2026-11-03)

`analysis/live-startup-20261103-012823` adds direct runtime hooks around the
mode-0 row. The probe now records the actual `MoveToXY`, status-bar, rectangle,
text-byte and battle-layer calls instead of inferring layout from the final
image.

The observed mode-0 screen coordinates are:

| element | native `MoveToXY` | row-local coordinate |
| --- | ---: | ---: |
| actor name | `(55,396)` | `(8,4)` |
| class/level | `(64,396)` | `(80,4)` |
| HP number | `(63,416)` | `(72,24)` |
| MP number | `(63,440)` | `(72,48)` |
| footer | `(55,467)` | `(8,75)` |

Runtime trace confirms that the native status text format is `%4u /%4u`.

The Web host had emitted the maximum immediately followed by the current value, producing the incorrect `252252` string, and `moveText` updated only host-local gauge state rather than the native text cursor. The host now emits the exact padded format and moves the native text cursor before each status value.

The `0x47D38D` calls in `0x45119F` and `0x450ED5` load an 8x8 resource pattern; they are not standalone icon draws. `0x47DBC3(..., 2)` fills the gauge rectangle with that pattern. The Web port had also blitted those pattern resources as standalone icons near the gauges. It now calls `nativeFillSurfacePattern` with the exact resource bytes and native draw value.

A direct RPC execution of `0x430480` now records all 256 darkening outputs from the runtime `DAT_00497770` palette. The native palette/map pair is `analysis/live-startup-20261103-020100/native-darkening-{palette,map}.bin`; `nativeDarkenedColorPixel` must match all 256 entries, and a unit test now enforces that table. The earlier E2E fixture incorrectly supplied the display palette to the native darkening algorithm.

The latest `0x453C17` frame capture also exposed the inner-edge rule: the top/left edge is drawn only when the edge index is zero.

## First-invocation correction and indexed closure (2026-11-03)

The prior capture compared a repeated invocation against a pre-row surface that already contained panel output. That made the top-left cell appear unchanged and made resource `0x180` appear ignored. The first-invocation trace `analysis/live-startup-20261103-025940` changes all eight cells, and the 354 nonzero pixels at resource `0x180` are the visible red heart. The Web preservation and layer-suppression seams were therefore removed as false models.

The same trace shows the actor name is present in the final indexed surface; the former `0x2A/0xAD/0xAC` exclusion was also incorrect. The footer uses native raw `iVar5+0xC`, which is `textColumn+0xB` after the Web's `uVar9=iVar5+1` conversion. Correcting that removed the exact one-cell `浅滩/90%` shift.

`analysis/live-startup-20261103-031134` captures `0x40F279` source and output masks directly. Native expands the 16 displayed rows after removing the two-row font inset; Web had expanded the full 18-row source and cropped later, producing one-row shadow edge errors. `analysis/live-startup-20261103-031944` then records the row-enter animation phase (`7`) instead of relying on the earlier save snapshot byte. The idle selector `0x43E572` reduces that value to parity `1`, matching the captured actor frame.

With both source-frame phase and glyph shadow order restored, the complete mode-0 differential is `0/18,432`, including the surrounding battlefield cells. The E2E now asserts zero comparable differences and still writes pre/after indices, a rendered row, per-cell counts and the first 2,000 differing pixels before a failure is raised under `test-results/unit-information-*`.

Mode 1 now has a reproducible native capture in
`analysis/live-startup-20261103-034430`. The probe now records a read-only
row-time snapshot in addition to the frame: `row-mode1-snapshot-*` contains
characters, actor records, common state, map view, animation state and terrain
from the exact `0x404BD` entry (`phase=4`, camera `(0,336)`). This correction
also fixed the probe's `__thiscall` argument indexing; mode/target/effect are
arguments `0/1/2`, not `1/2/3`.

The mode-1 E2E exports native/Web pre and post index buffers and
`unit-information-mode1-diff.json`. The target-resource bank was missing its
offset `0x00` red damage-gauge pattern. `0x450ED5` selects that resource for the
non-swapped first bar, so Web previously retained the preceding green pattern.
Exporting the ninth mask reduced mode-1 from `2515` raw / `296` comparable
differences to `43` raw / `5` comparable differences. The five comparable
pixels were the rightmost `%` glyph. `0x440E89` already formats its text through
`0x40FAA0`; the Web adapter formatted it a second time, which consumed a
trailing literal `%` as an incomplete conversion. Passing the formatted bytes
directly to the native text state removes that second pass.

The current mode-1 differential is `0/18,432` raw, `0/18,432` comparable and
`0` pre-row surface differences across the three captured source slots. The
palette-alias and duplicated-`%` residuals are closed. The E2E additionally
asserts the `%` glyph is requested at cell `(21,75)`. With the attack range,
native cursor cell and reserved eight-row client bottom restored, the complete
`968x832` mode-1 client matches the native window at `0/805,376` RGB pixels.

## Direct mode-3 capture and Web closure (2026-11-03)

The direct `0x441488` probe path only implements modes 0/1/2. For item and
same-side strategy rows the observer now executes the `0x4541A9` call shape:
`0x453E32(sourceActor)` followed by
`0x4404BD(targetActor, mode, sourceSlot, effectId)`.

`analysis/live-startup-20261103-043406` records a same-side mode-3 row with
target slot `3`, current actor slot `0`, effect `39`, animation phase `7`,
client origin `(432,248)`, and a `192x96` indexed frame. The RNG is unchanged
across the call. The frame SHA-256 is
`9dc63118e80d84a206c7cc55f6f55d23f76bc14b17924449e74d3bcba44cfff3`.

The Web verification restores the captured actor, character, map-view and
palette state, writes the native 73-entry `0x4AF4C0` effect table, and invokes
the same mode-3 row transaction. Its comparable panel indices are
`0/18,432`. The first run exposed `337` footer differences because the test had
not populated the effect table; effect 39 therefore decoded as type 0 and lost
the native `恢复HP 0` prefix. With the native table restored, every differing
footer glyph disappeared.

The 2026-11-07 effect-39 fix also splits the `0x43C548` power source from the
current target record for this preview. The indexed row and the full-color
`192x96` overlay region remain exactly `0` differences. The composite client
diagnostic is retained separately because the checked-in native client is
`968x832`, while a browser whose monitor/desktop work area differs can produce
the documented `970x834` host client; that base-surface size delta must not be
misattributed to the row painter.

`analysis/live-startup-20261103-054701` extends mode 3 to the opposite
`FUN_00440E89` branch. Effect `37` resolves to type `18`, which is outside the
effect-name set, so the native footer contains only `效果` and the accuracy
percentage. The frame keeps the same mode-3 target slot `3`, current actor slot
`0`, origin `(432,248)` and `192x96` geometry; its SHA-256 is
`dd7faaeaee74e5fb8436e9b8f18caca03c177f17fa4748c0af88af683fe3154d`.
The Web differential is `0/18,432`, confirming both the presence and the
absence branches rather than only the captured type-19 fixture.

Two new direct mode-2 captures replace the incomplete
`analysis/live-startup-20261103-045318` frame. That earlier run had the same
actor and map-view snapshots as the new runs but lacked the unconditional
header drawn by `FUN_004403aa`, so it must not be used as a whole-row oracle.
The current loss-branch capture is
`analysis/live-startup-20261103-054219`:
opposing target slot `35`, current actor slot `0`, effect `38`, origin
`(384,728)`, and frame SHA-256
`4d378d2618421963e87c2d867afd0c31e3330aea47805f7265d7c9d79f15bc2a`.
The matching Web row has zero comparable differences.

`analysis/live-startup-20261103-053631` exercises the other mode-2 branch with
effect `37` (`0x25`), effect name `禁咒`, the same target and origin, and frame
SHA-256
`45b6719556df9991610fdc9c51ce1de7b5adc4aef27213b6d0d44c296d90d37c`.
Its Web differential is also zero. The two captures exposed two branch-local
rules. `FUN_00440E89` writes `%3u` amount only after the loss label; the
concrete effect-name branch continues directly to the `命中` label. Web had
incorrectly shared the amount output across both branches.

The captures also prove `0x4404BD` ends with only `0x453E81(view, 1)` and does
not refresh the pending cursor cell. The `0x453E32 -> 0x45218F` transaction
belongs to the outer `0x4541A9` hover loop and runs before a changed slot enters
the row. Replaying it after the row overwrote the actor header, gauges and
icons; that post-row host substitute is now removed. Mode 2 still computes its
`0x43BFAA` preview with `param4=1`, so the displayed amount is deterministic
and consumes no RNG.

`analysis/live-startup-20261103-044825` additionally proves
that the `0x441488` mode-2 request with effect `39 (0x27)` resolves through
`0x44171E` to `0x4404BD` mode `3`, which is why effect `38 (0x26)` is used for
the true mode-2 fixture.

Two fresh captures close both mode-4 item branches. The HP-restore item `87`
uses `analysis/live-startup-20261103-055300`, target slot `3`, current actor
slot `0`, origin `(432,248)`, and frame SHA-256
`96d9344a8a213df0f68870c9e02c143623082bd5a5a1a5b5f4de0b9f259ee60d`.
The MP-restore item `90` uses
`analysis/live-startup-20261103-054952`, the same target and origin, and frame
SHA-256
`683d41fa2bd5c9882a8060f62222f9da786c59fa5a4e1b96d4c185dc032b33a7`.
Both Web differentials are `0/18,432`.

These runs correct the earlier resource-specific conclusion. The superseded
item-87 capture showed pixels behind icon `0x180` already black, causing a
false inference that index zero was opaque. The clean item-87 recapture and
item-90 over a gray destination expose the original `0x47E09B` operation-4
behavior: source index zero preserves the destination for both `0x180` and
`0x3C0`. The host-specific opaque-zero path has been removed.

The observer also accepts `--target-panel-source-slot`. Earlier attempts at
the full `0x441488` input transaction for non-first slots faulted because the
native input window was inactive (`analysis/live-startup-20261103-055932`,
`055547`, `055658`). The explicit mode-0 diagnostic path still calls the exact
default-row wrapper `0x44049E(actor)` directly.
`analysis/live-startup-20261103-060224` captures source slot `3`, unit `23`,
`163/163` HP and `90/90` MP at origin `(432,248)`, with SHA-256
`c9e07d2d3be8f8a253a1bd0239907f6b338fc254bf909c0d1adf8f365197b8d8`.
`analysis/live-startup-20261103-061332` adds source slot `4`, unit `15`, a
different class/HP/MP profile at origin `(432,296)`, with SHA-256
`9d9025c00547d08623a0840952d531265b7043237fdc0477ed3c92fa9733ca9c`.
Both Web differentials are `0/18,432`. `analysis/live-startup-20261103-080900`
now runs the full mode-0 outer loop for source slot `3` with
`--invoke-full-action-preview --force-native-input-window`; the observer records
preview enter/return and the resulting row has the same SHA-256
`c9e07d2d3be8f8a253a1bd0239907f6b338fc254bf909c0d1adf8f365197b8d8` as the
direct wrapper. This closes the non-first-slot mode-0 outer loop.
`analysis/live-startup-20261103-081030` additionally runs full mode 1 for the
same source slot: the source row retains hash
`c9e07d2d3be8f8a253a1bd0239907f6b338fc254bf909c0d1adf8f365197b8d8`, then
the captured opposite-side target slot `35` produces
`dff59362ad5f7685b46d7a39cdbacd71eaf5cf6135724cce7119b0ddc1c778b3` before
return value `1`. This closes the non-first-slot mode-1 outer loop. The nested
target crop is not used as the final-pixel oracle; a matching direct capture in
`analysis/live-startup-20261103-090128` provides the complete target row and
matches Web at `0/18,432`. Modes `3/4` are not valid `0x441488` branches and
stay on the direct `0x4541A9 -> 0x4404BD` capture path.
`analysis/live-startup-20261103-083735` provides the missing non-first-source
direct mode-2 row: source slot `3`, target slot `35`, effect `38`, origin
`(384,728)`, with Web `0/18,432`.
`analysis/live-startup-20261103-102117` executes the complete mode-2
`0x441488` loop, returns `1`, and records the final target row as
`unit-information-row-frame-01.bin` before application exit. The observer now
also snapshots the active indexed surface in the `0x441488` return hook, so the
row is no longer lost with the post-return RPC cleanup. The synchronized
`unit-information-function-before.bin` frame is injected as the Web
pre-surface; the resulting target row has `0/18,432` raw, pre-comparison and
comparable differences. `analysis/live-startup-20261103-101058` independently
produces a target row whose SHA-256 exactly matches the direct slot-3 row.
Arbitrary source/target/effect combinations remain open.
The effect-name branch has the matching slot-3 capture in
`analysis/live-startup-20261103-084350`, also exact at `0/18,432`.
Mode 3 likewise has `analysis/live-startup-20261103-084824` for source slot `3`
and target slot `0`; effect `39` is exact at `0/18,432`.
Mode 4 is exact for both item 87 and item 90 from source slot `3` in
`analysis/live-startup-20261103-085349` and `085446`. The captured full
`0x441488` mode-2 row is now closed as well; arbitrary unit/value combinations
remain open.

## Synchronized pre-surface row closure

`paintNativeBattleUnitInformation` and its default-row wrapper now accept the
captured native pre-surface for controlled replay. The E2E row matrix injects
that exact indexed `192x96` frame before invoking the Web implementation, then
requires all three counts to be zero: raw final indices, pre-surface indices
and the previously masked comparable subset. This closes the row renderer for
mode 0 source slots `0/3/4/8/10/12`, mode 1 source slots `0/3`, both mode-2 footer
branches, mode 3 with and without an effect name, and mode-4 HP/MP items.

This is stronger than the former comparable-only checks, which could hide a
wrong surrounding frame. It is deliberately scoped to the row transaction:
matching the live pre-surface proves the row's copy, darkening, text, icon and
gauge operations, but does not by itself prove that an independently rendered
scene produced that pre-surface. Whole-scene parity still requires a
frame-time native scene snapshot for each new camera/actor/effect tuple.

## 2026-11-04 mode-1 outer-loop closure

The observer now records each `0x451913 -> 0x47E09B` call's surface origin,
clip rectangle, draw mode and draw operation. A fresh direct mode-1 run
(`analysis/live-startup-20261104-124928`) and a fresh full `0x441488` mode-1
run (`analysis/live-startup-20261104-124644`) both report clip
`[0,56,968,832]`, origin `[0,0]`, draw mode `7` and operation `4` for the
two 24x24 status icons.

Web now routes these blits through the registered `nativeBlitSurface` instead
of a custom nonzero-byte copy. The two existing direct mode-1 rows remain
exact at `0/18,432`. The full-loop second target row is now also exact at
`0/18,432` when replayed with the row-time `function-before` surface from the
current capture. The former `081030` 354-pixel comparison used a pre-surface
cropped with the first row's coordinates and is superseded. The current E2E
therefore treats all three rows as exact rather than an expected failure.

The complete 20-test unit-information row matrix passes, covering the default
geometry, mode 0 source slots `3/4/8/10/12`, three mode-1 states including the
full-loop target, modes 2/3 direct and full-loop rows, and HP/MP mode-4 slots
0/3. The additional slot 8/10/12 captures use distinct live friendly actors
and HP/MP profiles from slot-8 map 31.
The complete 19-test unit-information row matrix now passes, covering the
default geometry, mode 0 source slots `3/4/8/10/12`, three mode-1 states
including the full-loop target, modes 2/3 direct and full-loop rows, and HP/MP
mode-4 slots 0/3. The additional slot 8/10/12 captures use distinct live
friendly actors and HP/MP profiles from slot-8 map 31.

## Structural arbitrary-value closure

`0x4404BD` has no unit-ID, actor-ID, concrete-effect-ID or concrete-item-ID
switch. Its control flow is parameterized by five mode bytes and by byte-class
predicates:

- mode 0 paints current HP/MP and the terrain/adaptation footer;
- mode 1 uses the deterministic `0x43BC4B(...,0)` base amount;
- modes 2/3 use the live effect family and reverse-effect category predicates
  plus the registered magnitude/accuracy functions;
- mode 4 uses the live restore-type byte and the registered item restore
  amount;
- all modes read the selected actor/character records for identity, values,
  class, status and icons.

The Web implementation calls those same predicates and formulas in the same
order in `src/native/functions/battleUnitHud.ts`. Tests cover every
action-status mask, every stat boundary and both action-flag states for status
text, all 729 captured equipment-text rows, effect/weather type failures, and
all five row modes. The controlled browser matrix replays modes 0-4 over
synchronized native row-time pre-surfaces for six live source actors. Changing
an actor or numeric value supplies different fields to the same verified
operations; it does not enter another native branch. The former demand for a
native screenshot of every arbitrary value therefore adds no control-flow
coverage and is closed as a structural parity requirement rather than an
unbounded screenshot sweep.
