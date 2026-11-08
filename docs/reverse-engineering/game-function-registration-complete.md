# Game-function registration milestone

The current native ledger contains 2749 functions. Registration now covers
2749 entries:

- every game function in `0x0040xxxx` through `0x0047xxxx`;
- 292 entries in `0x0048xxxx`;
- no unregistered ledger entries.

This is a registration milestone, not a parity-completion claim. The registry
currently has 2749 `ported`, 0 `partial` and 0 `unsupported` entries.
Partial entries retain
explicit host boundaries for GDI, window management, file I/O, audio, resource
storage, clocks or message pumping.

The native-call address audit corrected 401 string-dispatched calls whose
addresses had lost their `4`/`40` prefix. Examples include `76176 -> 476176`,
`43aed -> 443aed`, `18c90 -> 418c90` and `7126 -> 407126`. A unit test now
checks every literal `call('…')` in `src/native` against
`data/native/function-index.json` and requires zero unresolved addresses.

The latest lifecycle pass corrected the shared native control layout
(`+0 = vtable`, `+4 = previous WndProc`, `+8 = HWND`), routed menu-owner child
destruction back through `0x473110/0x46E377`, and restored 21 `0x481100`
wrappers to callback registration instead of incorrectly invoking their callback
targets. Two large thunk bodies (`0x453EE3/0x454003`) were returned to
`partial` because their prior simplistic forwarding did not implement the full
native routines.

The window-subclass pass closed `0x46254D`, `0x462696`, `0x46280A`,
`0x464A44`, `0x462934` and `0x4629DF`. Binding now calls the native linked-list
insertion with the backing controller identity, detach calls the native removal
path before restoring the previous window procedure, and `WM_DESTROY` commits
that detach before clearing the controller's `+8` window field. The
`0x4629DF` adapter also stopped inventing a return value: the native pseudocode
declares the routine `void`, so only the stored-procedure call and its side
effects are preserved.

The small-map pass closed `0x44A436`, `0x44A6DB`, `0x44A88A`, `0x47EC2B`
and `0x44A971`. Unit and viewport painters now perform their own native
surface-3/mode-7 selection and surface-0 restoration instead of relying on the
caller, while window placement and work-area queries remain platform sinks.

The effect-map pass closed `0x42739B`. Its fixed table is now represented as
the native eight 14-byte records cleared by the `0x70`-byte initialization,
so all `0xF1xx` through `0xF8xx` branches have their original destination
record instead of folding the final four classes onto a four-entry substitute.

The action/terrain UI pass closed `0x45BD05` and `0x46C4B9`. The action-menu
owner-draw path preserves the native control-ID mapping, bitmap resource,
parameter record and common button painter order. The terrain column-width
path preserves both native text measurements and the column-zero `+5`, `0x33`
floor and `+0x36` adjustments.

The NamePut drawing leaves `0x460C6C` and `0x460BCB` are now complete at the
registered-function level. They retain surface 9 selection/restoration,
rectangle operations, render mode 7, text-cell origin, text color writes,
width calculation and final transfer parameters. The containing hide and
layout routine remained partial because its window/menu side effects were not
fully wired.

The NamePut hide leaf `0x460B9E` is now complete: it hides the native window
only on the visible-to-hidden transition, preserving the inverted `+8` flag
semantics without clearing the copied label. The layout routine now clears and
paints the backing surface before menu suppression and unchanged-position
checks, leaves the two stored anchors unchanged, and orders `MoveWindow`,
`ShowWindow`, text copy and `UpdateWindow` as in the original. Its menu
suppression now calls the registered `0x425C0D` directly with the native
`DAT_00497FB0` mouse state and message-pump/client-query host sinks.

The hover terrain selector `0x429D71` is now complete. Each call clears the
native unit-name, terrain and slot outputs before checking the selector gate
and last-list index; the reverse scan then preserves the native status/type
filter, 48x64 inclusive hit rectangle and immediate `0xFFFF` terrain return.
BattleCanvas and the effect-selection loop now consume the same explicit
output state.

The graphics bootstrap `0x47CB16` is now complete. Bitmap-object inspection
and palette-table writes call `0x47F3E6` and `0x47F402` directly, while the
remaining font/DC/version operations stay at the Win32 host boundary. Surface
creation, palette initialization, 32x16 scratch bitmap, map mode, font/text
metrics and version platform flag retain native order.

The resource-view accessor `0x47FA40` is now complete. Its mode-2 path clamps
to the view limit and calls the registered `0x47F9E2` 0x4000-block
normalization instead of treating the operation as a fresh host allocation.
All resource pointer call sites now pass only the original four arguments.

The graphics-surface lifecycle batch closed `0x47EE0D`, `0x47CA88`,
`0x47CAE3` and `0x47D340`. Native dimensions, current index, handle, flip and
dirty-rectangle writes retain their original order. Graphics teardown/rebuild,
window positioning, address locking and surface initialization remain explicit
drawing/window host sinks.

The drawing accumulator `0x47C883` is complete. Zero-sized rectangles return
without a flush, nondeferred drawing flushes immediately, and deferred drawing
preserves the two independent native unions for x/width and y/height.

The control drawing wrappers `0x462A0C` and `0x471411` are complete.
`0x462A0C` forwards the stored window and fixed background parameters to
`0x47109E`; `0x471411` preserves nine-point font scaling, shadow color,
text-with-shadow output, text extent and font restoration order. All remaining
operations in both functions are drawing/window host sinks.

The confirm-dialog layout `0x46F335` is complete. It preserves multiline text
measurement, minimum control geometry, vertical centering, the full native
style dword rather than only its low bit, the three-button collection limit,
button sorting/redistribution, focus selection and final theming order.

The movement-budget function `0x43F74F` is complete. Its test now executes all
487 captured rows, covering every original item plus synthetic category/value
and slot combinations. Base class movement, byte-wrapped equipment bonuses,
status flag 2, movement-tier adjustment and byte saturation are all matching.

The duel text panel `0x4431AF` is complete. Pane-base/strip selection, empty
text restoration, three-row paragraph rendering, cursor restoration and
message sends retain native order. Timing now follows the original three
branches only: speed codes 0, 1 and 2 wait 5, 12 and 20 ticks, while mode-zero
speed code 3 and other codes perform no pacing call.

The victory-condition panel `0x44BD27` is complete. It preserves the viewport
strip pass, byte-truncated column count, responsive 0x20/0x30/0x40 text size,
shadow/main/bitmap text passes, 30-byte line construction, turn-limit text,
wait calls, overlay restoration and final battlefield cell redraw.

The battle-opening banner `0x44BAC2` is complete. Its byte-truncated column
split proceeds from the center outward, selects the native 0x30/0x40 text
size, performs the shadow/main/bitmap passes with alignment 1, waits 20 ticks,
restores overlay byte +0x6D and redraws every battlefield row and cell.

The palette-layer reset `0x47CF49` is complete. It initializes eleven fixed
value arrays, all clip/secondary/view rectangles, the paired-zero block and
five global dwords before refreshing each indexed surface and restoring the
selected palette/window visibility.

The equipment popup window procedure `0x46C065` is complete. Base-window
dispatch, initialization, close/detach, four command branches, owner draw,
measurement, capture hit testing and mouse-up forwarding retain native order.
The mouse-up branch now returns the direct `0x46A852` result instead of
discarding it.

The story-portrait pair `0x432ED9/0x433070` is complete at function level.
The `0x432ED9` decode target now uses the native `0x48C930` slot value instead
of writing through the `0x48C950` read-back surface. Both routines call the
registered presentation nesting, indexed blend and surface-blit functions in
their original order; resource storage, surface flush and clock/message-pump
operations remain host sinks.

The AI range initializer `0x43A28A` is complete. It derives the attack shape
through `0x43F8BE`, writes the `0x436586 -> 0x437A04` actor and range layers,
preserves the candidate-list side effect, and derives the danger layer through
the native low-health and terrain-relation paths. `0x43AAFB` now performs its
own range enumeration, equipment-slot and equipment-category predicates,
ordinary and special-range candidate scoring, same-score selection and
dead-target rescan.

The PMAPOBJ expansion `0x426C6A` is complete. It opens the E5 container,
decompresses the even/odd resource pair through `0x41FC89`, writes the native
`0x00000/0x1E000` regions, and mirrors both 48x1280 surfaces through
`0x41EE53` into `0x2D000/0xF000`. Resource storage remains a host sink.

The unit terrain draw `0x45137C` is complete for both 48- and 64-pixel sizes.
It preserves MARK offset selection, `0x430A07` masking, terrain-13
state/phase resource selection, mirrored overlays, the centered second draw
and both `0x451913` layer calls. Resource storage and final raster output
remain host sinks.

The Gate terrain overlay pair `0x456140/0x4567C1` is complete. Both preserve
the 250-entry five-byte overlay table, original MAP-byte storage, 1x1 versus
3x3 redraw selection, camera centering, adjacency sound/wait rules and the
`GATE.E5` even/odd resource indices. The 3x3 branch copies nine native map
tiles with the original `0x240` source stride. Resource storage, audio and
clock operations remain host sinks.

The scripted movement presentation `0x4570EE` is complete. It preserves actor
status filtering, configuration lookup, `0x4573C1` transition selection,
direct versus twelve-slice movement presentation, indexed resource slicing,
unit terrain draws and small-map refresh order. Presentation nesting now uses
the registered `0x41E5DB/41E5F6` state; indexed resources, audio, clocks and
final surface rendering remain host sinks.

The camera rectangle flash `0x45A0CE` and unit relation predicate `0x45AFCA`
are complete. The flash preserves clipping, centered camera movement and the
three alternating `0x451C2A`/`0x451CD8` redraw passes. `0x45AFCA` now resolves
character identities through `0x477ADC`, walks the eight native directions,
handles `0x45B371` selector queries and evaluates both `0x45B2A8` action
availability directions for mutual-action mode. Its `0x451C2A` dependency now
also writes the full native 48x48 alternating mask.

Camera command parsing `0x416CBB` is complete. It preserves the five
`0x4183F7` parameter reads, `0x8000` missing-value status, `0xFFFF` mode
normalization, the four-byte global rectangle state, runtime-mode gate and
the `0x45A0CE` dispatch. The EEX runner uses the same parsing helper to
produce its renderable rectangle command.

The special-unit pass `0x421F04` is complete. It preserves the `0x74`-entry
selection scan, UNIT_SPC resource index, inactive-actor darkening, status
offsets `0x1B00/0x2400`, idle type table, mirrored idle type one, damage text
colors and E5 cleanup. Unknown idle types now advance the selection index
before cleanup instead of repeating the same unit. E5 storage, indexed
surfaces, overlay drawing and damage text remain host sinks.

The reverse effect-value selector `0x43C548` is complete. All HP/MP maxima,
target-strength, proc-threshold, no-random, relation clamp and RNG draw-order
branches are covered; record fields and RNG state remain explicit native-state
inputs.

The active-unit special layer `0x404186` is complete. The missing native
early return for a nonzero active byte was restored before the selection scan.
The action `0x11/0x19` tile, overlay, damage text, sound, wait and final byte
restoration paths retain their original order; message pumping and indexed
surface output remain host sinks.

The final UI thunks `0x4646AF` and `0x478F7B` are complete at function level.
The list-row drawer preserves parent-window projection, selected-row offset,
brush fallback, pen restoration and per-column separator order. Unit-info tab
initialization preserves the five tab items, five child dialogs, current-tab
selection and final information refresh. Window, brush, pen and dialog
services remain host sinks.

The item-grant handler `0x4143C2` now preserves all four native parameter
semantics, including the tag-2 target selector that is forwarded to the
`0x45991B` item-use controller. Explicit quantity, `0xFFFF` normalization,
average-level default quantity and `0/1/5` statuses are retained. Inventory
insertion and battle-runtime use are executed in native branch order, followed
by the conditional item-discovery write. Indexed-surface loading and drawing
remain host sinks.

The opcode-69 pre-battle handler `0x4122F1` is complete. It preserves the ten
parameter readers, writes the native enable flag, party/config bytes,
scenario-level byte and conditional option words, and keeps missing status 5
distinct from the `0xFFFF` defaults.

The opcode-72 actor-setup handler `0x412DD6` is complete. It scans source
records 0x0F through 0x72, normalizes all five `0xFFFF` fields, and writes the
matched 0x40-byte record at `+0x14`, `+0x18`, `+0x1C`, `+0x20` and `+0x21`.
The captured native prefix records are retained alongside scenario state so
the writeback reaches the same source table used by setup loading.

The opcode-70 setup handler `0x4125C5` is complete. It consumes twenty
11-parameter rows, applies the signed `0x41885A + 0x496E23` tier base, maps
directions through `0x449B27`, and writes all native source-record fields for
records 0x0F through 0x22.

The opcode-71 setup handler `0x4129A4` is complete. It consumes eighty
12-parameter rows, preserves the two independent `0x0026` flag inputs, and
writes the tier, direction, AI and conditional target fields for records 0x23
through 0x72.

The ordinary-damage strike `0x43BC4B` is complete. Mode zero bypasses the
`0x43B4B0` hit check and consumes only the seven-value damage variation;
other modes preserve the existing accuracy and random-stream order. The
implementation matches all 1984 captured damage rows and their live random
states.

The manual-item dispatcher `0x41DC43` is complete. All category routes,
action `+0x1C` success gating, normal/free-use stock decrement and the two
`0x479A01` target/owner refreshes are preserved. It matches all 48 captured
restore-dispatch combinations and is used by the live manual-item action.

The victory-reward handler `0x41688B` is complete. Its eight native
parameters now remain distinct: three item ids, three quantities and the
drop flag. The party leader contributes `level * 100 + 700`, money is added
before item insertion, missing quantities are derived from the
post-presentation level, and each reward passes through the native item-use
controller followed by its conditional discovery write.

The promotion-item controller `0x41D4DB` is complete at function level.
Context creation/destruction, pre-promotion HP/MP growth and refill, saved and
new SPC resource blocks, both sixteen-frame presentation loops, class
replacement, the initial actor refresh, learned-spell scan and final actor
refresh now follow the native call order. Indexed drawing, sound and timing
remain host sinks.

The opcode-77 effect handler `0x4150E7` is complete. All thirteen parameter
positions apply their native sentinel widths before any actor or area
resolution, and parser failure is now distinct from a valid no-effect result.
The ordered optional, main, seventh and eighth effect branches remain intact.

The application adapter for `0x406710` now preserves its boolean return
(`actor + 4 < 0x23`) instead of exposing the raw slot. This fixes the native
target selector's friendly/opposite comparison and prevents same-side effects
39 and 57 from remaining inside their polling loop.

The opcode-50 target handler `0x4132D4` is complete. Its six original
parameters now retain the tag-2 actor value and three tag-4 values instead of
being replaced by a predicate. Non-battle execution returns the map-effect
target with scene status 1/2; battle mode 0/1 resolves actors only from the
status-class-2 slot table and returns status 0 when no target exists.

The opcode-18 choice handler `0x411DB9` is complete. CP936 text is truncated
at the native `\n&` marker, only the first three lines reach the menu, ASCII
labels preserve `1.` through `3.`, missing metadata returns status 5, and the
1-based UI selection is stored for the opcode-19 comparison.

The battle action-entry function `0x44E0D9` is complete. Its internal early
return, 0x23-slot actor scan, mode 0/1 selection, coordinate lookup, state
byte and map-callback order are native. The final `ASave` call is an AutoDLL
jump bridge, not an unrecovered Ekd5 state machine; the external bridge is
explicitly represented without a scene-level substitute.

The zero-filled CRT allocator `0x484E30` is complete. Multiplication, zero
and sixteen-byte size normalization, small-heap threshold fallback, explicit
zero fill and the `0x481000` low-memory retry gate remain native. Browser host
code supplies only the concrete backing buffers.

The CRT runtime-environment probe `0x48044D` and call-setting-frame trampoline
`0x482720` are complete. Their native option, flag, drive-letter, heap-state
and argument ordering remains in the handlers; the browser host supplies only
OS probes and the platform trampoline itself.

The remaining twelve captured-frame CRT/SEH bridges are complete at function
level: `0x480B90`, `0x480BD0`, `0x480C40`, `0x480D10`, `0x480DE0`,
`0x480F9A`, `0x480FBD`, `0x480FC6`, `0x481D20`, `0x482250`, `0x4822E0`
and `0x4823CA`. Their exception-list, callback, register and indirect-target
arguments are explicit platform inputs; all branch and call ordering remains
in the native handlers.

All 168 Unwind continuations are complete. `data/native/seh-unwind-arguments.json`
is generated from every captured pseudocode body and records the cleanup
target plus its EBP-relative argument descriptors. The handler resolves
captured frame addresses and dwords before dispatching the native cleanup
target, removing the previous missing-argument host boundary.

The level-growth target `0x414B62` is complete. Sentinel handling, dynamic
actor replacement and byte-truncated level input are native; the application
state adapter applies `0x4073B8`, persists the grown character fields and
performs the conditional actor HP/MP refresh.

The CRT locale wrappers `0x484690`, `0x4848F0` and `0x484990` are complete.
Their wide/ANSI capability caching, two-pass conversion, allocation/free order,
default locale/code-page substitution and character-type masking are covered
by the native locale tests. Windows locale and code-page operations remain
host sinks.

## This batch

The `0x0042xxxx` tail is registered in:

- `effectSelection.ts`
- `effectSelectionLoop.ts`
- `effectObjectMap.ts`
- `cursorTracking.ts`

The `0x0040/0041` tail is registered in:

- `startupLeaves.ts`
- `sceneSelectionCommands.ts`
- `sceneCompletion.ts`
- `applicationWrappers.ts`
- `tabWindowProcedures.ts`
- `unitTabSelection.ts`
- `eexDispatch.ts`

The support layer added:

- `sehContinuations.ts`: 168 explicit `Unwind@...` continuations;
- `crtSupportLeaves.ts`: CRT string, memory, SEH, runtime-environment,
  callback, exception and process-exit leaves.
- `crtUnsupported.ts`: an empty compatibility ledger documenting that no
  executable CRT entry remains behind an unsupported boundary.

## Disassembly corrections

The original executable was disassembled with Capstone for cases where the
Ghidra pseudocode omitted an implicit ABI effect:

- `0x429AF7` is declared `void`, but both paths return a direction in `EAX`.
  The same-cell path returns `word +0x2E`; the different-cell path returns the
  low word from `0x42855F`. `0x4299BD` stores this `AX` at record `+0x2E` before
  rebuilding the map.
- `0x429B81` masks the selected index with `0x7FFF` and returns one immediately
  when that result is one. That early return is absent from the decompiled
  switch structure.
- `0x429733` accepts a second argument. The selector-one path forwards it to
  `0x4181DD`; it is not a one-argument function.
- `0x42A054` computes its serialized-effect-table offset from configuration
  byte `+7`: `0x2DC + trunc(byte/20)*10 + trunc((byte%20)/2)`.
- `0x42739B` recognizes a `0xF9xx` map cell and deliberately does not create
  one of the four small object records.
- `0x41E6F9` reads an uninitialized cursor local when the counter reaches
  `0xE4`. The port requires `capturedCursor` and throws when it is absent.
- `0x402016` and `0x40310A` consume EH-generated stack captures rather than
  normal function arguments; their targets are explicit inputs.

## Support layer completion

The final process-entry and C++ exception functions are now registered with
native control flow and explicit platform-memory/callback inputs:

- `0x4817E0` sequences heap, handle, environment, command-line, application and
  process-exit initialization;
- `0x481DF0` performs rethrow substitution, catch matching and unwind selection;
- `0x4820A0` performs catch-region search and transfer;
- `0x482460` copies stable/volatile exception objects and transfers to cleanup
  targets.

All 2749 ledger entries are now `ported`; there are no `partial` or
`unsupported` entries. The integration and dynamic-evidence items formerly
tracked in `open-work-items.md` now have corresponding unit or browser
coverage; see that report for their closing evidence and the remaining allowed
platform sinks.

## Current verification

- 249 unit files and 1729 tests pass.
- All 78 Playwright scenarios pass, including campaign openings, battle actions,
  strategies, AI turns, victory/defeat, modal UI and the native save round-trip.
- TypeScript and the production build pass.
- Port coverage is 2749/2749, with 2749 `ported`, 0 `partial` and 0
  `unsupported` entries.
