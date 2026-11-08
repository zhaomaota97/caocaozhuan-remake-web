# Native call-sequence candidate triage (2026-11-07)

## Purpose

`tools/audit-native-call-sequence.mjs` compares direct targets from
`docs/native-main/calls.tsv` with calls reached by a registered TypeScript
function. Its output is a candidate list, not a parity verdict. Typed host
operations, registered getter factories, generated aliases and shared helpers
can intentionally remove a literal `host.call('address')` from a function.

The tool now expands same-file helpers, generator helpers, direct registered
function calls and address-bearing aliases. It excludes ordinal imports below
`0x10000`, which are not functions in the game image.

## Confirmed defects found through this audit

| Function | Defect | Closure |
| --- | --- | --- |
| `0x42B6B2` | The browser registration omitted `0x4032B0(local_114)` after `0x42C600`. | Call restored before `0x41E050`; focused unit test pins the complete order. |
| `0x45576D` | Four status icons were remapped in place instead of being copied through `0x47FCFD` first. | Four local-copy transactions now precede `0x43087A`; units assert four copies. |
| `0x41D080` | The initial `0x41DD70` growth read used item ID `action[0]` instead of the item-record pointer at `action+0x14`. | Controller, production host and tests now use the pointer contract. |
| `0x42E4B9` | The menu selector skipped the leading `0x42C557` graphics-state reset before layout and drawing. | The reset is now the first side effect; the unit test pins `42c557` at index zero. |
| `0x44274C` / `0x4327A0` / `0x4327C0` | The `+0x27` and `+0x29` unit getters had swapped exported names and offsets, so opening/battle initialization could read the same byte twice. | `0x4327A0` now owns `nativeUnitByte27`/`+0x27`; `0x4327C0` owns `nativeUnitByte29`/`+0x29`; registration and distinct-field tests are pinned. |

## Verified non-defect candidates

These candidates were inspected and are covered by equivalent registered or
typed operations:

- `0x43E320`: `nativeBattleByte0f` getter used by battle presentation.
- `0x42A910`: common-record word-zero getter is represented by typed host
  configuration predicates and values.
- `0x45F670`: typed `host.unitId()` actor lookup.
- `0x47FB32`: typed `host.chance()` decision.
- `0x40E090`: explicit capture/buffer source supplied by the host.
- `0x4065A0`: explicit actor-slot operation in the host contract.
- `0x403360`: explicit native actor-position operation.
- `0x40EBD7`: represented by the symbolic `MoveToXY` host call.
- `0x40EC84`, `0x40ECBC`, `0x40ECF4`, `0x40ED0A` and `0x40ED36`: explicit
  `NativeTextState` setters/draw operations.
- `0x410950`: the queue-word test is inlined with the same `+0x28` field read.
- `0x425C48`: direct registered cursor-tracker reinitialization call.
- `0x449EF0`: display-index lookup goes through registered `0x44A1D4`
  (`nativeItemGridAttribute`).
- `0x42C0A2`: generator helper expansion recovers the complete native sequence.
- `0x47D239`: surface draw parameters use the registered
  `nativeSetSurfaceDrawParameters` state operation.
- `0x47FAD0`: byte-sized saturating subtraction has the same control flow as
  registered `0x47FA9E`; the candidate is a width/specialization alias.
- `0x4813C0`: C string length is represented by typed byte-string length
  operations in owner-draw and text presentation.
- `0x40B922`: runtime-mode-three query is represented by explicit host runtime
  predicates.
- `0x47EAC4`: message pumping is represented by awaited `host.pumpOne()` calls
  in phase and effect continuations.
- `0x45F710`: native identity pointer access is represented by typed record
  identity/name operations.
- `0x41C2B0`: configuration byte +4 uses the registered field accessor.
- `0x47FA9E`: unsigned saturating subtraction has a registered scalar port.
- `0x454003`: current hover-cell query is supplied through the resumable unit
  selector host.
- `0x463CFB`: toolbar/message synchronization is represented by the typed
  toolbar host.
- `0x480FE0`: CRT allocation is represented by typed owner-node allocation.
- `0x40E1D0`: currency/configuration read is represented by typed host values.
- `0x480B90`: CRT copy/zero behavior is represented by typed byte buffers.
- `0x451A93` and `0x451AA4`: view coordinates use explicit typed view record
  fields.
- `0x42C56B`: input/mouse action polling is represented by typed host input
  gates.
- Registered direct helpers such as `0x44C38B`, `0x426ABD`, `0x426BB6`,
  `0x4297A8`, `0x43B470`, `0x4729C0`, `0x47C883`, `0x47D308`, the CRT memory
  leaves and the roster/window helpers are classified separately from unknown
  omissions.
- `0x40B8B0`: current scene/runtime mode is supplied by typed host state.
- `0x475F45`: palette-fade owner resume is represented by the awaitable
  palette/presentation host.
- `0x42F7F0`: wait-expiry check is represented by typed clock and message-ready
  operations.
- `0x45AA5C` and its `0x45B850/870/890/8B0/8D0/8F0`, HP/MP clamp and roster
  refresh leaves: the registered browser port returns a typed `NativeEffectWrite`
  state delta which the caller applies, preserving the native side effects
  without emitting every low-level setter through `host.call`.
- `0x480FF0`: CRT allocation is represented by typed buffer/window allocation.
- `0x461C70` and `0x47CAE3`: minimap configuration pointers and selected draw
  surface are explicit typed host state.

## Latest medium-band closures

The 2026-11-07 `0x40EDC0` review found that `0x42C540` had been replaced by an
audio callback. It is now the registered pacing/pump call, and the former
`playControlSound(1)` path has been removed. The omitted `0x40ECF4` and
`0x40ED0A` setters now use their registered `recordFields.ts` implementations.

`0x44CC85` now exposes the unconditional `0x41B51E` DATA-source reload and the
`0x41B606` character-slot reload as named host edges. `0x45CE6D` now invokes
the exact `0x45D3A2/0x45D3CC` and `0x45D350/0x45D37A` coordinate helpers with
their shared `0x45D2BD` lookup.

The compiler stack probe `0x481160` used by `0x45137C` is classified as CRT
support rather than a gameplay omission.

Further review found a behavioral error at `0x47B4F7`: the source-size clamps
must be written to `+0x24/+0x28` through `0x455EF1/0x455F18`, not to
`+0x14/+0x18`. The updated battle-HUD test pins those fields and the resulting
outer window geometry. Its remaining host edges are explicitly labeled
`0x47EC82`, `0x47D281` and `0x455D93`.

The same pass connected `0x465A40` to `0x409580/0x4430E0/0x472840`,
`0x431504` to `0x40BF56`, `0x440252` to `0x442669`, `0x421F04` to `0x425AF0`,
and `0x4567C1` to `0x455DA8/0x455DCF`. Strategy target creation/polling and
attack recursion now expose their `0x436586/0x4541A9` and `0x4064F1` edges by
native address.

Small-map rendering, viewport update and window initialization now call the
registered view getters `0x455DA8/0x455DCF/0x455E44/0x455E6B/0x455F7C/0x455FA3`.
The action-menu owner draw now exposes its single `0x471981` frame edge, and
terrain overlay matching uses registered `0x43B420`.

Additional closures connect `0x465A40` to `0x4654E1`, `0x420CB2` to
`0x420BBD`, `0x4469EB/0x446DB6` to `0x43FC48`, `0x476987` to `0x480422`,
and `0x45B371` to its `0x435884` occupancy adapter.

`0x47BD26/0x47BD9D` now preserve the view `+0x14/+0x18` and `+0x1C/+0x20`
swap plus MCI, CD-audio and pending-sound ordering through typed host events.

## Current boundary

The generated report currently contains zero unclassified **high-coverage**
candidates after separating 1434 manually reviewed typed-equivalent edges.
This is not a claim that every native call is present: the complete JSON now
retains 871 functions with 3163 omitted edges, of which 581 functions and 1729
edges remain outside the known typed/registered-helper classifications. Those
remain an open scan boundary and are not waived.

The unclassified queue is further split into coverage bands: 0 high, 121
medium with 251 edges, and 460 low with 1478 edges.

Verification artifacts:

- `analysis/native-call-sequence-audit.json`
- `docs/reverse-engineering/native-call-arity-audit.md`
- `tests/unit/effect-presentation.test.ts`
- `tests/unit/items.test.ts`
- `tests/e2e/s00-load.spec.ts`
