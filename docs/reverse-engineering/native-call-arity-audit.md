# Native call arity audit

`tools/audit-native-call-arguments.mjs` compares every string-dispatched
`host.call('address', ...)` site in `src/native` with the parameter list in the
matching Ghidra pseudocode file. It writes
`data/native/native-call-arity-audit.json`.

Run it with:

```powershell
npm run audit:call-arity
```

Current output is 2996 call sites, 1855 recovered signatures, 21 contracted
format-tail calls and zero unclassified mismatches. The three former receiver/register
contracts remain registered in `data/native/native-call-arity-adapters.json`
as historical evidence, but no call site depends on them. The audit still
fails on any new unclassified or incorrectly shaped call.

The final closure removed the former 4 fastcall-ECX, 16 ignored-EDX and 12
thiscall-this rows rather than extending their allowances. Dynamic native
receivers are now explicit typed operations, while static receivers such as
`&DAT_004B4250`, `&DAT_00497750` and `&DAT_004B6A98` are passed directly.

The EDX contract is grounded in the callee bodies rather than naming alone.
`0x407C0E` replaces the low byte of its second formal before every lookup and
only propagates callee-return carry values; `0x407A09` likewise replaces the
carry before use. `0x407126/407157/407188/4071B9/4071EA/40721B/40724A` and
`0x43F8BE` forward that register into those bodies.

## Confirmed corrections

- `0x45965D` passes its unit id to `0x42D5F1` as the original second argument.
- `0x407A09` callers in `0x43DADA` and `0x43DDE3` pass param 2 as zero and the
  equipment category as param 3. Previously the category occupied param 2 and
  the native category was undefined, which rejected the equipment gate.
- `0x482900` now checks `DAT_0049158C` before attempting the `0x484200` small
  heap and falls back to the rounded large allocation when the threshold is
  exceeded.
- `0x459E79/0x45ADE5` now call the registered `0x435884` occupancy function
  directly with its map-state arguments instead of dispatching an adapter
  overload through `host.call`.
- `0x42A054` calls the one-argument `0x42F699` reset without the previous
  extra `objectB` argument.
- `0x41D4DB` now requires the native battle-view record and calls the
  registered `0x44FA7E/0x44FA1F` converters directly for promotion
  presentation coordinates instead of silently defaulting to the origin.
- `0x448FF5` now supplies the indexed source surface and blit state directly to
  the registered `0x47E09B` implementation instead of dispatching a four-argument
  adapter form.
- `0x445C81` supplies the indexed source/frame buffers and terrain blending
  tables directly to the registered `0x41EE53/0x430A76` implementations.
  This closes the static `__cdecl` arity queue.
- Battle unit detail and duel-text panels now expose typed
  `resourcePointer(offset)` adapters instead of dispatching one-argument
  `0x47FA40` forms. This removes 12 truncated thiscall candidates.
- `0x429733` now calls `0x4182A4` with its one declared parameter. The
  `0x4181DD` two-argument call is recorded in
  `data/native/native-call-arity-overrides.json` because its pseudocode reads
  an unlisted `stack0x00000004` argument.
- `0x40E030` no longer uses an implicit output-pointer adapter. The
  character-state controller supplies its character record and a concrete
  three-byte output buffer to the registered `nativeReadTriplet`, then packs
  those bytes into the preserved equipment value. This removed all three
  `captured-thiscall-output-pointer` rows and reduced the audit from 171 to
  168.
- The battle-unit detail panel now owns a concrete `NativeTextState` and calls
  registered `0x40EC84/40ECBC/40ECF4/40ED0A/40ED36/40EBD7` implementations
  directly instead of dispatching implicit-`this` calls. The focused panel test
  observes the state coordinates and final draw parameters, reducing the audit
  from 168 to 158 with no output change.
- The equipment-growth notification and opening presentation now do the same:
  their hosts own explicit text states and invoke the registered color,
  position and render-mode setters directly. Their existing drawing/call-order
  tests still pass, reducing the audit from 158 to 141.
- Duel presentation and victory-marker presentation now also carry explicit
  text states and invoke registered setters directly. Their portrait, layout,
  marker and call-order tests remain green, reducing the audit from 141 to 131.
- `0x43F8BE` is now an explicit typed `attackRange` host operation in action
  preview, manual action-state and attack-tail paths instead of seven string
  dispatches that depended on the documented ignored EDX carry. The action,
  attack-stage and combat tests still pass, reducing the audit from 131 to 124.
- Unit-information character gauges now request typed `maximumHp` and
  `maximumMp` values from their host instead of dispatching four implicit-EDX
  `0x40721B/0x40724A` rows. The gauge test remains green, reducing the audit
  from 124 to 120.
- The battle-unit detail panel now receives an explicit `waitUntil(ticks)`
  host operation instead of dispatching four `0x403340` timer writes. Its
  focused animation test verifies all five value waits, four item waits and the
  final 4/8-tick close, reducing the audit from 120 to 116.
- Duel frame animation now receives explicit `beginResource()` and
  `endResource()` lifecycle operations. All seven SPC/class frame families
  retain their resource-scope ordering and existing event assertions, reducing
  the audit from 116 to 102.
- Duel action and background presentation now expose typed resource
  begin/end/open/read/close operations. Duel frame animation additionally
  exposes the same typed E5 container operations for both UNIT_SPC and
  UNIT_ATK atlases. The duel action, frame and presentation suites retain all
  branch/frame assertions, reducing the audit from 102 to 69 after the final
  implicit text-state removal.
- Duel frame animation now also exposes explicit E5 `openResource`,
  `readResource` and `closeResource` operations. Duel presentation uses typed
  layer composition for `0x443AED`, and the PMAP/HEXZMAP loaders expose typed
  resource transaction operations. Existing timing, branch and map-order tests
  remain green, reducing the audit from 69 to 50.
- Typed resource transactions now also cover special-unit animation,
  HEXZMAP and PMAP loading, duel frame atlases, and duel LOGO/background
  loading. Unit-information maxima, the battle-detail wait clock and duel layer
  composition are likewise explicit host operations. Their focused tests pass,
  so the audit reached 32 rows with 4 fastcall receiver, 16 ignored-EDX and 12
  thiscall receiver contracts.
- The remaining receiver and register rows are now closed. Character maxima and
  equipment attributes use typed host operations; attack awards use typed
  `0x40379B/0x40397D/0x403A85` operations; the dynamic `0x4065A0`, `0x4539DC`
  and `0x45533D` receivers are explicit; and `0x4539DC` now carries its native
  `0xFFFF` origin before mode `0xFF`. The audit is 2996 call sites, 1855
  signatures and zero unclassified mismatches.

The 2026-11-07 audit corrected the semantic description of the extra stack
words at `0x42F699`. The declared cdecl argument is the display mode, while
`0x42F190` reads the following stack word as a format pointer and consumes any
remaining words as that format's varargs. This is not an ignored argument.
The terminal path at `0x44E1D3/0x44E6EE` proves the raw `0x48E120 + 1` pair,
and the other call-site disassembly proves the same contract for file errors,
attack/item messages, turn notifications, story text, victory rewards and the
retry prompt. The `cdecl-format-tail-argument` adapter classifies all 21
`0x42F699` calls while the browser preserves the format and arguments in a
typed tail. The audit reports `2996` call sites, `1855` signatures,
`21` contracted format-tail calls and `0` unclassified mismatches. The contract
is stored in `data/native/native-call-arity-extra-arguments.mjs`.

## Failure policy

## Call-sequence candidate audit

`tools/audit-native-call-sequence.mjs` is a discovery aid for the blind spot
where a registered function reaches every called address with valid arguments
but omits a native call entirely. It compares `docs/native-main/calls.tsv`
against string-dispatched calls inside `defineNativeFunction` bodies, then
reports high-coverage functions whose remaining differences are small.

Run it directly:

```powershell
node tools/audit-native-call-sequence.mjs
```

The output is intentionally not a parity pass/fail gate. Typed host methods,
shared continuation helpers and imported native leaves can legitimately hide a
direct address from the string call scan. The current JSON therefore records
candidates for manual evidence review, not omitted-call assertions.

The first pass identified the concrete `0x42B6B2 -> 0x4032B0` omission fixed by
the GAME OVER/exit closure. A second review of the high-coverage candidates
found `0x45576D`: native copies each 0x100-byte status icon through
`0x47FCFD` and remaps the local copy, while the port mutated the resource
object in place. The registered function now performs four explicit copy then
remap transactions. The remaining candidate list is retained as open audit
work rather than waived globally.

Confirmed defects, verified typed-host equivalences and the remaining manual
review queue are recorded in
`native-call-sequence-candidate-triage-20261107.md`.

The same review found a parameter-source defect at `0x41D080`: the initial
`0x41DD70` call must receive the item-record pointer from action `+0x14`, not
the item ID from action byte zero. The Web host had been adapted to the wrong
ID contract, so this was not visible to arity checks. Source, production host
and unit fixtures now carry the pointer semantics.

`npm run audit:call-arity` now exits unsuccessfully when a string-dispatched
call is missing an argument not covered by a registered adapter contract, or
when a contract has the wrong argument count, convention or duplicate address.
This prevents new implicit-register assumptions from being silently accepted.

This audit does not replace dynamic probes. It specifically closes the static
blind spot where a call reaches the correct address with the wrong parameter
positions.
