# Battle turn and action controller lifecycle

The battle-turn controller now has function-level ports for:

| Address | Port | Behavior |
| --- | --- | --- |
| `0x43DC21` | `nativeDispatchActorMenu43dc21` | actor flag/menu dispatch |
| `0x43DCDC` | `nativeDispatchShopDialog43dcdc` | repeated modal selection |
| `0x43DD2B` | `nativeRunShopDialog43dd2b` | dialog construction/run/teardown |
| `0x43DDA8` | `nativeCommitShopDialog43dda8` | selected item commit |
| `0x43E273` | `nativeDispatchTargetAction43e273` | target animation gate |
| `0x43F4D3` | `nativePlayTerrainSound43f4d3` | `0xFFFF` coordinate sound lookup |
| `0x44E706` | `nativeRotateAvailableUnit44e706` | actionable-unit rotation |
| `0x44EBFD` | `nativePrepareBattleTeardown44ebfd` | phase-two teardown prep |
| `0x44ED5B` | `nativeRefreshBattlePhaseScreen44ed5b` | phase screen refresh |
| `0x44ED93` | `nativeActivateBattleSide44ed93` | one battle-side activation |
| `0x44EEC5` | `nativeAdvanceBattleSide44eec5` | side loop/exhaustion transition |
| `0x44F053` | `nativeRunBattleSession44f053` | battle-session entry |

The ports preserve actor slot limits (`0x23`), action mode `7`, actor flags
`2/4/8/0x80`, side bytes `+0x01/+0x02/+0x03/+0x10`, field `+0x520`, selection
rotation, exhaustion calls and the battle-state `+0x51C..+0x51F` clear on
common-word bit `0x8000`.

`0x44D092`, `0x44D427` and `0x44E0D9` no longer rely on a host-supplied
camera-coordinate shortcut. They now call the registered `0x44C38B` actor scan
directly, deriving class-2 membership from actor `+0x0C` and packed coordinates
from actor `+0x06/+0x07`. This preserves the native early-slot, friendly, and
enemy fallback order for both camera modes.

Window operations, indexed map buffers, message pumping, selection panels and
character-table writes remain host adapters. The indirect AutoDLL `ASave`
continuation is no longer an opaque boundary: `0x44E1D3..0x44E706` is recovered
as one native-loop transaction in
`autodll-asave-state-machine.md`. It preserves hover, primary dispatch,
secondary info/cancel, command-state `5/6/7`, and the post-action player scan.
Fully replacing the application's custom player-click coordinator with that
transaction remains open.

Important integration boundary: these registered ports are currently exercised
by unit tests, while `S00Session.endTurn()` still drives its own Web-side turn
sequence. Function registration and unit parity therefore do not prove that
the native battle-session loop is wired into the application.

Partial integration is now closed for the toolbar form of
`0x449CD2 -> 0x44E1D3 -> 0x44E706`. Command `0x6E` writes state `7`; the next
production selection frame enters the recovered `0x44E1D3` controller, which
clears the state, runs `0x44E706`, writes live battle-state `+0x500 = 1` and
captures the selected slot through `0x455298`. The slot is selected directly
without a coordinate re-hit. A real toolbar-click E2E verifies command state
`0`, the `+0x500` flag and the selected slot; slot 1 E2E verifies the native
rotation `[3,5,6,7,8]` and final byte `5`. The asynchronous session/turn loop
`0x44F053/0x44EEC5/0x44ED93` remains unwired. The no-click hover frame of
`0x44E1D3` is now wired: `0x454003` materializes its cache into
`DAT_004B4248/+0x49`, a changed living-unit hover calls `0x44049E` and paints
the native 192x96 unit-information row, and empty-cell hover clears both the
controller slot and row. Secondary input also enters `0x44E1D3`: the controller
chooses the `0x435884` unit target or command state `6`, and the
`SetActiveWindow(0x4B7508)` sink presents unit information. Primary dispatch
still remains in the Web click coordinator.

The enemy half of `0x44E851` now calls the registered `0x44DF61` transaction
after the `0x43C7D6/0x43C975` status pass. The host supplies the live `0x73`
actor records, real character max-HP calculation and asynchronous
`0x450984`-style damage presentation; `0x479A01` is an explicit no-op boundary
when the roster window is hidden during the battle AI pass. A focused E2E sets
only one enemy's status bit `0x10` and verifies one-tenth max-HP damage in both
the view model and `0x4B2C50` memory while an unflagged enemy is unchanged.
The same capture exposed the compact `0x450984` tail timing: `0x405889`
forwards its final parameter into the native `4 + (flag != 0 ? 4 : 0)` wait,
and `0x44DF61` explicitly passes `1`, requiring the eight-tick branch. The
browser damage presenter previously hard-coded four ticks. It now takes the
hold count from the native call site; turn damage passes `8`, while ordinary
attack presentation derives `8/4` from `context+0x424`. The focused enemy-side
E2E records the presenter argument and requires `8`.
The ordinary-attack list path now also follows the full `0x405889` target
walk: the primary defender is followed by every damaged entry in target-list
order, each receiving its own `0x450984` rolling panel. A focused multi-target
E2E asserts the slot/damage order `primary -> additional` and the shared
eight-tick hold. The native seventh parameter is also preserved per target:
each panel receives `context+0x430+index*4` as `itemGrowth1`, so the captured
equipment-growth `+n` animation is not discarded. Ordinary attack and turn
damage now use the same
`showNativeTargetResource` implementation as the already-verified target
panels, selecting detail/compact through the live actor `+0x05` predicate.
Both branches finish with the `0x45461C -> 0x453E32` cleanup rather than
maintaining a separate generic battle-text path.
The compact and detail paths are now separate renderer modes. A nonzero actor
byte `+0x05` selects the inline `0x450984` path: a 4x2 frame, name/class/level,
two HP/MP gauges and five HP/MP value frames. It does not render a status
gauge, item icons or item-growth frames, and its post-value wait is only the
native `finalFlag != 0 ? 8 : 4` interval. Actor byte `+0x05 == 0` still selects
the `0x450036` 4x3/152x104 detail panel with status and both item rows. A
focused E2E sends nonzero status and item-growth arguments to a compact
request and requires a live 4x2 rectangle, `itemFrames=0`, branch-specific
overlay state and no item animation. The phase-0/1 pre-dark captures
temporarily write global byte `0x4B3D0D`, but neither path owns that global.
Web restores the caller phase before the explicit overlay phase override takes
over; the focused E2E requires the original phase after completion.
The same E2E now verifies the `0x453C17 -> 0x453E81` view lifecycle: the 4x3
rectangle is live and pending flag `+0x50` is `1` while the panel overlay is
drawn, then `0x453E32` consumes it back to `0` at completion. The updated
rectangle and pending bit are committed to live `0x4B4250` before the overlay
paint, so nested native callers do not observe a renderer-only mirror. The E2E
checks both the local view and live memory values during the panel.
`0x450984`'s second argument is also preserved as the `0x44FC4B` object
selector. Ordinary attacks pass `context+0`, the acting unit slot; turn damage
and `0x43CDDD` settlement pass `0xFF`. Strategy/result paths retain their
explicit object id. The damage-panel E2Es assert attack, settlement and
turn-damage selectors, preventing edge projection from using the target slot
by default.
After the hold, Web now executes the same `0x45461C -> 0x453E32` panel tail:
the live cursor pair `+0x54/+0x55` is cleared through the registered cursor
function, the `0x454003` cache pair is synchronized to `0xFF`, and the pending
4x3 unit-information row is consumed before the full surface redraw. The
state-only E2E starts with a visible hover cursor and painted unit row, then
requires both to be absent after `0x450984` completes.
The host also consumes the intermediate steps returned by `0x45503F`. Each
`0x454CEF/0x454B7E` camera commit moves the renderer and refreshes the view.
Those functions contain no timer wait or message-pump call, so the host must
not manufacture one; the browser draw is a sink for the native render side
effect and does not become a gameplay delay. The final view is copied back
from `+0x04/+0x08` after the scan, so the text is drawn on the native centred
camera rather than the preceding player camera.
The fixed-seed slot-1 native post-turn actor E2E still passes.

The friendly half of `0x44ED93` is now represented by the same complete order:
status messages, `0x44DF61(0)` and then `0x43CDDD` over slots `0..0x22`.
The live eight-follow-up S45 capture `analysis/live-startup-20261106-224832`
shows the settlement recovery at the player boundary; deferring it to the next
ally pass left slot 14 at HP `139` instead of native `181`. The subsequent
`0x44E851` ally pass therefore no longer repeats friend settlement, while the
enemy pass retains its independent damage-then-settlement transaction.

The shared native-selection cleanup and end-turn entry now clear the transient
`0x453E32` unit-information row. The previous Web path cleared `selected` and the range
but left either the hovered player's row over the incoming phase banner or the
last AI actor's 192x96 panel painted until another pointer event. The arena
end-turn E2E now paints a live row, executes the complete turn transition and
requires the overlay to be absent immediately afterward.

The HUD turn counter is no longer derived directly from the internal session
turn byte. `0x44D427` legitimately resets state `+0x02` to zero while the
campaign-facing label continues at turn two. The Web session now tracks a
monotonic display turn separately; a real S00 end-turn E2E pins HUD `2/20`,
internal turn `0` and state byte `0` together.

The fixed-seed AI boundary now distinguishes movement completion from movement
selection: every selected AI move executes the `0x43AAFB` target-action commit
so actor bit 2 is set alongside bit 4. Defender and additional-target facing
are deferred until the asynchronous battle text is acknowledged, preventing a
temporary direction from appearing in the live actor table while text is open.
Both complete table comparisons pass again.

The per-actor AI input sequence now follows `0x44E851` instead of treating
selection as an autonomous Web loop. Each selected actor executes
`0x42B81B(0)`, the registered `0x43AD1C` planner, the explicit
`SendMessageA(mainWindow, WM_LBUTTONUP, 0, 0)` gate, `0x45B5FE` when actor flag
bit 2 is set, `0x44CC03` cleanup and the conditional `0x43FCC9` cell refresh.
The synthetic mouse release is recorded through the registered `0x4260B2`
pointer-state update. The previous four-tick pre-plan and two-tick post-move
host delays had no native timer or message-pump evidence and were removed.
The fixed-seed slot-1 E2E observes the cursor, mouse-release, 12-byte selected
actor triplet and unit-cell refresh while preserving every native post-turn
actor field and RNG boundary. It also samples every movement callback, not just
the final table, and finds no two live actors sharing a cell at any intermediate
step.

The AI leaf dispatcher now records unknown addresses instead of silently
returning success. `0x45F650`, `0x442AE4`, `0x442ABB` and `0x44A88A` are wired
to their registered implementations. `0x441488` now executes the registered
`nativePreviewActionTargets` controller in the session AI host. Its
`0x45503F` camera centering, `0x4544D3` hover cell, `0x43F8BE` attack range,
`0x4539DC` cursor range, `0x454F10` target focus, `0x453A40` range reset,
`0x406730` global animation byte, `0x453B13` viewport draw and `0x45461C`
cursor clear calls are wired to the same renderer/view buffers used by the
interactive path. Slot-0 and slot-1 fixed-seed full AI turns now report no
unsupported AI leaf. The registered `0x42C56B` gate reads the same Canvas button
state through `0x425C0D`, and `0x42C646` now has an asynchronous browser pump
that preserves the native two-tick timer and click-interrupt gate inside the
awaited preview transaction. Automation fixtures disable only the wall-clock
delay; a dedicated E2E measures the real four-frame duration. `0x44049E` now
invokes the registered `nativePaintDefaultBattleUnitInformation` path instead
of registering a presentation boundary. The renderer builds the 4x2 frame from
the live native map indices, runs the native darkening/border/text/gauge/icon
call order, and caches the resulting frame so redraws cannot repeat native RNG
or state changes. A focused E2E requires the complete 192x96 overlay at the
native origins `(432,392)` for mode 0 and `(384,728)` for mode 1, with more
than 17,000 painted pixels;
the slot-0/slot-1 fixed-seed turns retain their actor, occupancy, RNG and phase
oracles. Operation mode 1 now also runs through the same controller. The native
pseudocode passes `param_2 = 0` to `0x43BC4B`, so this preview computes its
display amount without either the hit roll or seven-value damage roll; the
earlier mode-zero branch of `nativeOrdinaryStrike` incorrectly still consumed
the damage draw. A focused unit test locks the zero-RNG rule, and both fixed
seed turns remain unchanged. Native probing also isolates the complete
`0x4404BD` frames using the in-function `0x47E251(...,0xC0,0x60)` geometry.
The latest frame captures include text and gauges; the earlier pre-return
capture did not. Web therefore routes modes 0-4 through the registered
controller with live unit, effect, weather, item and terrain records; the
effect-type names now come byte-for-byte from the `0x48BD40` pointer table and
weather/status names from `0x48BC00`. The complete frame path is now rendered,
including the previously missing `0x38` view origin, raw surface mode and 4-bit
palette scaling. The remaining boundary is exact same-state RGB closure for all
dynamic modes, not missing panel dispatch, text/gauge capture or type-name data.
`0x4064F1` now executes inline:
`0x43A956` first presents the planned move on the real actor, then
`0x43AAFB` awaits the registered `nativeOrdinaryAttackController`, so the
target-death retry is decided after native writeback. The fixed-seed E2Es now
assert an empty deferred set and a nonempty inline attack trace. These sets are
explicitly asserted and are not claimed as complete presentation parity.
The effect-target tail `0x43DC99` now executes inline after `0x441488`. It
dispatches the selected effect through the registered strategy controller,
then applies the native `0x425627` result to actor `+0x0D` and battlefield-view
`+0x61` through `nativeApplyPostActionEffect`. The test-arena turn observes
effect 33 entering this path. Its result is state-dependent, not
unconditionally rejected: `0x420422` rejects effect 33 only when the actor is
active (`+0x0E != 7`) and target `+0x1E` bit `0x10` is set. With the arena target
flag clear, `0x423549` commits successfully and `0x43DC99` applies the nonzero
result. The rejection branch is pinned by the target-eligibility unit matrix
with target flag `0x10`. Slot-0 and slot-1 fixed-seed turns still match their
native actor, occupancy, RNG and phase snapshots.

Turn-damage, settlement, actor-placement and scripted-placement hosts now build
their `NativeBattleViewState` viewport fields from the live view record at
`0x4B4250 + 0x14/+0x18`. Earlier adapters supplied the full map pixel size or a
single `0x30` cell, which produced invalid draw/refresh extents even when the
camera dwords themselves were correct.

The side prelude now also preserves the two distinct `0x44AC28` calls. Every
side receives the outer `0x44ED93` mode-zero transition; the enemy path then
runs its additional `0x44E851` pass-one mode-one transition before status and
damage. Both consume the renderer's materialized `0x453E32` viewport record and
the full native client rectangle. The fixed-seed E2E observes the mode sequence
`0x2D,0x2D,0x3F,0x2D` and verifies that every sweep matches the current
viewport column/row count. This closes the former map-sized overlay and text
centering input that made the friendly-turn banner differ from the original.

`0x43CDDD` battle-stat settlement is now wired after turn damage for the
enemy slots. The host supplies the real item/character tables, terrain and
view; `0x450984` receives HP/MP recovery, unit experience, both equipment
experience values and the native final flag. Unit growth uses `0x408950`, and
the two equipment updates use `0x4082D6` semantics before HP/MP/character/view
state is synchronized. A focused E2E equips item 52 on an enemy, reduces it to
one HP, executes the settlement, and verifies HP recovery, max-HP and
equipment memory writeback. With presentation enabled it also observes the
`0x450984` detail branch. The outer `0x44F053/0x44EEC5/0x44ED93` controllers
remain the next integration boundary.

The `0x44DA7A` action-order pass is now side-correct. It clears `+0x0B` to
`0xFF` only across the requested native slot range (`0..0x22` or
`0x23..0x72`), writes assigned order bytes into the live actor table, and the
Web side loop rereads HP, status and action flags before each actor instead of
retaining a start-of-phase snapshot. The fixed-seed slot-1 E2E compares all 51
active actors' final `+0x0B` bytes with the live native sample from
`analysis/live-startup-20261026-151657`.

For S00's initial side transaction, live trace
`analysis/live-startup-20261029-024357` shows the principal identities 32/3/33
being visited while their scripted deployment transition is active, returning
no AI action. The Web phase loop now leaves those principal actors in the
native order traversal but excludes them from AI plan generation. This avoids
moving the party before manual control while keeping generic allied units in
the ally pass.

The command-state handoff now follows `0x449CAE -> 0x42C223` as well. The
end-turn command writes byte `0x4B3D09 = 6`; the live native slot-1 trace keeps
that value through the initial AI transition frames and clears it to zero when
`0x44F053` returns player control. Web preserves `6` during the asynchronous
side loop and clears it through registered `0x40BE20` before returning to the
player phase.

`0x44EEC5` also owns the zero-based battle turn index at state `+0x02`.
`0x44AC28` displays that byte plus one. Web now writes `currentTurn - 1` back
to the live state block when it advances turns, so the fixed-seed slot-1 final
prefix starts with `29 00 01 1e` (`map 41`, command `0`, turn index `1`,
scenario byte `0x1e`), matching the native sample.

The two `0x44E851` passes now persist their active mode at state `+0x10`.
Pass zero writes `1`; pass one writes `2`, which is also the native slot-1
terminal value. Web's E2E checks command byte `0`, turn index `1`, scenario
byte `0x1e` and side mode `2` after returning to the player.

The slot-1 native state also changes weather byte `+0x04` from `1` to `2`
without changing RNG after `3720083770 -> 735377899`. A focused background
rerun did not hit the newly traced `0x449F91` selector hook, and calling that
function from Web advances RNG to `2224436040`, so the direct-call hypothesis
was rejected. This was an intermediate instrumentation limitation, not the
final boundary. The static `0x44EEC5 -> 0x449F91` call site, fixed-seed RNG
sequence and slot-1 E2E below close weather byte `+0x04` for the deterministic
turn boundary without synthesizing a constant.

A follow-up Stalker run followed all 19 active game threads and instrumented
all 188 static `byte/word/dword [reg+4]` stores plus 61 `rep movs/rep stos`
sites found in the function index. No event targeted the battle-state range
during the selection window. The remaining search space is therefore outside
ordinary function-indexed store/copy instructions, such as imported memory
APIs or an unindexed instruction form.

The observer now has a Stalker-free `--trace-turn-state` mode. It snapshots the
`0x4B3D08` prefix and RNG across `0x44F053`, `0x44ED93`, `0x44EEC5`,
`0x44C601`, the story queue, status preludes, resource regeneration and every
EEX handler. The fixed-seed run `analysis/live-startup-20261028-034522` records
the weather transition between samples 65 and 66 (`1 -> 2`) while the turn
entry is still executing its script queue. A rerun,
`analysis/live-startup-20261028-035546`, compares the complete 0x24-byte state
prefix around every one of 2,059 EEX handler calls. No handler return changed
any state byte. An early function-entry probe did not fire for `0x449F91`, but
that observation is treated as an instrumentation limitation rather than
evidence for a different writer. Static control flow and the fixed-seed RNG
transition below identify `0x449F91` directly.

The static `0x44D427` path copies `DAT_00496E22` into state `+0x04`, but the
boundary trace `analysis/live-startup-20261028-035758` shows the session switch
`DAT_00497738 == 1`, so `0x44F053` enters the resume path `0x44D092`; the
captured global weather is `0` while state `+0x04` remains `1`. The initializer
therefore does not explain this slot-1 transition and is not a valid basis for
forcing Web state.

The 2026-10-28 instrumentation pass rules out another false lead. The ten
`state-dword-write` events at `0x44F960` use `this = 0x004B5F80`, not battle
state `0x004B3D08`; the trace now records `ecx`, `edx` and the return stack for
every call. Its observed callers (`0x00449E50 -> 0x0044D0D9` and
`0x00449E2C -> 0x0044EE87/0x0044E595/0x0044E5C5`) update that other object and
cannot be used to synthesize the weather mutation. The observer also records
`native-turn-state-final` at the end of a traced run, including the complete
36-byte prefix, RNG, session switch and both global season/weather bytes.
`0x44F960` remains excluded; it does not write battle state `0x004B3D08`.

The confirmation transport is also part of the evidence. The load dialog is
confirmed asynchronously because its `0x41AC86` modal runs under the Frida RPC
thread, but the later "end all unit commands" dialog must be confirmed with
synchronous `SendMessageW(BM_CLICK)`. Posting that second click leaves the modal
open. After correcting this distinction, `analysis/live-startup-20261028-070035`
completes the fixed-seed turn: the final RNG is `735377899`, `+0x04` changes
from `1` to `2` between one-second samples 53 and 54, and the transition prefix
is `29 00 01 1e 02 03 ...`. This reproduces the former Web gap at `+0x04=1`
while its actor table and total RNG count matched.

The shipped `Ekd5.exe` disassembly narrows the intended weather call order.
At `0x44EFB8..0x44EFCF`, `0x44EEC5` checks `state[+1]==0`, the initial-reset
argument `==0`, and `state[+2]!=0`; `0x44EFD1` pushes `0xFF`, reloads the state
pointer into `ecx`, and `0x44EFD9` calls `0x449F91`. The registered
`nativeAdvanceBattleSide44eec5` preserves this call and
`tests/unit/battle-turn-lifecycle.test.ts` now pins that the weather selector
run before `0x44ED93` on a non-initial side. The final clue is the repeat/reaction
depth at `DAT_00492E04`: Web hardcoded `0x406181`'s `runtimeMode` argument to
zero. At reaction depth `1`, native skips the repeat roll; Web consumed that
roll, leaving no RNG draw for weather. Web now passes
`nativeAttackTailCounter`, invokes registered `0x449F91` through
`nativeApplyWeatherSelection` immediately after the zero-based turn-index write,
and then enters the next script/state queue. Scenario turn events were moved
after the increment and weather call as well: native reaches `0x44C601` only
from the next `0x44ED93`, after `0x44EEC5` has already advanced `+0x02`.

A separate `MemoryAccessMonitor` page-guard run,
`analysis/live-startup-20261028-034828`, detached the Frida script on its first
guarded access without returning a usable write event. That route is explicitly
not accepted as proof. The closure instead combines the shipped instruction
path, the live state/RNG boundary in
`analysis/live-startup-20261028-074609`, and the slot-1 E2E.

For fixed seed `68341296`, native finishes the AI exchange at RNG `3720083770`
with weather `1`. The next LCG state is exactly `735377899`; its public bounded
draw is `4`, and `0x449F91` maps current weather `1` through that draw to `2`.
The clamped E2E now pins both side order and weather; it does not force a
post-hoc weather constant. When `0x44A1D4` changes display group, the host now
plays the corresponding MEFF entry at the native client centre. A controlled
state `2 -> 3` transition resolves group `0 -> 1`, plays entry `53`, and
completes the captured resource timeline. The native `SetTimer(999,500)` path
through `0x449C9F -> 0x44A2FC` now advances state `+0x18` every 500 ms and
redraws the matching one of four 216x50 frames inside the selected
`WEATHER.E5` resource. As in the native order, resource refresh and timer
restart are deferred until the centred transition promise completes. It
changes presentation only. The controlled E2E pins
the `0,1,2,3,0` frame wrap and a real 500 ms timer tick.

The same `0x44A2FC` step is also reached through the main-window
`WM_EXITMENULOOP` path `0x449C9F`. Web now advances exactly one frame when the
APPMENU loop truly closes, including outside-click and Escape/command closure,
but not when hovering from one menu root to another.

## Web two-turn precondition

The fixed-seed slot-0 path now has a dedicated two-turn browser invariant test.
It loads a fresh S/D/E snapshot, seeds `0x48ECD4`, executes two consecutive
player end-turn commands, and snapshots after each complete AI cycle. Both
cycles return to `currentSide=player`; the second turn index strictly advances;
active actor slots remain unique; every live position maps to its own
occupancy cell; and no duplicate final cells are produced. The test also
verifies that action markers are rewritten rather than accumulating across the
turn boundary.

This precondition is now paired with native slot-0 command boundaries from
`analysis/live-startup-20261029-101633` and
`analysis/live-startup-20261029-112336`.
`tests/e2e/native-slot0-turn-two-parity.spec.ts` compares the complete loaded,
post-command and follow-up actor tables, active actor fields, stable battle-state
prefixes and the RNG handoff. Other battle scripts and save slots remain open.

### Second-turn probe attempts (2026-10-28)

`analysis/live-startup-20261028-122239` issued a second command 109 after the
first post-load snapshot. The follow-up actor table and RNG were unchanged, and
the command byte remained `6`, proving that native was blocked in a battle-text
or animation wait rather than accepting a second player turn. This trace is
useful only for locating the wait boundary.

An early temporary probe posted Enter/Space and battle-window clicks at the
wrong client location while the command byte was `6`. Run
`analysis/live-startup-20261028-122757` changed the execution path and is
explicitly rejected; the unverified auto-advance option was removed.

The corrected explicit probe in
`analysis/live-startup-20261028-125102` used the actual hardware cursor and the
message-panel client center `(480,540)` (screen `(629,602)`). This confirms the
wait is real input: one click changes actor/RNG state and reaches a new
`battle-session-initialize`. However the main window disappears after input,
leaving only a black 784x513 capture through the end of the 150-second run.
The hidden/isolated desktop therefore cannot provide a stable second-turn/video
oracle for this transition. A future capture needs a render-capable non-user
desktop or a verified video/effect host that preserves native control flow.

### PrintWindow capture correction (2026-10-28)

The black frames above were partly a capture-backend artifact. `ImageGrab`
cannot read the game's DirectDraw surface on the isolated desktop. The observer
now supports `--window-capture grab|print|bitblt`; `PrintWindow` with
`PW_RENDERFULLCONTENT` captures the live battlefield and battle-text panel.
Run `analysis/live-startup-20261028-135209` contains valid 970x832 native
captures through the second-message wait. This proves rendering was still
active when older runs appeared black.

Input remained unresolved in that run: the recorded hardware click occurred
with command byte `6`, but the actor table and RNG `2304212809` did not change.
Run `analysis/live-startup-20261028-135714` additionally sent synchronous
`WM_MOUSEMOVE/WM_LBUTTONDOWN/WM_LBUTTONUP` messages and produced the same
unchanged snapshot. In both runs the main top-level window disappeared from the
window enumeration after the click while the process remained alive. Therefore
the remaining blocker is not rendering capture: it is delivering a click to the
native message wait, or observing a later media/effect surface that is not
currently enumerated. These runs are diagnostic evidence and are not a
second-turn actor/RNG oracle.

Run `analysis/live-startup-20261028-140648` reacquired the current game window
for each repeated click and used client-center coordinates after the first
message-panel click. The first click was delivered, the main surface changed to
the same `784x513` black state, and the game process terminated about nine
seconds later before a second snapshot. That run is not accepted as an oracle.
The long single-click run `140115` remained on the black surface for more than
120 seconds without an actor/RNG change.

### Input-window activation correction (2026-10-28)

The failed clicks above were traced to `0x4263C5`: it only consumes an input
when `GetActiveWindow()` equals `DAT_004B6A68`. Posting mouse messages from the
observer thread did not make that native thread's window active.
`analysis/live-startup-20261028-150402` installed a hook at `0x4263C5`, read the
HWND from `0x4B6A68`, and called `SetActiveWindow` plus `SetFocus` in the game
thread before the original poll. The first battle click then ran from command
state `6`, changed RNG `2304212809 -> 247782531`, changed the 19-actor
fingerprint, and advanced into a new 20x20 battle-session initialization.

This closes the input-delivery diagnosis. The post-transition DirectDraw surface
was black through both `PrintWindow` and `BitBlt`, so this run is not the state
oracle. Slot 0's two-command Web comparison is now supplied by the later fixed
seed runs `101633` and `112336`; other battle scripts and save slots still need
their own staged traces. See `native-input-window-activation-20261028.md`.

### S45 full-turn state closure (2026-11-06)

The fixed-seed S45 command-109 comparison now matches the native characters,
common record, actor table, state record, map-view prefix and the complete
`battleGlobals` capture byte-for-byte, except for the documented four-phase
weather animation at `+0x18`.

The remaining state differences were traced to three missing native effects
rather than test-only noise:

- `0x451DAB` is now executed at the phase-transition call site. It clears only
  view `+0x6D`; it does not reset the retained hatch cache at `+0x6E`.
- `nativeBattleViewBytes()` materializes the full live control header through
  `+0x6F`. The previous `0x54`-byte copy discarded target-slot sentinels and the
  active hatch-palette byte even though `0x451AB5/0x451DBD` own those fields.
- AI range previews now pass the live view `+0x64/+0x68` selectors into the
  renderer. Normal AI movement therefore uses the native `0x5A` hatch branch
  from `0x441488 -> 0x4539DC -> 0x45218F`; it previously fell through to the
  `0x3C` branch.

`0x44A6DB` state is committed after the final player camera restoration, not
during every minimap paint or intermediate side transition. The S45 capture
therefore retains the native small-map rectangle `(36,0)-(192,66)` after the
camera has moved. The state oracle also hovers world cell `(12,5)` before
command 109, reproducing the captured selected cell `(12,5)` and viewport cursor
`(6,5)` instead of comparing against a different pointer position.

`mode-4 slot 3 resumes through sortie and enters the native S_45 battle` passes
with these checks. This closes the captured S45 command-109 boundary only; it
does not assert full gameplay parity for all later turns or scenarios.

### Second S45 fixed-seed terminal (2026-11-06)

`analysis/live-startup-20261106-020836` repeats the slot-3 sortie and S45
player-ready path with seed `987654321`. The live command-109 snapshot uses
direct `ReadProcessMemory` region dumps (not the lagging Frida aggregate
snapshot) for characters, common, all 115 actor records, state, map view and
the complete `0x930` battle-globals page. Web and native match with zero actor,
character and common differences; both end at map `45`, zero-based turn `1`,
turn limit `40`, weather `2` and RNG `3195974038`.

The second seed exposed two phase-cache defects:

- `0x424810` must conditionally call `0x406730` twice when
  `(state[+5] & 3) < 2`. The Web controller had omitted both advances. The
  dependency and call order are now covered by the 68-effect controller test.
- Returning to player control must not write `state[+5] = 6`. Byte `+5` is the
  eight-frame `0x406730` animation phase and is neither the command byte
  (`+1`) nor a constant state sentinel. The command-state reset now leaves it
  untouched.

For this capture the observer's continued post-AI story input leaves native
range-view presentation bytes `+0x44..+0x47 = 10,5,3,2` from a 3x2 target
card. That is a presentation residue tied to the capture input, not camera
state: the renderer's camera dwords still match. The secondary oracle therefore
excludes only those four presentation bytes, plus the continuing animation
phases `+0x05` and `+0x18`, while retaining exact comparison of every character,
actor, common and camera byte. The default command-109 oracle still compares
the complete range-view and battle-globals regions exactly.

The observer now writes direct raw post-command regions and a final
`native-turn-state-final` dump for `--post-player-command`, preventing future
captures from silently comparing a stale aggregate snapshot.

A third fixed seed, `123456789`, is captured in
`analysis/live-startup-20261106-025031`. Web and native retain zero differences
across characters, common data, all actors and the camera, ending at RNG
`231794730`. The same explicit presentation-only allowances apply to the two
animated phase bytes and the post-AI 3x2 range-card rectangle. The persisted
differential is `analysis/native-s45-third-seed-validation.json`.

### Sixth slot-8 fixed-seed terminal (2026-11-06)

`analysis/live-startup-20261106-084416` executes command 109 from the slot-8
battle with seed `42424242`. Native reaches zero-based turn `2`, weather `3`,
32 active actors and RNG `1443152643`. The complete 115-record actor table is
unchanged from the loaded state, so this is retained as a distinct
`no-movement-2` terminal rather than folded into the earlier no-action seed.

The Web E2E applies the same seed to the same S/D/E save partitions and
requires equality of every active actor field, the state turn/weather bytes,
the final RNG, occupancy cells and bounds. `npm run
verify:native-slot8-runtime` now validates five fixed-seed terminals:
`acting`, `no-action`, `movement`, `weather-4` and `no-movement-2`.

The follow-up capture `analysis/live-startup-20261106-085703` confirms a second
command-109 settlement from the same no-movement branch. After the second turn,
38 actors are active, zero-based state turn is `3`, weather remains `3`, and
RNG is `2864980608`. Web matches both complete actor snapshots and the final
state. This adds a third two-turn replay alongside the original and weather-4
seed captures.

### S45 terminal pre-confirmation boundary (2026-11-07)

Capture `analysis/live-startup-20261107-010342` extends the fixed seed
`987654321` path through the twelfth follow-up. The earlier `000342` capture is
not a terminal oracle: after the ordinary command confirmation at
`1793982022.12`, its collector also auto-confirmed the separate
`再玩一次吗？` dialog and sampled at `1793982032.39`, after the restart path had
already begun.

The collector now stops auto-confirming a follow-up after its first command
confirmation, records
`defer-post-player-followup-confirmation`, captures the pre-confirmation page,
and exits after the final requested snapshot. The recorded terminal call chain
is `0x42BF8A -> 0x42C0A2 -> 0x42F699(1) -> 0x474AF0`; the wrapper text is
`再玩一次吗？`. The terminal snapshot is
`state=[45,3,13,40,4,2,...]`, common bytes `+5/+7` are both zero, and RNG is
`208141672`. The RNG trace capture
`analysis/live-startup-20261107-025832` shows no additional RNG call after the
party leader's fatal hit.

Three Web control-flow defects were corrected:

- EEX opcodes 14/73 now update the live `0x4B3D08+1` byte through the
  `0x455FFD -> 0x40BE20` contract; previously only the Web `battleState` mirror
  changed.
- `0x44E851` actor retirement is followed immediately by the scenario-end
  signal check. Once the leader death selects the terminal branch, remaining
  actors in that side pass do not execute. The old path applied extra moves and
  counters/retirements to slots 88 through 98.
- The terminal `0x44EEC5` tail increments state `+0x02`, skips the next
  `0x449F91` weather/RNG draw because `+0x01` is already nonzero, stops the
  weather timer, and performs the `0x42C0A2` common `+7/+5` clears in order.

The focused skip-presentation replay passes all twelve follow-ups in `16.8m`.
Characters, common record and all `0x73` actor records are byte-exact. The core
battle-state page is exact apart from the continuing animation/weather phase
bytes. At a terminal snapshot only, `mapView` and the trailing battle-global
window fields are excluded because native has already entered `0x42C0A2`'s
host-owned LOGO/confirmation presentation.

The host now implements the `0x42C0A2` presentation transaction as well.
`LOGO_P.E5` entry 2 supplies the palette for `LOGO.E5` entry 7; the 640x400
GAME OVER surface is painted at `(0,40)`, followed by the native
`再玩一次吗？` resource-340 dialog after roughly the 0x32-tick gate. Accepting
runs the same-document `0x42C858(1) -> 0x42BD60` chapter-LOGO handoff and
returns to the native application menu. The focused E2E verifies zero
different pixels in the GAME OVER resource surface, the scheduled dialog text
and resource, acceptance cleanup, all four `0x42BD60` logo placements, and the
resulting main-menu visibility.

The production retry adapter now consumes the same resumable `0x42C0A2` body
as the synchronous native registration. Frame pumping, the `0x32`-tick
presentation wait and the blocking retry result are host boundaries inside one
call sequence; `main.ts` no longer owns a separate GAME OVER ordering. The
accepted branch records `0x42C858(1)`, `0x4759BC(0)` and the registered
`0x42BD60` controller in the browser trace. The E2E pins the initial
`0x4032B0`-through-`0x42F699` prefix, verifies that `0x4032D0` remains blocked
until the user answers, and checks the post-accept cleanup order.

Rejecting the retry prompt now follows the native exit path as well.
`0x42BF8A` returns to `0x42B941`, which calls `0x42B5F0(1)`; `0x42B6B2` then
selects `LOGO_P.E5` entry 1, loads `LOGO.E5` entry 6, and draws its 640x400
surface at `(0,40)` before the ten-step palette fade, `0x42C540(3)` delay and
window teardown. The Web host invalidates the startup presentation generation,
aborts an in-flight startup video, removes the application menu and treats the
exit surface as a terminal input boundary. A browser-denied `window.close()`
therefore leaves the native exit frame visible instead of returning to a stale
battle or menu. The focused E2E verifies zero differing exit pixels, cleared
retry/menu state, the native hold duration and the close request.

The exit adapter now invokes the registered `0x42B5F0(1)` teardown body, whose
`0x42B6B2` branch runs the registered logo cleanup rather than reimplementing
its resource and cleanup order. Comparing
`docs/native-main/pseudocode/0042b6b2.c` exposed a missing
`0x4032B0(local_114)` call after `0x42C600`; the registered body and focused
unit test now preserve that call before `0x41E050`.

The capture also exposed an observer defect: six AI resource hooks used the
absolute `0x45B8xx` addresses as offsets from a base that already included
`0x400000`, producing invalid `0x85B8xx` probes. The hooks now use
`0x5B8xx`, and `npm run audit:native-observer-hooks` checks every literal
`b.add(0x...)` RVA against the PE `SizeOfImage`.

## Verification

- `tests/unit/battle-action-controllers.test.ts`
- `tests/unit/battle-turn-lifecycle.test.ts`
