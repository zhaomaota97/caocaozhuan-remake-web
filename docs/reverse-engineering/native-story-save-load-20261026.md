# Native story-save load branch (2026-10-26)

## Evidence

`0x41AD06` copies D-partition byte `+0x2DA` and `+0x2DB` into
`DAT_004AC63C`, then calls `0x40B922`. `0x40B922` compares runtime byte zero
with `3`. Only the true branch reads the auxiliary battle partition through
`0x44F6E6`. The false branch restores the D/E campaign state and does not read
the S battle stream.

The save headers split the captured slots as follows:

| Slots | D `+0x2DA` mode | Native route | Current EEX |
|---|---:|---|---|
| 0, 1, 8 | 3 | D/E + S battle stream | `S_00`, `S_41`, `S_31` |
| 2, 9 | 2 | D/E campaign stream | `R_36`, `R_02` |
| 3, 4, 5, 6, 7 | 4 | D/E campaign stream | `R_45`, `R_43`, `R_36`, `R_01`, `R_45` |

The current EEX name is selected by `0x417ED2` from common-record byte `+7`.
That record byte is serialized at D `+0x3E`; the filename digits are
`selector / 20` and `(selector % 20) / 2`, with S/R selected by the low bit.

Live evidence:

- `analysis/live-startup-20261026-153629/` loaded slot 2 and entered a
  campaign scene rather than exposing battle dimensions.
- `analysis/live-startup-20261026-153756/window-100-2.png` shows slot 3 in
  its native dialogue/campaign state.
- `analysis/live-startup-20261026-160321/events.jsonl` records slot 2 loading
  `R_36.EEX`; the installer reports saved entry index `1`, entry `4880`, and
  cursor `5699`. The branch containing that cursor is segment `1`, branch `7`,
  payload `5687..5756`; its executable body starts at `5710`.
- The same trace records runtime mode `2`, map-config byte `53`, no battle
  dimensions, and a zeroed battle actor table. Calling the battle snapshot was
  therefore the observer's invalid premise, not a native load failure.
- `analysis/live-startup-20261026-163614/load-slot2-snapshot-story-actors.bin`
  is 96 zero bytes: the fixed eight-record story-actor table at `0x4B2B98` is
  not the source of the visible campaign scene. The same trace opens seven
  PMAPOBJ object pairs (`404/405`, `408/409`, `8/9`, `40/41`, `30/31`,
  `46/47`, `38/39`), which initially identified PMAP/PMAPOBJ as the remaining
  scene layer before the implementation below.
- The `0x49CF68` object table contains seven active records after load.
  Character byte `+2` resolves their PMAPOBJ object types as
  `202,204,4,20,15,23,19`. `0x42A054` clears the serialized active bits and
  re-spawns them through `0x428EB0`; `0x427E77 -> 0x427C37 -> 0x427A94`
  then collects, depth-sorts and draws the resulting effects.
- The later scene origin is stable at `(60,25)` in
  `DAT_0049CEB4/49CEB6`; `0x426BB6(8)` reads the PMAP word at byte offset
  eight (`200` for map 53), not the map width of 100.
- The same trace opens `MMAP.E5[93]` and `PMPALET.E5[93]`. `0x40BC37` maps
  mode-2 scene byte 53 to `53 + 0x28 = 93`; `0x40BC1A` loads that MMAP entry.
  The 256,000-byte payload is an 80x50 row-major atlas of 8x8 indexed tiles,
  not a linear 640x400 image. `0x427FF2` composites those tiles at
  `(0,0x28,0x280,0x190)`. PMPALET is stored B,R,G and its components are
  expanded by masking `0xF0`.
- The D/E cursor calculation repeated for slots 3-7 and 9 produces the EEX
  names above. Mode-4 saves have queue state `(0,0)` and begin at their first
  segment/branch.

## Web fix

`nativeSaveLoadRoute()` now mirrors the `0x40B922` dispatch. It decodes the
common record through `0x40CC65`, derives the `0x417ED2` filename, and selects
the campaign map (mode 2: D `+4`; mode 4: D `+3`). Battle saves retain the
existing S/D/E restore path.

For campaign saves, `S00Session.loadNativeCampaignSave()` restores D/E,
installs the saved EEX header through `0x410273`, locates the saved branch, and
exposes its body to the campaign event host. The S partition is no longer
silently interpreted as a battlefield. `resumeNativeCampaignSave()` runs the
selected body without blocking the save-dialog confirmation flow.

For mode-2 campaign saves, `BattleCanvas.loadNativeCampaignMap()` now loads
MMAP `mapId + 0x28` and the matching PMPALET entry, expands the 8x8 tile atlas
with the native B,R,G/0xF0 conversion, and paints the 640x400 scene at native
y=0x38. This replaces the unrelated battle-map PNG for these scenes.

`nativeCampaignObjects.ts` supplies the host-side indexed surfaces and memory
storage around the native PMAPOBJ/effect calls. It preserves the 128-record
active-bit clear, `0x428EB0` spawn order, two-resource PMAPOBJ workspace,
PMAP footprint check, `0x427E77` collection, projection/depth sort and
`0x427A94` drawing. The E2E-observed screen positions for slot 2 are
`(248,168), (200,192), (152,216), (408,248), (360,272), (312,296), (104,320)`
for object indices `4,2,1,5,6,3,0`.

A separate porting error was found in `0x428C1E`: the facing word `+0x2E` was
using the ninth argument instead of the eighth. The corrected sequence now
matches the pseudocode and the slot-2 facing values `1,1,1,3,3,3,0`.

## Verification

- `tests/unit/save-load-route.test.ts` checks slots 2, 3, 8 and 9 against the
  mode/map/EEX evidence, then checks every mode-4 slot 3..7 against its
  captured cursor and first segment/branch. It also checks the slot-2 and
  slot-9 cursor/branch/body offsets.
- `tests/e2e/native-save-roster.spec.ts` loads slot 2 through the real save
  confirmation UI. It verifies map 53 at its native dimensions, 115 E/E
  scenario records, no S-derived units, and page-error-free `R_36.EEX` routing.
  It also verifies the native MMAP/PMPALET indices, 640x400 dimensions and the
  carpet pixel at `(300,200) = #A02010` from the 8x8 tile composition.
  The same test asserts all seven PMAPOBJ records, spawn indices, facing values,
  depth order and projected screen coordinates.
- A second E2E loads every non-battle save (`2..7,9`) and executes only
  predicate-matching branches. This exposed an
  integration omission for opcode 39: the native selector `0x413D13` was
  registered, but the runner forwarded raw parameters and the session host
  returned a boolean without writing runtime scene bytes. The runner now
  executes `0x413D13` first; the session host applies mode/value to
  `DAT_004AC63C`, stores mode-3 map IDs in `DAT_004B3D08`, refreshes native
  terrain/occupancy when the map exists, and sets change marker
  `DAT_004ABF9C |= 2`. Five captured branches execute immediately; slots 2 and
  9 correctly defer because their saved cursor does not satisfy the branch
  predicates.

  The slot-2 presentation-enabled test sets the native event flag, verifies that
  opcode 7 consumes it, executes branch `1/0`, and observes the `曹操：出兵！`
  dialogue with the four resource-297 windows still visible. Remaining story
  work is the opcode-45 row mutation that selects branches `1..7` and subsequent
  state/input progression.
- `analysis/live-startup-20261027-023413` captures slot 9's post-load
  `0x49CF68` table. Its seven active object descriptors are identities
  `1000,1001,1005,100A,1006,100C,100B`, with source coordinates, depth `0`
  and facing `0,1,1,1,3,3,3`. The campaign E2E now asserts the complete
  identity/facing spawn sequence and every per-object source coordinate for
  slot 9, in addition to its mode-2 map/palette index `49` and `640x400`
  composited surface.
- The slot-9 full-surface comparison exposed stale modal state when several
  campaign saves are loaded sequentially: slot 3's party chooser remained on
  screen after slot 9 had replaced the scene. A native save load owns a fresh
  presentation stack, so `loadNativeCampaignSave` now clears
  `partySetup/partySetupState/partySelection`, hides the party and dialogue
  views, and then clears story actors. The campaign E2E requires both views to
  be absent after the final slot-9 load.
- The same full-surface comparison found that resource-297 floating commands
  had been initialized but never integrated into save loading. The native
  campaign screen anchors all four 50x50 child windows at the bottom-right
  canvas corner (`出兵/装备/买进/卖出`), while battle saves hide them. Campaign
  save load now calls the native floating-window `moveAt(VIEW_W,VIEW_H)`
  transaction, and battle save load explicitly hides the windows. E2E verifies
  both the four-window campaign state and the hidden battle state.

- The same comparison now runs in the E2E against the checked-in 640x440
  native `analysis/live-startup-20261027-023413/window-40-2.png`. The Web
  Canvas is compared in its native logical coordinates: the 640x350 scene
  region has zero differing pixels, and all four 50x50 floating command windows
  are pixel-exact. This closes the captured slot-9 PMAPOBJ, MMAP/palette,
  projection and floating-command surface. It does not claim pixel coverage for
  PMAPOBJ object types absent from the captured scenes.
- Floating-window input is routed through the native index mapping from
  `0x41973C`: index `0 -> 0x461D18(1)` sell resource 329, index
  `1 -> 0x461D18(0)` buy resource 327, index `2 -> 0x461CB0` equipment 328,
  and index `3 -> 0x41856A` party selection. Canvas hit testing uses each live
  child rectangle. E2E clicks all four windows and verifies the three shop
  resources plus the party-selection modal.
- Confirming the `出兵` party chooser now executes the remaining native branch
  from `0x41973C`: it writes config word `+0x2 = 0`, sets
  `DAT_004AE4C0 = 1`, and hides the floating-command host. Cancelling does not
  set the sortie flag. E2E selects the native two-thirds minimum, confirms the
  chooser, and verifies the flag, config word and hidden windows.
- `npx tsc --noEmit` passes.
- The complete `native-save-roster.spec.ts` file passes 6/6 tests, covering
  roster reconstruction, story routing, slot-8 restore/turn, S codec matrices
  and the fixed-seed slot-1 turn.
- `npm run build` passes.

## Reproducible sortie continuation

The 2026-10-27 probe now selects the native save row through `0x464E1F`,
invokes `0x41AC86` through the captured dialog object, skips the invalid battle
snapshot premise for non-battle saves, and keeps the process alive for later
input. `analysis/live-startup-20261027-214907` records a successful slot-2 load
with runtime mode `2` and config map `53`.

After the scene stabilized, the observer found the resource-297 `出兵` button
by its live screen rectangle and posted the native button notification. The
process then created the 605x484 `#32770` `选择武将` window, proving the
native campaign continuation reaches party selection. The Web side already
routes the same floating-window index through native `0x41856A` and the
party-selection E2E. `tools/verify_story_campaign_continuation.py` records this
cross-check in `analysis/native-story-continuation-validation.json`.

The background observer also mutes the actual Windows audio session for the
game process while preserving AVI playback. `audio-mute.log` in the same
capture records the session becoming muted.

## Remaining boundary

Confirming the native party dialog (control `1`) closes it and exposes the
already-pending scene dialogue `曹操：出兵！`; the four resource-297 windows
remain visible. `analysis/live-startup-20261027-215924/window-65-2.png` captures
that post-confirm state. This exposed a Web porting error: `0x41973C` case 3
hides `DAT_004B7508`, the NamePut tooltip, not the resource-297 command windows.
Web now calls the native NamePut hide path and keeps the four commands visible;
the focused campaign-save E2E passes with that assertion.

The post-confirm `曹操：出兵！` presentation is opcode 20 in `R_36` branch
`1/0`. Web now consumes the opcode-7 `DAT_004AE4C0` event through
`0x415C46`, selects branch `1/0`, and shows that dialogue with presentation
enabled. The focused slot-2 E2E asserts the dialogue, event-flag consumption
and continued visibility of all four resource-297 windows.

The new queue probe records `0x492F90 +0x18/+0x1C` directly in
`analysis/live-startup-20261027-222156/load-slot2-story-queue-after-load.json`.
It contains eight interpreter rows. Row 1 currently starts with `0xFFFFFFFF`,
so opcode 45 observes `0xFFFF`; the saved cursor sits in the branch `1/7`
predicate sequence `45(23)` and that predicate therefore cannot match at this
point. Web now evaluates opcode 45 through the native-registered
`0x004119E7` handler: common-record bit `0x20` gates a low-word comparison
against interpreter row-table index 1. The seven R_36 values are fixed by
`tests/unit/r36-campaign-branches.test.ts`. Web no longer reports opcode 45 as
unsupported. The row writer is the selected campaign-object identity path
`0x4299BD -> 0x429733 -> 0x4181DD`: it writes `record+0x3A & 0xFFF` to
interpreter row 1 around `0x4180C1`. Campaign Canvas now reuses the native
`0x429D71` backwards 48x64 hit test and feeds the selected effect index and
identity into that path. The slot-2 E2E clicks all six visible branch
identities `1014,1013,100F,1001,100C,1017`, verifies row 1 receives the low-12
unit values, and executes `R_36` branches `1/1,1/2,1/4,1/5,1/6,1/7` with
dialogue.
Because the slot-2 scene has no identity `6`, the E2E also invokes the same
native selection entry with explicit identity `6` and verifies branch `1/3`
and its `夏侯渊` dialogue. This closes branch semantics, not existing-scene
object presence.
See `eex-opcode45-row-predicate.md` and
`analysis/native-story-queue-validation.json`. Existing-scene evidence for
identity `6` and the native post-confirm click trace remain open. The separate
slot-3 sortie-to-battle path is covered in
`mode4-slot3-battle-entry-20261030.md`.

This closes native/Web dispatch, saved-branch selection, the mode-2 MMAP base
layer and the captured PMAPOBJ scene-object composition. It does not yet cover
all PMAP depth-mask cases or arbitrary later scene mutations. The current Web host deliberately
does not manufacture story units from E coordinates: a trial showed that the E
x/y fields are not interchangeable with S00 battle-cell coordinates. The
downstream sequence after the first resumed dialogue was initially unknown;
the input-driven traces below now cover its initial execution.

The input probe was corrected on 2026-10-28. Hardware mouse events are routed
to the interactive desktop, so an isolated story window also needs the same
client coordinates delivered as `WM_MOUSEMOVE/WM_LBUTTONDOWN/WM_LBUTTONUP`.
With that delivery, `analysis/live-startup-20261028-090221` advances slot 3
past cursor `328`: the next native opcodes are `29` (flush presentation) and
`39`, reaching cursor `359`. A second run with the click inside the dialogue
face, `analysis/live-startup-20261028-090520`, continues past the scene change:
it executes seven opcode-48 object allocations, opcode 28, then the ordered
`24/23/9/51/52/20/52/9/51...` presentation sequence and reaches cursor `889`.
The extended run `analysis/live-startup-20261028-090909` continues through
`51/52/20` presentation groups to cursor `1371`, while repeatedly mutating the
PMAPOBJ scene state. This closes the earlier false conclusion that the loaded
story had no downstream input path and supplies a reproducible mode-4 follow-on
opcode trace. Web replay/pixel comparison and battle entry after this trace
remain open.

The browser host had a corresponding interaction defect: owner-drawn story
dialogue is painted on `#battle`, while only the hidden DOM fallback button
could resolve the pending dialogue promise. A capture-phase canvas
`pointerdown` now advances the native dialogue promise before gameplay input.
The slot-3 E2E clicks the native story-face coordinate and verifies the next
two lines (`长年争乱的局面` / `就要结束了。`), unchanged linear MMAP/PMPALET
`114`, no unsupported opcodes and no stray dialogue overlay. Repeating the
native story-face click advances Web through the same follow-on controls: the
linear `114` background switches to the 640x400 tiled `93`/`93` scene, the two
new dialogue lines remain stable, and no opcode becomes unsupported.

The mode-2 scene switch had a real resource-lifecycle defect: it loaded
MMAP/PMPALET but retained no PMAP/PMAPOBJ for the new map, so the first
opcode-48 object spawn could not refresh campaign objects. The runner remained
at command offset `381`, opcode `48`, and never reached its native dialogue.
Web now reloads PMAP/PMAPOBJ with the new mode-2 scene before object
composition. The E2E confirms the branch passes all object spawns and stops at
offset `988`, opcode `20`, with `effectSpawn.stage=complete` and an active
`nativeDialogueState`. A further story-face click advances to offset `1044`
and shows the exact native Cao Cao line about Liu Bei and Yuan Shao, with
`unitId=0`, no choices and no unsupported opcode. Subsequent clicks execute the
full recovered R_45 chain at offsets `1112`, `1190`, `1274` and `1371`:

- Cao Cao says that the shared resolve needs no more words;
- Cao Cao says that only battle remains to complete their wish;
- Xun Yu (`unitId=20`) says everyone agrees and asks Cao Cao to advance;
- Cao Cao says to prepare for battle.

Pending `nativeDialogueState` remains active at each step with no unsupported
opcode. This closes Web replay through the native cursor `1371` trace. The
next click completes branch `0:0` at command offset `1535`/opcode `0`:
`pendingProgram` becomes false and Web returns to the 24x24 campaign map `53`
without starting battle or reporting unsupported opcodes. The later sortie and
battle-entry continuation is closed separately in
`mode4-slot3-battle-entry-20261030.md`.

Opcode 47 now has its missing host side effect as well. The native
`0x413652 -> 0x426BD5` path clears all 128 `0x49CF68` records at `+0x10`,
`+0x28` and `+0x2E`; Web now performs the same clears and invalidates the
derived PMAP object binding/resources before flushing presentation. A unit
test pins the `clear -> flush` dispatch order, and slot 3 E2E still passes.

## Mode-4 story resume closure (2026-10-28)

`analysis/live-startup-20261028-053519` contains a fresh native slot-3 load.
The earlier probe blocked because `0x41AC86` entered the `读取` confirmation
message loop while the observer used a synchronous `SendMessageW(BM_CLICK)`.
The observer now posts the button notification from a worker attached to the
isolated desktop; this lets the modal pump complete without activating a
visible window. The resulting native frame is `window-25-2.png`.

The native resource trace records `MMAP.E5[114]` and `PMPALET.E5[114]` after
the first story branch executes. `0x40BC37` receives scene mode `1` and scene
byte `0`, so its mode-1 selection is `0 + 0x72 = 114`. Unlike the mode-2
80x50 tile atlas, resource 114 is a linear 640x400 indexed bitmap; all
non-overlaid pixels in the first 640x160 rows match the Web composition.
Web previously kept D `+3` (`45`) as a battle map and drew the walled map plus
four command windows. It now leaves mode-4 loads without battle dimensions,
selects the story background through the registered `0x40BC37` mapping, hides
the command windows during story presentation, and restores them only when a
`mode=2` scene command establishes the campaign scene.

The branch eventually emits `opcode 39 [2, 0xFFFF, 0xFFFF, 53,
0xFFFF]`. Web now updates the 24x24 map index/terrain/occupancy and the
MMAP 93/PMPALET 93 tiled background before opcode 48 allocates its objects.
Without that state transition, the effect search received `width=0` and did
not terminate. A second mode-4 load after slot 2 exposed that this was a real
state bug, not a test-only race.

The resource transition itself also crossed an asynchronous host boundary.
`applyScenarioCommand` previously returned before MMAP/PMAP/PMAPOBJ loading
completed, so a fast opcode 48 could observe `campaignMap` without the campaign
object sources and throw `Native campaign object sources are unavailable`.
The EEX host contract and `applyScenarioCommand` are now awaitable; the runner
does not dispatch the following command until the complete scene transition
returns, matching the native synchronous call order. A focused unit test pins
`scene-ready -> opcode-48`, and the slot-3 E2E passed three consecutive runs.

After slot 9's party confirmation, `R_02` executes branch `3/0`; its opcode 6
has mode zero and therefore closes the four resource-297 windows through the
native `0x415B45 -> 0x419FE2` behavior. The focused E2E now asserts the
executed branch and hidden windows instead of retaining the stale visible
expectation.

Verification:

- `tests/unit/startup-leaves.test.ts` pins the mode 0/1/2 background indices,
  work sizes and linear/tiled copy modes from `0x40BC37`.
- `tests/unit/r02-campaign-branches.test.ts` pins deferred branch `3/6` and
  selected party branch `3/0`, including the mode-zero opcode-6 arguments.
- `mode-4 slot 3 resumes through sortie and enters the native S_45 battle`
  asserts MMAP/PMPALET 114, the initial story text and actors, hidden command
  windows, zero background pixel differences for the captured unobstructed
  region, the awaited opcode-39 resource transition, `R_45 -> 1/6`, the native
  `S_45` setup body, a `40x24` battle map, the fixed enemy roster and no page
  errors.
- The complete `campaign saves select only predicate-matching native EEX
  branches` test passes across slots 2-7 and 9.

This closes the captured slot-3 first story frame and the slot-9 selected-party
transition, plus the captured slot-3 sortie-to-`S_45` battle entry. It does not
establish every dynamic party/reinforcement combination, later battle event or
arbitrary scene mutation.

The 2026-11-05 follow-up added a direct-load byte differential against the
`analysis/live-startup-20261028-053519` capture. Application startup now runs
the complete DATA character-source initialization before the main menu, and
`0x41AD06` overlays only the D-partition character fields without formatting a
previous scene's unit cache. Story loads also initialize all eight `0x4B2B98`
records with the native `0xFFFF` free-slot sentinel before opcode 41 allocation.
The focused E2E closes the slot-3 `512x0x48` character table, `115x0x24` actor
table and scene origin at zero differences, then reaches the native S_45 battle
through party selection and sortie.
