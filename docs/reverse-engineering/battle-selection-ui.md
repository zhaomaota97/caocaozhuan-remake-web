# Native Battle Selection UI

The Web battle surface uses the original `Mark.e5` 48x48 overlays instead of
HTML-style rectangles.

| Resource offset | Role |
| --- | --- |
| `0x0CC0` | Red checker overlay |
| `0x15C0` | Green checker range-grid overlay |
| `0x1EC0` | White selected-cell cursor |
| `0x8BC0 + frame*0x900` | Four marker kind-0 frames, selected by `phase & 3` |
| `0xAFC0 + frame*0x900` | Two marker kind-1 frames, selected by `phase & 1` |
| `0x1B5E0 + frame*0x900` | Two marker kind-2 frames, selected by `phase & 1` |

The draw branches follow `0x452744`; grid-cell selection follows `0x451ECD`.
`public/assets/markers/native-markers.png` is a lossless indexed export using
the native map-31 palette with palette index zero converted to transparency.
The Web renderer now calls the registered `0x452744` selector for all state
markers, the selected/hovered-unit cursor, and the `0x45218F` attack overlay.
The phase masks and all four resource-base branches are covered by unit tests;
unknown marker kinds remain a no-draw branch, matching the original switch.

The movement/attack range renderer now also consumes the native battlefield
view state. `0x451AB5` initializes the same dimensions, camera origin, pending
flags and sentinel fields as the original; the existing `0x451A4F/0x451A60`
getters expose its client origin; `0x451CEA` builds the alternating 48x48
overlay mask; `0x453B6D` gates each range cell using the native `+0x50` enable
flag and unsigned `+0x44..+0x47` viewport rectangle. `0x453A40` clears the
`0x640` cursor layer and marks the selected actor's native cell when the slot
is not `0xFF`. Boundary tests cover all four new functions.

The 2026-11-07 live S_01 pointer differential corrected the host's use of
`0x453B6D`. The native caller is:

```text
iVar4 = FUN_00453B6D(view, cellX, cellY);
if (iVar4 == 0) {
    draw movement/attack/cursor layers for this cell
}
```

The predicate therefore identifies the current 4x3 unit-information
exclusion rectangle; it is not an allow-list for range cells. When `+0x50`
is zero the predicate returns zero for every cell and the complete range is
drawn. The Web full-field and partial battlefield refresh paths previously
continued on zero, which hid the real movement range after a unit click and
kept only the excluded rectangle. Both paths now draw on zero, skip on one,
and leave `+0x50`/`+0x44..+0x47` untouched. The S_01 real-pointer capture now
shows the same 48-cell blue movement field and three-cell red attack cursor as
the native `native-player-selected.png` transaction. The focused range E2E
also verifies that enabling a 4x3 exclusion removes movement pixels only
inside that rectangle and leaves every outside pixel unchanged.

The real-pointer Web trace is reproducible without the debug selector:

```text
node tools/capture-r01-s01-web-state.mjs --viewport 974x881 \
  --select-slot 0 --native-select-click --clear-selected-hover \
  --camera 0,48 --animation-phase 5 --weather-frame 1 \
  --canvas-out analysis/r01-s01-web-native-click-clear-canvas.png \
  --selected-out analysis/r01-s01-web-native-click-clear.png \
  --out analysis/r01-s01-web-native-click-clear.json
```

The resulting state reports `actionMenuReady=false`, 48 movement cells and
three attack cells. This avoids the former debug-only post-movement selection
state, which could conceal an input/render regression.

The ordinary S_00 selection path exposed a separate initialization error.
`0x451AB5` intentionally leaves the `0x453C17` exclusion rectangle bytes
`+0x44..+0x47` untouched. The Web host had synthesized those bytes from the
viewport dimensions during range-view initialization and window finalization.
When unit-information painting set the pending flag `+0x50` to one, predicate
`0x453B6D` then treated the full viewport as an exclusion rectangle and the
range pass drew nothing. The live field report was the contradictory
`+0x50=1`, `+0x44..+0x47=[0,0,20,16]` while movement and attack arrays were
populated.

The synthetic writes were removed. Only the registered `0x453C17` projection
path may write the exclusion rectangle, and `0x451AB5` retains its native
leave-untouched behavior. The focused `real S00 selection paints ranges when
the unit row is pending` E2E selects slot 15 through a real pointer, requires
the unit-information pending flag, and counts native palette-`0x5A` movement
pixels in the rendered Canvas. It also rejects the former viewport-sized
rectangle and keeps the action menu closed before movement.

Native `0x43D538` clears the selection surfaces before its state-4 movement
branch animates: `0x451C03(...,0)`, `0x4350F0(...,0)`,
`0x4539DC(...,0xFF)` and `0x453B13` run before `0x437E2E`/`0x442AE4` walk the
path. The movement/attack ranges therefore belong only to the pre-movement
target-selection state and are absent throughout the walk. Web now clears
`reach` and repaints the selected unit before both manual and AI path
presentation. An aborted manual path restores the range through
`showUnitSelection`. The state-only E2E
`movement clears native range overlays before path presentation` holds a
manual and an AI walk at the path boundary and verifies `rangeVisible=false`,
`reach=undefined`, no action menu during movement, and menu readiness only
after movement commits. It also verifies the native `0x442ABB` completion
order: destination occupancy is restored, `0x43FCC9` refreshes the actor's
destination cell while movement bit `0x04` is still clear, and only then
`0x442718(actor,4)` writes the completion bit. The same real-pointer path then requires the 89x122
resource-279 menu only after the final actor position commits and clicks the
native Cancel row to verify that both the origin cell and occupancy are
restored.

AI movement does not share that manual completion tail. `0x43A956` first
checks actor flag `0x80`; when it is clear it calls `0x442718(actor,4)` before
`0x442ABB`, whose occupancy restore and `0x43FCC9` refresh precede the final
`0x44A88A` surface update. A hidden actor with `0x80` set preserves that bit
and does not receive movement bit `0x04`. Web now uses a separate
`finishNativeAiMovement` path for both `0x43AD1C` and inline `0x43A956`
movement. The same state-only E2E records destination refresh flags
`[0x00,0x04,0x80]` for manual movement, ordinary AI movement and hidden AI
movement respectively, and the existing AI cell/no-overlap and live-origin
regressions still pass.

The inline `0x43A956` planner operates on a copied `workActor` before the
browser presents the path. Previously its `0x442AE4`, `0x442ABB` and
`0x44A88A` host sinks mutated the live occupancy table and repainted the
surface during planning, so the destination could appear occupied before the
visible actor moved. Those three presentation sinks are now deferred, while
`0x44201B` records the direction sequence. The live animation performs the
clear, step walk, completion refresh and final surface update after planning.
The focused enemy-search E2E snapshots occupancy exactly when
`animateNativeMove` begins and requires the origin still owned and the planned
destination still empty.

Strategy selection uses the separate native range state from `0x4539DC` and
`0x452898`. `0x45533D` clears the `0x12C0` influence layer, fills it through
`0x436586`, then builds the `0x4AF4A8` cursor mask from the effect shape.
Opposing-target modes do not include the caster cell; same-side modes do.
The browser now feeds this native cursor mask directly to the selection
overlay instead of deriving a red/green colour from faction relation.

Strategy and post-menu attack-target cells are rendered with the `0x451DBD`
alternating-pixel hatch using palette index `0x28`. They are not Mark resource
frames selected by relation. The `0x0CC0` overlay belongs to the
`0x45218F` movement-enabled influence/cursor branch and must not be used as a
generic strategy or attack-target colour.

Unit selection keeps the native movement and attack layers separate. `0x438308`
writes per-cell movement costs into `0x12C0`; `0x43F8BE` supplies the actor's
equipment-adjusted attack shape to `0x4539DC`, which writes the `0x4AF4A8`
cursor mask. The browser renders the movement layer with the `0x3C/0x5A`
hatches and draws the attack cursor with Mark `0x0CC0`.

Range layer selection is now driven directly by the `0x45218F` port. In the
movement-enabled branch the native order is movement hatch followed by attack
Mark, while the no-movement/strategy branch uses the `0x28` alternating hatch.
The renderer no longer decides layer presence or ordering independently.
The `0x0CC0` Mark is gated only by a nonzero `0x4AF4A8` cursor cell in that
branch; it is not limited to the attack command and also appears in the native
move-selection branch.

The complete slot-0 selection field is now pinned against the target-process
indexed surface rather than a DWM-scaled window image. The native and Web
`960x752` battlefield regions are byte-identical (`0/721,920` differing RGB
pixels) with `19,623` movement-blue, `4,259` attack-red and `283` cursor-white
pixels. This comparison caught a second post-actor `0x1EC0` draw in the Web
renderer. `0x45218F` draws the selected-cell cursor before `0x43EB1F` draws
the actor, so the later Web marker covered 138 native actor pixels and has
been removed. Reproduce with `native-slot0-range-surface.spec.ts` and
`npm run verify:range-surface`; the fixture metadata also pins native config
byte `0x4B3D0D = 5`. The source trace is
`analysis/live-startup-20261030-105846`. The same capture pipeline run
`analysis/live-startup-20261030-111339` pins the post-command Attack surface:
control `+0x64/+0x68` are both zero, config byte `0x4B3D0D` is `4`, there are
no movement-blue pixels, and both native/Web `960x752` fields are exactly
`0/721,920` pixels with `7,671` attack-red and `283` cursor-white pixels.

Choosing the action-menu attack command enters `0x43DADA -> 0x45533D(mode 1)`.
That target-selector transaction clears and rebuilds the `0x12C0` influence
buffer, then builds the `0x4AF4A8` cursor from the attack shape. In the target
loop those selectable cells are consumed by `0x45218F`. Unlike the initial
unit-selection and AI branches, mode 1 leaves both control dwords zero. The
native surface therefore uses the `0x28` hatch, whose map-0 palette decodes to
RGB `240,0,0`; it does not draw the `0x3C` movement hatch. Web previously
forced `+0x64 = 1`, suppressed the zero-context cursor layer and rendered the
wrong blue movement shape. `beginAttackSelection` now preserves `(0,0)`, and
the indexed-surface verifier requires exact equality for the complete target
frame.

Run `analysis/live-startup-20261030-112659` selects saved slot 15 as a second
actor/range state. The native surface pins control `+0x64/+0x68 = 0/1` and
config byte `0x4B3D0D = 4`; its complete `960x752` field matches Web at
`0/721,920` RGB pixels with `4,722` attack-red and `315` cursor-white pixels.
This proves the manual allied branch uses the same actor-specific movement
geometry and cursor ordering as slot 0 rather than a faction-derived host
rule.

The geometry is actor-specific rather than faction-specific: movement budget,
movement type, terrain cost, class range and equipped items all come from that
actor. Normal manual selection uses the `0x5A` movement hatch when `+0x68` is
set; actor byte `+0x0E == 7` and the AI turn controller use `0x3C`.
Post-menu attack targeting sets neither field and uses `0x28`. In the current scene
palette those indices decode to dark blue and dark red respectively, so the
manual movement range must not use the red hatch. The palette decision is
derived from the movement-controller state consumed by `0x45218F`, not from
the character record's class byte. Allied and enemy AI turns still show each
acting unit's own movement and attack ranges before the action runs.

Scene palette channels are four-bit values. The native palette upload at
`0x47E867` applies the surface shift of four, so browser RGBA expansion uses
`value * 16`, not a full-range `value * 17` rescale. Canvas range-hatch pixels
and the browser pixel assertion consume the same native expansion.

`0x43D538` writes control-object `+0x68 = 1` for the normal manual branch when
battle actor `+0x05 == 0` and `+0x0E != 7`. It writes `+0x64 = 1` for the
class-7/status branch; `0x433BC8` uses the same `+0x64` AI branch. `0x45218F`
then uses `0x5A` when `+0x68` is set, `0x3C` when `+0x64` is set, and `0x28`
only when both fields are zero. These fields and their precedence are now
preserved directly rather than reconstructed from a red/blue faction rule.

The 27 S00 marker coordinates belong to the `Sv00s.e5s` saved scenario, not to
the fresh `S00` scenario. `0x44C188` clears the marker layer and `0x456DE6`
rebuilds it from active object records; a fresh S00 page has 250 `0xFF`
records and therefore no markers. Saved type-zero cells are rendered above the
map/range layer and below actors, matching `0x45218F`'s draw order.

`0x4544D3` is now used for battlefield hover updates. Camera fields are
converted to viewport-local cells, the result is written to `+0x54/+0x55`,
and zoom modes select the original 1x1, 3x3 or 5x5 refresh region. The
renderer consumes the native cursor cell and draws Mark `0x1EC0` on every
valid battlefield cell, including empty terrain. Clearing the hover sends the
cursor outside the view and erases the previous white cell.

A full-grid browser regression now dispatches real Canvas pointer events for
all `18x11 = 198` visible battlefield cells under a `900x650` CSS scale and a
nonzero camera offset. Edge-band cells may commit one native camera step during
the same pointer frame; after that commit the test requires the exact invariant
`view = global - cameraCell` and `global == cache` for every cell. This covers
coordinate mapping across the complete viewport rather than only one sample.

The full-screen `0x44AC28` phase transition now has an explicit wheel-ownership
regression. With all map columns revealed and a native 48-pixel `我方回合` text
layer active, a real Canvas `WheelEvent` must be consumed by the transition and
leave both camera dwords and the complete Canvas image unchanged. This protects
the centered phase label from Web-only scrolling during the overlay.

The same ownership rule is now pinned as a 15-state matrix covering strategy,
item, dialogue, main menu, startup still, startup presentation, game over,
exit, party setup, confirmation, toolbar dialog, unit information, settings,
phase transition and action-menu placement. Every state must consume the wheel
and leave `cameraX/cameraY` unchanged; only the ordinary battlefield owns wheel
camera scrolling.

All camera producers now share the same viewport-camera synchronization and
pointer re-query transaction. The wheel host advances one native 48-pixel
camera cell, while `0x454709` owns edge cursor modes and repeated edge scroll.
After `0x43D538` completes movement, the movement/attack layers are cleared
before `0x43DDE3` presents the action menu. See
`native-battle-pointer-action-parity.md`.

## Full-field status-icon closure (2026-11-03)

The initial close attempt exposed a real `8,971`-pixel residual across the
three captured fields. All initial differences formed 28 isolated `11x16`
status-icon crops, while the range-owned color counts still matched exactly.
Reading the original indexed surface identified the exact mask-8 branch:

```text
phase even: resource 0x1A2C0 at actor-relative x=4
phase odd:  resource 0x1A2C0 at actor-relative x=28
```

The prior Web mapping used `0x1A3C0` for even phases and put the odd-phase icon
at x=4. Correcting the resource and x branch closes all three complete fields:

- initial slot-0 selection: `0/721,920`;
- Attack target selection: `0/721,920`;
- slot-15 allied selection: `0/721,920`.

The verified range-color counts remain `19,623` blue / `4,259` red / `283`
cursor for initial selection, `0` blue / `7,671` red / `283` cursor for
Attack, and `0` blue / `4,722` red / `315` cursor for slot 15.

The raw Mark-index resource and the 256-case call-level trace remain available
in `data/mappings/status-icon-art.json` and
`analysis/native-status-icon-render-20261103.json`.

## Slot-3/4 AI-style range closure (2026-11-03)

`analysis/live-startup-20261103-072221` captures slot `3`/unit `23` through the
real `0x43DDE3 -> 0x43D538 -> 0x45218F` click transaction. The actor has live
mode byte `+0x0E = 7`, so the native controller stores `+0x64 = 1` and
`+0x68 = 0`. This selects the `0x3C` movement hatch rather than the manual
slot-15 `0x5A` branch. The captured camera is `(0,0)`, config byte
`0x4B3D0D = 5`, and viewport cursor cell is `(8,4)`.

The resulting `960x752` battlefield field matches Web at `0/721,920` pixels.
Both sides contain `36,069` blue movement pixels, `1,267` red attack pixels,
and `346` white cursor pixels; the complete-field SHA-256 is
`784f40b9c34451709fa48d84e71382a078783cf8e858d761b9b7d5e667d39675`.
This extends actor-specific closure to a non-first allied actor and the
AI-style control branch rather than only the slot-0 manual branch.

`analysis/live-startup-20261103-073301` repeats the same native transaction for
slot `4`/unit `15` at `(8,5)`. Its actor-specific range differs materially at
`45,552` blue movement pixels / `3,818` red attack pixels / `350` cursor
pixels, and Web matches the complete field at `0/721,920` with SHA-256
`c078473328dc4735c6c017e829e8518e91371f4bcd26b4fa94610a180ec1cf18`.
