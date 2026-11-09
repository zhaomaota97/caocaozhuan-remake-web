# Native battle effect source binding

The battle renderer consumes the session's real 128-record `0x49CF68` table.
The table is not a unit-only shadow table: actor records and non-unit effect
records share the native allocation and projection order.

## Native call chain

`0x42A054` clears a saved record's `+0x28` word and calls `0x428EB0` with the
saved identity and fields. `0x428EB0` resolves the character record through
`0x4268CC`, calls `0x426DB2` with the character type, and `0x426DB2` reaches
`0x426C6A` when the type is not already cached. `0x426C6A` reads the two
PMAPOBJ.E5 entries at `type << 1`, mirrors both 0x30-by-0x500 surfaces into a
0x3C000-byte workspace, and attaches that workspace to the resolved object.

The Web adapter now preserves that order through the registered
`nativeRebuildEffectObjects42a054`, `nativeSpawnEffect428eb0`,
`nativeResolveEffectObject426db2` and `nativeLoadPmapObject426c6a` functions.
The host supplies only the PMAPOBJ bytes, character-memory view, dimensional
queries and resource buffers.

## Browser evidence

The synthetic S00 E2E test uses character identity `0x1000`, whose native
character record is class `0x1000` and type `0`, inserts one active non-unit
record in the shared table, and executes the source-binding path.

Observed:

- requested non-unit records: `1`
- native spawn result: record `0`, identity `0x1000`
- PMAPOBJ workspaces attached: `1`
- initialized source pointer at record `+0x10`: `0`
- actor unit 35 remains attached to its original active `0x1000 | unitId`
  record and is not replaced by the effect allocation
- the source table's former slot 127 is released by the native allocator, as
  required by the `0x428EB0` first-free-slot branch

The failure case uses identity `0x1234`; the character lookup cannot produce a
class-`0x1000` source, so the native call returns `0xFFFF_FFFF`. The Web state
reports that result as an error. Following `0x42A054`, the current source
record is cleared through `0x42ABF0` before the failed `0x428EB0` call, while
the diagnostic identity remains observable instead of being silently accepted.

## EEX opcode 48 dispatch

The runner now follows the `0x40B922` split documented for opcode 48. Runtime
mode 3 forwards the tag-2 value to `0x4570EE`; every other mode awaits the
opcode-48 effect path and calls `0x42909D -> 0x428EB0`. The S00 browser test
passes `(18,5,5,0,3,17)`, allocates record 22 with identity `0x1012`, writes the
coordinate/facing/subtype fields, attaches a `0x3C000`-byte resource and sets
the native active bit. Unit tests separately assert both runtime branches and
the exact argument forwarding.

## EEX opcode 50 target path

The runner now sends opcode-50 map effects to the registered
`0x429159 -> 0x429266 -> 0x42869C` chain. `0x429266` leaves its 20,000-entry
Uint16 distance workspace at `DAT_004AAB68`; `0x42869C` consumes that workspace
through `0x42836E`. `bit << 10` is an offset into the `DAT_004AE4C8` path arena,
not an allocation length, so Web now exposes a 0x400-byte slice for the selected
bit. `0x42869C` stores the bit at record `+0x3C` and the arena offset at
`+0x3E`; these are the fields later consumed by `0x42A361`. The renderer also
keeps the complete persistent `0x8000`-byte `DAT_004AE4C8` arena and copies
each path to `pathBit * 0x400`; direction bits persist rather than being reset
on each target transaction.

The native probe `verify_effect_target_path_native.py` runs the complete chain
on a controlled 20x20 map and records `analysis/native-effect-target-path-validation.json`.
For object `(5,5,3,3)` and destination `(8,8)` with trailing value `2`, native
returns `0`, writes `[1,1,1,2,2,2,0x12,0xEF]`, leaves 63 distance cells,
sets `+0x30=2`, keeps path offset/bit zero and writes terrain pointer
`0x48B920`. A second target transaction allocates bit 1 and writes the same
path at arena offset `0x400`; native and Web both report `+0x3C=1` and
`+0x3E=0x400`. The S00 E2E observes the identical path and record states.

The battle tick now advances every active class-two record through the
registered `0x42A361` sequence runner. For the first path, Web steps
`(5,5) -> (6,5) -> (7,5) -> (8,5) -> (8,6) -> (8,7) -> (8,8)`, then returns
`0xFFFF`; `0x429D44` sets state `4`, writes `+0x3C=0xFFFF`, and
`0x42852F` clears direction bit 0. E2E verifies the final record and an empty
direction mask. This uses the already verified 480/480 native animation-runner
snapshot semantics. The Web effect driver is independent of the 400 ms battle
idle timer: it runs on the native 50 ms tick and gates each advance by
`config+8` ticks, matching the `0x429908` wait value. The remaining `0x429908`
boundary is the surrounding mouse/selection/map-loop orchestration, not effect
sequence cadence.

The first scene-loop iteration advances before that wait. Native `0x429908`
schedules `DAT_004B1B18` at loop entry, then runs `0x429D71`, `0x429F30`,
`0x4299BD`, `0x429C95`, the map rebuild and `0x429733` before reaching
`0x42C4E0`; therefore `config+8` delays iteration two and later, not iteration
one. Web now distinguishes its negative pre-loop tick baseline from an applied
wait. The focused scheduler E2E calls ticks at 0/100/200 ms with a three-tick
wait and requires advances only at 0 and 200 ms.

The asynchronous source-binding pass uses scratch records so an unsupported
identity cannot erase unrelated live `0x49CF68` state. That isolation initially
stopped one step short of the native side effect: successful scratch records
were returned to tests but never committed to the live table, leaving `+0x10`
zero. Successful records now write the complete bound record back to the live
table. Every current source slot is first cleared through `0x42ABF0`, including
slots whose `0x428EB0` resolution fails; unrelated records remain intact and
successful records receive the complete bound bytes. `reloadNativeMap()` also runs this
0x42A054/0x428EB0 resource pass in runtime mode 3 after PMAP/PALET resources
are resident, so a loaded save with non-unit map effects regains its source
without a test-only call. The focused E2E asserts the live `+0x10` value, not
merely the binding result.

The source pointer itself follows the effect cache, not the 80-slot record
table. `0x426DB2` keeps 15 PMAPOBJ cache slots, resolves or evicts one through
`0x426EFE/0x426FF1`, and writes record `+0x10` through `0x4728A0` as
`cacheSlot * 0x3C000`. Web previously overwrote this value with
`effectRecordIndex * 0x3C000` after spawn, which points at the wrong resource
when the record and cache indices differ. `nativeResolveEffectObject426db2`
now performs the native write, and the opcode-48/binding adapters only consume
the resulting pointer. A focused unit fixture binds record slot `0` to cache
slot `4` and requires `+0x10 = 0x4 * 0x3C000`.

## Final battle rendering

The battle render loop previously consumed the correct `0x49CF68` order but
skipped every non-unit entry. Those entries now execute the registered
`0x427A94 -> 0x42A2C4 -> 0x47E09B` path:

1. project the record through `0x4272C5` using the real battle PMAP header;
2. resolve the PMAPOBJ source at record `+0x10`;
3. transparent-blit the indexed 48x64 frame into a 640x440 native surface;
4. convert only the flushed region through the active scene palette;
5. compose it back into the shared render list at the native depth position.

The source-binding E2E now waits for the scene palette, captures a unit-only
baseline, binds the effect source, and requires changed Canvas pixels. Those
changes are constrained to the record's final `+0x1E/+0x20` 48x64 screen
rectangle. This verifies real integration rather than allocation metadata.

A separate runtime path starts from an otherwise loaded battle and executes
opcode 48 directly. The host now ensures both `PMAPOBJ.E5` and the current
battle PMAP are resident before rendering, matching the native initialization
precondition. It also treats record `+0x10` as the absolute native source base:
the `0x42B010` result is a base-plus-frame address, so the resource adapter
subtracts the base before indexing the `0x3C000`-byte workspace. The E2E spawns
identity `0x1012` into slot 22, requires Canvas pixel changes inside the final
48x64 rectangle, and then verifies the opcode-50 path sequence and native bit
release. The slot-22 allocation exposed the prior defect because only slot 0
has a zero resource base.

## Explicit boundary

This closes source allocation, opcode-48 dispatch, opcode-50 target generation,
path animation, direction-bit release and battle-table PMAPOBJ composition.
Uncaptured arbitrary animation/pixel variants outside the verified frame
selection and renderer path remain open.

## Campaign runtime effects

Loading a save replaces all 128 records at `0x49CF68`, but the renderer used to
keep the previous battle's unit-to-slot bindings. Its next draw could therefore
clear the newly loaded record's `+0x28` active word even though `0x42A5C3` had
just restored it. `reloadNativeEffectTable` now rebinds the render slots to the
replacement record bytes and clears the stale unit map before drawing.

The campaign `spawnMapEffect` path no longer returns early. It executes the
native `0x42909D -> 0x428EB0` allocation, then reruns `0x427E77 -> 0x427C37 ->
0x427A94` so the new PMAPOBJ source is composed in native depth order. Explicit
effect targets also refresh that composition, and the 50 ms sequence tick only
advances identities created at runtime. This preserves the seven active records
restored from the D partition while allowing subsequent effects to advance and
change `+0x2A/+0x2E` through `0x42A4F5`.

The focused E2E loads slot 2, observes the seven stored identities, spawns
runtime identity `0x1012`, and verifies that the composed request count grows
from seven to eight.

## Render-entry classification

The direct-call verifier `tools/verify_effect_render_boundary.py` scans the
checked-in pseudocode and finds one caller of `0x427A94`: `0x427FF2`. The only
direct callers of `0x427FF2` are `0x428160` and `0x429908`, reached through the
story scene refresh and message loops. A hidden native slot-0 load reached the
real 20x20 battle surface with runtime mode 3, and hooks on `0x427A94`,
`0x427FF2`, `0x428160` and `0x429908` recorded zero hits over the 45-second
post-load sample. The trace is under
`analysis/live-startup-20261027-194156`; the combined result is
`analysis/native-effect-render-entry-validation.json`.

This proves the captured battle frame does not enter the story `0x427A94`
render chain. A separate hidden 60-second new-game story trace recorded one
`0x429908` scene-loop entry, fourteen `0x427FF2` scene draws and fourteen
`0x427A94` effect draws. Adjacent `scene-draw`/`effect-draw` hits share the
same `0x429987` call-site return address, proving the runtime story sequence
`0x429908 -> 0x427FF2 -> 0x427A94` rather than inferring it from static xrefs.
The raw trace is `analysis/live-startup-20261027-211157/events.jsonl` and the
machine-checked derivation is
`analysis/native-effect-render-entry-validation.json`.
Later scenarios and later story state variants still need their own captures.

## Depth-order closure

`tools/verify_effect_depth_sort_native.py` calls the real `0x427B5C` and
`0x427C37` in a suspended Ekd5 process. It captures 128 deterministic record
sets containing 2323 records across counts `2..32`, all map coordinates
`0..99`, depths `0..20`, and projection values on both sides of `0x7FFF`.
`tests/unit/native-effect-depth-order.test.ts` replays every case through the
Web port. The fixture exposed a signedness defect: the original compares the
projection table as `ushort`, while Web compared `Int16Array` elements
directly. Values above `0x7FFF` therefore moved behind negative-looking cells.
The port now masks both priorities with `0xffff` before comparison, and all
2323 native rows match.

`tools/verify_effect_frame_offset_native.py` calls `0x42B010` with 256 cases
covering full 16-bit frame indices, all 20 frame columns, signed resource bases
and 32-bit wrap boundaries. Web's `nativeMapRecordOffset` matches every native
return after unsigned normalization. This closes frame selection and arithmetic
for the PMAPOBJ workspace; only unreferenced pixel/resource variants remain.

The remaining boundary is indirect/virtual invocation of the story renderer in
uncaptured modes, arbitrary later story mutation, and PMAPOBJ scene-controller
states beyond the captured scenes. PMAP map-mask selection is now separately
closed: `tools/probe-native-map-mask-427ff2.py` executes the original
`0x427FF2` over 265 controlled 4000-word states, and the Web function matches
the complete leaf-call order, all 8x8 blit coordinates, tile-resource offsets,
row strides and 16-bit X wrap behavior.

### Scene-controller loop boundary (2026-11-07)

The `0x429908` break condition is the exact mask `0x6E`: bits `0x01/0x10`
continue the loop, while `0x02/0x04/0x08/0x20/0x40` exit. The controller also
schedules configuration byte `+8` before every iteration. A focused unit
matrix now covers single and multi-iteration paths, every break bit, the
non-break bits outside the mask, and wait values `0..255`. It verifies one
`0x426BA3` entry, one mouse poll per iteration, one timer write per iteration,
and render-frame pairs only on non-terminal iterations.

A direct suspended-process probe of the full `0x429908 -> 0x4299BD` path was
rejected: `0x4299BD` reaches window, GDI, effect-record and scene-queue globals
that require a completed live runtime, so a synthetic object graph is not an
authoritative oracle. That failed probe was removed. The loop skeleton is now
covered deterministically, but real scene-controller/commit state remains in
the open boundary until captured from a live slot or scenario.

### Live slot-2 scene-controller trace (2026-11-07)

The updated GUI observer loaded slot 2 through native `0x41AC86` in hidden
background mode, with audio muted and the completed-load snapshot enabled. The
live process reached mode 2 with seven active `0x49CF68` scene objects,
including identity `0x1014` at map cell `(64,64)` and screen origin
`(312,296)`. The opcode-45 branch queue repeatedly scanned the seven R_36
values while row 1 remained `0xFFFF`.

`tools/observe-live-scene-controller.py` attached a second Frida session and
streamed addresses `0x429908`, `0x4299BD`, `0x4181DD`, `0x4182A4`,
`0x429733`, `0x427FF2`, `0x427A94`, `0x428160`, `0x4281B3` and `0x427F8E`.
The first hook revision incorrectly treated `0x429733` as RVA `0x09733`; those
`0x409733` hits were not scene selector calls and are not parity evidence. The
probe now uses the correct `0x29733` RVA.

With the corrected hook set, slot 2 reaches the live mode-2 scene controller
without object selection. `0x4298B6` and `0x40B913` execute once, followed by
the exact chain `0x4281B3 -> 0x428160 -> 0x427F8E -> 0x427FF2 -> 0x427A94 ->
0x429908`. The controller then records 21 iterations of `0x4299BD` followed by
`0x427F8E/427FF2/427A94`, with interleaved `0x429733 -> 0x4182A4` selector
zero calls. Every sampled state has runtime mode 2 and `selectedIndex=0xFFFF`.

The earlier hidden-input failures only show that object selection was not
committed; they do not show that the controller was unreachable. The live
default loop is captured by
`analysis/live-r36-branch2thread-observation.json` and validated by
`analysis/live-scene-controller-validation.json`.

The probe then invoked the registered native row writer `0x410077` with
`identity=0x14` and set common bit `0x20` while the slot-2 process remained
live. The first `0x4119E7` evaluation changed from
`row1=0xFFFF/result=0` to `row1=20/result=1`; the story cursor advanced to
offset `5015` and executed branch `1/1` opcode `20`. This is direct native
evidence for opcode-45 branch selection beyond the previously captured
opcode-7 party-confirm path. The branch then stopped in its presentation wait;
the controller entry itself is verified separately by the corrected live
scene-controller trace. Evidence:
`analysis/live-scene-controller-observation15.json` and
`analysis/live-startup-20261107-231558`.

Six further live slot-2 runs repeated the row write for values
`19,6,15,1,12,23`. Every corresponding `0x4119E7` predicate returned `1`,
while the untouched row1 `0xFFFF` baseline returned `0`. This closes the live
predicate matrix for all seven R_36 branches. Only the first value also enters
its branch body because the controlled `0x410077` writer does not invoke the
`0x4180C1` active-branch commit used by the player selection path. Branch
bodies `1/2`-`1/7` therefore remain open. Evidence:
`analysis/live-r36-predicate-matrix-validation.json`.

The active-branch commit was also decomposed into explicit
`0x410077 -> 0x4180C1(interpreter, 0xFFFF)` calls. Invoking `0x4180C1` from
the Frida RPC thread fails inside the interpreter state (`0x80000` access),
confirming that this continuation must run on the native game thread. The
failed commit RPC was removed. Rows `1/2`-`1/7` therefore remain body
continuations rather than predicate gaps.

A final in-thread experiment queued identity `19` before load and rewrote the
native `0x429733` cdecl arguments on the game thread (`selector=1`,
`identity=19`). The real `0x4181DD` then executed once without fault, and the
story predicate returned `1`. The branch body still did not enter, so this
proves game-thread selector dispatch but not the post-selector body boundary.
Evidence: `analysis/live-r36-branch2args-observation.json` and
`analysis/live-startup-20261107-235613`.

## Effect cache and object lifecycle closure

A follow-up comparison of `0x426FF1` found a host-boundary substitution. When
all fifteen effect cache classes were occupied, Web called a host
`findFreeCacheSlot()` and then threw if it returned `0xF`. Native
`0x426FF1` instead calls the registered `0x427040` selector, which chooses the
occupied class with the greatest age. The selected class is then replaced.

The native function now evicts through `nativeSelectOldestClass427040`; the
host no longer owns cache selection. Tests cover the full 15-slot cache and
deterministic oldest/tie selection.

`0x426DB2` object resolution also now has branch coverage for all three native
default routes: type `>= 0xCE`, no free object among slots `0..0x7F`, and the
normal cache-hit path. A cache hit must reuse the resident `0x3C000` PMAPOBJ
workspace without reopening `PMAPOBJ.E5`. The focused opcode-48 source-binding
E2E remains green.

The `0x428EB0` fallback ordering is now pinned as well. After the active-record
lookup, an identity whose high nibble is not `0x1000` resolves the initialized
`DAT_004A1100` object (`word=0x3000`) and returns `0xFFFFFFFF`; it must not use a
character record supplied by the host. For an invalid initial position, a
nonzero identity mask enters `0x428DAB` random placement, while a zero mask
first asks `0x429017` for the first active fallback record and only then uses
random placement when none exists. Tests cover both paths and the
lookup-before-identity-status order. The unused host `random100` adapter was
removed so every fallback coordinate comes only from the registered native RNG
state corresponding to `0x47FB13`.

The fallback table wiring was corrected on 2026-11-08. `0x429017` starts at
`DAT_0049CF30` and advances seven little-endian words, so its four records are
14 bytes apart and occupy `0x49CF30..0x49CF67`. Both campaign-object and battle
effect hosts had incorrectly passed the first four `0x49CF68` effect-object
records (64-byte stride). A dedicated `nativeEffectFallbackRecords(memory)`
reader now exposes exactly four 14-byte memory-backed rows at the native
address, and `effect-spawn.test.ts` pins the address, stride, record count and
boundary immediately before `0x49CF68`.

The same audit removed three further dead host controls: `slotActive`,
`resetEffectObject` and `effectResourceSize`. Object activity is read directly
from record `+0x28`, record initialization is owned by `0x426DB2`, and the
attached PMAPOBJ region is always the native `0x3C000` workspace selected by
`0x426C6A`. No host adapter can now change those gameplay/resource semantics.

The final record initialization also now preserves `0x428EB0`'s
`param_4 = 0` write. A nonzero caller value is required to exercise the
regression test, which proves record `+0x08` remains zero while the following
arguments retain their native positions.

The mode-1 `0x428DAB` collision scan previously tested byte `+0x00` for an
active object. Native `0x418E50` reads the word at `+0x28` and checks
`0x8000`; the test therefore marks an object active through `+0x28/+0x29` and
forces the first RNG point to collide. Web now rejects that point and consumes
the second native RNG pair.

The same audit found that both effect hosts created a fresh
`NativeGameRng(0)` when the runtime was constructed. Native random placement
calls `0x47FB13`, which reads and advances the single global stream at
`DAT_0048ECD4`; it is shared with combat effects and the rest of the session.
Creating a host-local generator reset that stream at every binding/spawn
transaction and could therefore choose a different placement than native.
`S00Session.rng` is now the sole production owner and is passed through
`BattleCanvas` into campaign object binding, PMAPOBJ binding, opcode-48 spawns,
opcode-50 target execution and sequence advancement. Those host adapters now
require the injected stream and fail explicitly if `0x48ECD4` is not connected,
so a future call site cannot silently create a second random sequence.
The same audit removed the last implicit seed-zero fallback in the strategy
controller's reversed-effect value path. All production construction now
resolves to the single session RNG instance.

`native-effect-object-rng.test.ts` proves the runtime retains the exact supplied
object. Starting from `0x12345678`, the native `0x47FAE7` state advance is
`0x0B719151` and its `0x7FFF0000` result is `2929`. The production E2E forces
the `0x428DAB` random-placement path after fixing the global state and verifies
both session and renderer expose the same advanced state. The opcode-48
fixture now pins the global state immediately before its spawn because the
opening transaction legitimately consumes the same native stream.

A registration audit found `0x426EFE` attached to a fixed
`[65,0,100,0,...]` class-id table without a matching `0x426AFE` pseudocode
function. `00426efe.c` instead defines the 15-entry effect-cache lookup over
`DAT_0049EFB0`. The registration now belongs to
`nativeFindEffectCacheType426efe` in `effectSpawn.ts`; the unsupported
class-id helper/table was removed. `npm run check:coverage` regenerates the
port map with `0x426EFE` pointing to the effect-cache implementation.
The lookup parameter is now compared as the native `ushort`: value `0x0107`
does not match cached byte `7`, whereas the previous `& 0xFF` normalization did.

The `0x429266` distance expansion also had an extra occupancy gate. Native calls
only `0x4281C7` for each directional neighbour, then delegates the combined
footprint and nearby-effect decision to `0x4295A6`. Web's early `0x42830A` call
left blocked cells at `0xFEFE`; native marks them `0xFEFF`. The search now uses
bounds-only adjustment at this step, and a fully blocked host proves a
`0xFEFF` neighbour without a reachable queue entry. The same bounds-only call
is used for each `0x42869C` path step, matching the native call sequence.

The path-writer failure return is corrected as well. When all 32 direction bits
are allocated, native `0x42869C` returns `0x0000FFFF` and its caller tests the
low word. Web previously returned `0xFFFFFFFF` from the writer and compared the
full value. The writer now returns `0xFFFF`, and opcode-50 treats any nonzero
writer result as failure.

The `0x427FF2` map-overlay renderer now receives the native 200-word tile-index
row stride. `0x4276F3` fills 50 rows of 80 entries inside a 200-word stride and
initializes `DAT_0049CEB0` to 200; two Canvas hosts still supplied 80. The
placeholder zero tile banks hid this in pixels, but a real tile table would
read the wrong row from row two onward. Both production hosts and the focused
renderer test now use 200.

The underlying `0x4284C5` allocator now preserves its full native return shape.
For bits `0..15` the high word is zero; for bit `16..31` the high word is
`(1 << bit) >> 16`, so successful returns include `0x00010010` and
`0x8000001F`. Callers still consume only the low word, while the registered
function contract is no longer flattened to a bit number.

Evidence: `tests/unit/effect-spawn.test.ts`,
`tests/e2e/s00-load.spec.ts`, and pseudocode `00426db2.c`, `00426ff1.c`,
`0042702e.c`, and `00427040.c`. Dynamic scene-controller/map-mask combinations
outside captured scenes remain open.

`0x429017` also invokes native `0x41E405` and `0x426ABD` before selecting a
fallback record. Web now awaits the browser adapter for the ten-level palette
fade, executes the roster-index selector, and only then performs the four-record
coordinate scan. The Canvas adapter preserves one paint per native message pump,
one native tick per 8-bit fade level, full-palette restoration and the final
three-tick hold. `tests/unit/effect-spawn.test.ts` proves that record activation
performed by the fade cannot affect selection until the fade transaction has
completed.

The production Canvas adapter now also performs the final owner repaint after
the three-tick hold. Native `0x41E405` ends with `0x475F45`, which resumes the
three list panels and two image controls after restoring the full palette.
Because the browser host composes those owner layers onto one Canvas, the
equivalent side effect is one complete draw after the hold. Without it, the
shared surface could retain the last shaded frame even though the native owner
controls had resumed.

## Production `0x429C95` prune branch

The production sequence helper had reduced `0x429C95` to its class-two advance
branch. Native checks the active word at `+0x28`, then has two mutually
exclusive paths for each live record:

- state word `+0x30 == 2` enters `0x42A361`, and a low-word `0xFFFF` result
  enters `0x429D44`;
- every other state skips `0x42A361` and enters `0x429D44` immediately.

Web previously skipped the second path. Active non-state-two records therefore
remained in the shared `0x49CF68` table, kept participating in render/hover
order and retained their `+0x3C` path-bit owner. The production host now uses
the same two-branch control flow: it clears the `0x42852F` direction bit,
writes state `4`, and resets `+0x3C` to `0xFFFF` before returning the diagnostic
result.

Evidence:

- `docs/native-main/pseudocode/00429c95.c`;
- `docs/native-main/pseudocode/0042a361.c`;
- `docs/native-main/pseudocode/00429d44.c`;
- `tests/unit/native-effect-object-rng.test.ts` for the non-state-two branch;
- the focused R00 effect E2E for unchanged 43/32/32/21 tick trajectories.

The remaining R00 boundary is still the exact wall-clock phase and palette
composition after the last captured tick. This fix closes stale active-record
residency; it does not claim those later phases are complete.

The Web target trace now timestamps `0x429159` at function entry, before any
awaited PMAP/PMAPOBJ preparation, and separately records completion. The native
observer also samples at function entry. This prevents resource-load or
rendering time from being misreported as EEX call spacing. Earlier Web timing
values in `analysis/r00-web-effect-target-timing.json` were completion-based
and are not a valid wall-clock parity oracle.

Each trace row also records the shared `0x42852F` direction-bit word before and
after the call. The focused R00 E2E compares all eight transactions against
`tests/fixtures/native-r00-effect-targets.json`, including the exact flags
sequence `0 -> 1`, `1 -> 1`, `1 -> 3`, `3 -> 7`, `7 -> 1`, `1 -> 3`,
`3 -> 7`, `7 -> 15`. This closes the target-transaction flag evidence without
substituting the final aggregate flag value for per-call side effects.

The shared-table audit exposed one battle-only boundary. `0x429C95` prune
semantics cannot be applied indiscriminately to the battle sequence timer:
the same `0x49CF68` table also contains unit-bound actor render records. The
battle timer now passes only slots whose render entry has no bound unit, while
campaign mode continues to use the campaign-effect identity set.

`0x429D44` intentionally leaves the `+0x28` active word set; it writes state
`4` and resets `+0x3C` to `0xFFFF`. A following scene pass therefore takes the
non-state-two release branch again. The path E2E now pins that repeated release
without allowing a second `0x42A361` advance or actor-slot retirement. The same
test uses captured subtype `17`, whose class-19 frame `79` is transparent, so
it now asserts zero visible pixels; the neighboring subtype-0 opcode-48 case
continues to cover the non-transparent render path.

## Save-load `0x49CF68` memory commit

The `0x41AD06` save path restores 128 sparse effect records from the D
partition. Web previously rebuilt the session record array but did not commit
those records back to the native `0x0049CF68` memory window. Functions that
consume the fixed address, including `0x427E77` and campaign object composition,
therefore observed the pre-load memory image even though the session table held
the restored records.

`reloadNativeEffectTable` now copies all 128 complete `0x40`-byte records into
the native address before replacing render slots. The slot-3 load E2E compares
the complete `0x2000`-byte session image with the memory-backed table and
requires byte equality.

The EEX `spawnMapEffect` host passes `deferSceneComposition=true`: `0x428EB0`
commits the record, and the following native scene frame's `0x427A94` pass owns
projection. Direct renderer/test calls retain the previous default composition
path so a runtime opcode-48 object can be inspected immediately after spawn.

The session no longer owns a second detached 128-record array. At construction,
the initialized records are installed at `0x0049CF68` and the session table is
composed of `0x40`-byte views into that memory. Native lookup, dispatch, save
restore, renderer slots and campaign composition therefore mutate one canonical
state image.

Making the table memory-backed exposed a stale composition race: an earlier
`0x427A94` campaign refresh could finish after a new opcode-48 spawn and project
the new record before the next scene frame. `spawnNativeEffectObject` now waits
for the existing composition tail before entering `0x428EB0`. The focused R00
E2E still matches all `43/32/32/21` sequence steps, and the full slot-2 story
save E2E still passes with the original 150-second timeout.
