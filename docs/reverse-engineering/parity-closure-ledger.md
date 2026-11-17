# Native parity closure ledger

This ledger tracks behavior that has both a native evidence source and a
reproducible Web verification. Registration counts and green tests are not
substitutes for these rows.

| Area | Native evidence | Web verification | State |
| --- | --- | --- | --- |
| Hover cell and camera | `0x454003`, `0x4544D3`, `0x454709`, `0x454B7E` | World-cell equality after wheel and edge scrolling; native camera cell commits | Verified |
| Hover cursor and primary input | `0x44E1D3`, `0x454003`, `0x44049E`, `0x429D71`, `0x429F30`, `0x428C1E`, `0x42C88D`, cursor table | The Web hover path invokes registered `0x429F30` after `0x429D71`, with the live common record, NamePut layout state and native cursor selection. `0x454003` now materializes its cache into the live `DAT_004B4248/+0x49` pair, then production pointer frames enter the registered `0x44E1D3` continuation. Left pointerdown now repeats that native cell materialization and hover frame before dispatching `onTile`, covering automation, touch and cursor teleports that have no preceding move event. `clickTile` confirms the occupancy-selected slot against the actor table's live `+6/+7`, not cached view coordinates. The primary frame then enters `0x44E1D3`: the native controller distinguishes a hovered actor from the empty-cell `0x45576D` branch, and its selection is passed to the asynchronous downstream action coordinator. A changed living-unit hover executes `0x44049E` through the host paint sink; empty-cell hover clears the controller slot and row. Campaign maps now run their own `0x429D71 -> 0x429F30` pointer frame, retain the `DAT_0049CEE4` write performed by `0x428C1E`, and transition cursor mode `1 -> 0` between an object and empty map space. `0x429F30` passes the live `0x42C88D` result into the `0x460936` NamePut gate instead of always enabling layout. Unit hover, pointerdown-without-move, live-coordinate occupancy, empty-cell hover, campaign object/empty hover, edge scrolling, projection-order overlap and click/cancel separation E2Es pass together. | Verified for the S00 hover frame, click-time cell materialization, occupancy-to-live-position resolution, primary actor/empty-cell selection through `0x44E1D3`, campaign object-selection state, NamePut common-word gate, cursor retention/reset and empty/unit transitions; downstream `0x43DDE3/0x43D538` now executes through the production same-unit click path, with controller call order covered by the focused action-controller E2E, non-character campaign PMAPOBJ names are verified empty because native 0x42AA80 initializes the 0x4A1104 byte to zero; exact 0x426923 pointers and common-word gates are covered, and uncaptured effect-selection clicks plus `0x429908` remain open |
| Hover actor projection and range anchor | `0x427C37`, `0x429D71`, `0x429F30`, `0x453A40`; actor `+0x00/+0x06/+0x07` | The hover candidate list and tooltip anchor now derive screen position and identity from the live actor record. The range reset receives the live actor cell rather than a possibly stale `S00UnitView` mirror. | Verified by the overlap-hover E2E with deliberately corrupted cached coordinates and unit ids while the native actor records retain the real projected cells; projection order, hovered slot, terrain cell and tooltip anchor remain correct |
| Battle selection terminal dispatch | `0x44E1D3 -> push 0x48E120; push 1; call 0x42F699`; `0x42F699 -> 0x42F190`; PE string `0x48E120`; disassembly record `native-call-arity-audit.md` | Both command-6 and exhausted-player-side terminal branches preserve the raw two-value stack pair. The cdecl-declared effective mode is `1`; `0x48E120` supplies the verified GBK prompt `结束所有部队的命令吗？`. Production closes the action menu before presenting resource 340, maps cancel to return `0`, and maps accept to return `1`, committing `selectionCursor.terminal` only after acceptance. Unit and browser tests cover both outcomes. | Verified for raw stack pair, prompt bytes, modal ordering, both return values and terminal-state commit |
| Battle action-state error messages | `0x43D538` call sites to `0x42F699`; PE pointers `0x48DFA8`, `0x48DFC8`, `0x48DFD8`, `0x48DFE8`, `0x48DFF8`, `0x48E00C`; `0x43DC21` pointer `0x48E01C` | The port now preserves the reason-specific format pointer instead of sending bare mode `2`. `clickTile` routes occupied-cell, unreachable-cell and path-build failures back through `0x43D538`; the production sink formats through registered `0x42F699`, paints the centered hint and consumes the next action to dismiss it. Tests pin all seven GBK strings, including `正处于禁咒状态。`, and the state-zero live message. | Verified for PE text, action-state branch selection, invalid-move sound, exact displayed message and dismiss timing |
| Strategy target rejection messages | `0x45533D` call sites to `0x42F699`; PE pointers `0x48E2FC`, `0x48E314`, `0x48E32C`, `0x48E33C`, `0x48E350` | The five possible messages now preserve same-side selection, empty-grid, out-of-range, friendly-target and same-side-enemy branches. Unit tests pin the exact `UINT8` formats and the shared centered-hint sink. | Verified for PE bytes and branch mapping; live invalid-target strategy click remains in later interaction traces |
| Equipment experience growth presentation | `0x4082D6 -> 0x4083EF`; PE formats `0x48B174/0x48B184`; ItemIcon mapping `0x472C70`; run `analysis/live-startup-20261027-*` stat-fruit/equipment traces | A level crossing now invokes production `0x4083EF`, selects weapon/armor wording by slot and paints the native panel, item name, unit name and stat content through Canvas sinks. `0x47E09B` resolves the large ItemIcon from item record `+0x13` and paints its 32x32 resource. The 40-tick close timer restores the game surface. A real Web session raises level 8/90 experience to 9 and observes text plus `iconPainted=true`. | Verified for production invocation, format selection, level/experience update, text/stat panel sinks, item-icon mapping/paint and close timing |
| Promotion item messages | `0x41D4DB`; PE pointers `0x48B698/0x48B6AC`; class table `0x48BEA8`; effect table `0x4AF4C0` | Unit/class/effect names now flow through typed GBK host sinks. Production promotion displays `%s的兵种提升为%s！`; the learned-strategy branch preserves `学会了「%s」策略！` and its effect-record name. | Verified for exact format bytes, argument order and production class text; the learned-strategy branch is covered by unit trace because the live promotion fixture gains no strategy |
| Cursor mode dispatch | `0x4262A2`, `0x4262E3`, 24-entry cursor table | All 12 application resources and 12 system cursor modes are applied through `NativeCursorHost`; mode 12 restores the system arrow after leaving a state | Verified for every table entry and host reset |
| Host viewport ownership | Native fixed game surface and viewport scrolling | `html/body` have hidden vertical overflow and disabled overscroll; wheel input leaves document scroll at zero while battlefield and inspector own internal scrolling | Verified for host document vertical overflow |
| Host resize geometry | Native dialog and popup controls retain fixed logical client coordinates; browser CSS/device-pixel scaling is a host adapter | Visible unit-info, party-setup, save, action, item and strategy HTML hit layers are recomputed from the current Canvas rectangle after resize, including all native control rectangles. Resize-after-open E2E checks unit-info, party setup, save, action-menu, strategy-menu and item-menu edges/controls remain within one CSS pixel of native-scaled geometry | Verified for the listed live HTML modal/menu layers |
| Native work-area resizing | `0x47B75A`, `0x47BAC7`, `0x47BDE5` use `SPI_GETWORKAREA`; startup is `640x440` and battle uses the map-sized client | The Web host supplies the document viewport as the native work area and regenerates canvas backing dimensions after resize. At `974x881` the result remains native `968x832`; `1180x780 -> 900x650` regenerates both axes and keeps the outer frame inside the viewport. Gameplay input uses the regenerated logical dimensions. | Verified for live canvas/chrome dimensions and browser resize; CSS-only scaling is prohibited |
| Unit-info ability gauges | `0x476ADF -> 0x47158B -> 0x476B85 -> 0x4613F3/0x461448/0x46146F`; resource-166/178 live capture | Controls 1382-1386 now execute the registered gauge function. The host supplies the native `93x10` bordered-client rect, inset static frame, state/base/value tuple and dialog progress palette. The resource-178 surface and tab control use the captured system-face brush phases. The supplied tab capture needs `(+2,+2)` crop alignment because `ImageGrab(window=tab)` includes its two-pixel edge; after alignment all five complete `279x311` client pages compare at zero, including every Tab label, group face, gauge and text pixel. | Verified for all five captured tabs, full gauge geometry, values, fill/text passes, label masks, visible colors, group faces and complete client RGB; every other status-value combination remains a separate evidence boundary |
| Native render-list order and overlap hit | `0x4270D3`, `0x4272C5`, `0x427B5C`, `0x427E77`, `0x427C37`, `0x42789D`, `0x427789`, `0x429D71`, `0x427A94` | The renderer aliases session `nativeEffectTable` as the actual 128-record `0x49CF68` table. An actor first binds to its existing active `0x1000 | unitId` record; only a missing actor record falls back to an inactive slot. Active non-unit records survive collection and sorting. Units retain their render index across draw/hover passes and release it when they leave. `0x427E77` collects both active bits, `0x427C37` applies the native projection sort, and `0x429D71` scans backwards. S00 verifies existing actor-record binding, overlapping order and an active non-unit record remaining in the same table. A valid non-unit identity now runs through `0x428EB0 -> 0x426DB2 -> 0x426C6A`, receives a PMAPOBJ workspace and `+0x10` source pointer, and preserves the actor's existing slot. Campaign runtime effects execute `0x427E77 -> 0x427C37 -> 0x427A94`, including `0x42A4F5` frame-field updates. Native probes match 256 `0x4270D3` unsigned cell-lookup cases, 256 signed `0x4272C5` coordinate cases, 128 clipped-mask edge cases, 128 depth-order cases/2323 records and 256 frame-offset cases. They closed unsigned cell bounds, signed projection priority and clipped-return high-word defects. Invalid identities expose the native `0xFFFF_FFFF` result as an error. Static xrefs and a 45-second loaded battle trace place `0x427A94` outside the observed battle path. A hidden 60-second new-game story trace records the full `0x429908 -> 0x427FF2 -> 0x427A94` runtime chain with matching adjacent call-site returns. | Verified for shared table membership, unsigned cell lookup, signed projection, projection/depth ordering, clipping-mask writes and returns, frame selection, source binding, campaign rendering and failure reporting; sampled new-game indirect runtime entry observed; later scenarios and state variants remain open |
| Unit selection and menu-open state | `0x43D538`, `0x43DDE3`, `0x43DADA`, `0x45BBA0`, `0x45BC05`, `0x46D098`; slot-0 runs `191024` and `191912` | First click shows the native movement/attack ranges (`38,375` additional blue pixels), entering `0x43DDE3 -> 0x43D538 -> 0x4541A9`. Actor flag bit 2 is the state-6 gate: clearing only bit 2 makes `0x43D538` return `1`, then opens resource `0x117` as the native 89x122 `#32770` dialog. GDI capture yields an 83x116 client with white top/left and `#696969` bottom/right edges; Web corrects the previously inverted black/white edge and the battle-shell E2E samples all four edges. | Verified for native selection, zero-distance transition, menu open, geometry, control layout, client edge palette and the complete `960x752` initial range field (`0/721,920`, `19,623` blue / `4,259` red / `283` cursor). The status mask-8 phase branch is exact; menu-action execution remains covered by its separate rows |
| Action-menu Wait command | resource 279 control `1291`; `0x43DDE3`; run `analysis/live-startup-20261028-193539` | Native control 1291 closes the menu, returns controller value `1`, restores command state `0`, and leaves actor slot 0 status `2` with action flags `6`. Web executes the same button through its native action-menu bridge. `tests/e2e/s00-load.spec.ts` now checks `acted=true`, view and raw actor flags `6`, `0x4B3D09 == 0`, `actionMenuReady=false`, menu hidden and both range state/rendered overlay cleared. | Verified for native Wait command dispatch and Web end-state parity |
| Unit movement terrain mask | `0x45137C`, `0x430A07`, migrated `MARK.E5` masks and native 32,000-pixel draw probe | Idle, attack and interpolated movement frames share the native 48px mask path. Focused E2E covers actor mirror-bit direction changes and terrain-13 composition for both 48/64px layers, every direction, both phases and both mirror states. The attack composition matrix combines all three `UNIT_ATK` banks, four frames per bank, all four facings and native mask terrains `1/2/7/9/10`: `240/240` cases and `983,040/983,040` pixels. The companion MOV/SPC matrix covers 11 movement and five special frames across all four facings, both mirror states and the same five masks: `640/640` cases and `1,474,560/1,474,560` pixels. | Verified for mask clipping, all attack/MOV/SPC frame-facing-mask combinations, actor mirroring and complete terrain-13 mirror-layer composition |
| Movement occupancy | `0x442AE4`, `0x442ABB`, `0x435900` | Enemy full-turn and cancellation occupancy checks | Verified |
| Movement cancellation | `0x43DDE3`, `0x4350C0`, `0x442B03` | Cancel restores origin cell, facing and destination occupancy | Verified |
| Action/menu cancellation | `0x43DDE3`, `0x45BCEA` | Child modes return to the action menu; terminal cancel restores the move | Verified |
| Attack target entry | `0x43DADA`, `0x45533D`, `0x45218F` | Attack target state has no movement influence layer and uses the target cursor branch | Verified |
| Manual item target | `0x41DBBC`, `0x41CCDF`, `0x41CE3D`, `0x45533D` | Shape-one same-side range is shown; far targets are rejected | Verified |
| Invalid input feedback | `0x47467A`, `0x43D538`, `0x45533D` | Invalid move requests sound `2` without changing position | Verified |
| Acted-unit selection gate | `0x425AF0(actor,2)`, `0x44E851`, `0x43AD1C` action flags | Native `行动完毕` is bit `2` of actor `+0x0D`; bit `4` alone is not an acted unit. Web now projects `acted` from bit `2` only in save restore, AI writeback, turn results and slot refresh. A save-load matrix checks flags `0/2/4/6` project to `false/true/false/true`, and the acted-unit selection E2E retains the original negative path. | Verified for flag projection and selection gate |
| Present-actor predicate | `0x45B2A8`, `0x45602B` require status `+0x0C == 2` and nonzero HP | Status-1 deployment records cannot be selected as live battlefield actors | Verified |
| S00 scripted appearance (mode 0) | `0x414F42 -> 0x4570EE -> 0x442B03`, S00 branch 1/1 opcode 76 | Liu Bei, Guan Yu and Zhang Fei enter status 2 at `(11,5)`, `(10,5)` and `(12,5)` as in `S_00-liu-event-trace.json`; first click paints ranges and second opens the action menu (`S00 opcode 76 activates...`). The twelve transition slices now wait once between `0x403340(...,1)` and `0x42C4E0`, followed by the final four-tick pump. | Verified for the captured mode-0 branch, transition slice count and wait order |
| EEX opcode 76 mode 1 | `0x414F42`; `0x418C90`, `0x418DD0`, `0x442B03`, `0x47467A(...,15,1)`, `0x45503F`, `0x43FCC9`, `0x44A88A`, `0x403340(...,4)`, `0x42C4E0` | Web previously sent mode 1 through `0x4570EE`, looked up the wrong record by unit ID and added a stray four-tick wait. Mode 1 now reads tags `0x40/2/4` independently of stream order, preserves absent-tag sentinels, and reads the same-index `0x492F90` record only when its actor status is exactly 1. The registered function emits the exact ordered transaction for `0x442B03`, sound 15, camera centering, cell/minimap refresh, timer setup and `0x42C4E0`; the session only executes those typed host sinks. The appearance predicate is evaluated after all sentinel checks, and operation is keyed by battle slot rather than requiring a Web view row. `tools/audit-eex-appearance-modes.ts` inventories 1,376 opcode-76 sites: 1,212 mode 0 and 164 mode 1 across 14 scripts. | Verified for the native branch, transaction order and runner handoff; live cross-script screen capture for all mode-1 sites remains open |
| Movement expansion occupancy and affiliation | `0x437D59 -> 0x435884 -> 0x406710` | `0x437D59` resolves each neighbour through the occupancy marker, maps that slot to the live actor and compares runtime byte `+0x04 < 0x23`; legacy fixture callers retain a slot fallback only when no byte-4 value is supplied. Main `0x438308` search, player/scripted path descent, S00 movement costs and AI `0x43A956` share the corrected occupancy context. A native probe now invokes original `0x437D59` for every actor/map cell in all S01-S57 scenarios (1,788 actors over their complete maps) and compares the result to the registered Web function. It also exposed and removed the non-native `origin == target` early return in the Web `0x438308` page search. | Verified: all 57 scenarios, `1,788/1,788` actors and `0` actor/cell decisions differ; focused unit and matrix tests pass |
| AI planner E2E async closure | `0x438308`, `0x43A956`, native inline movement presentation | Two S00 AI E2Es stored the `Promise<NativeAiActionPlan>` from the asynchronous planner and read `.path` from it; they could not actually validate movement. Both callbacks now await the planner, capture the starting cell before planning, inspect `presentedPath` when `0x43A956` already presented the move, and retain occupancy-before/after checks. The corrected enemy AI and no-overlap E2Es pass. | Verified for the two previously false-positive tests, both S00 fixture paths and every production AI planner/movement/target-action callsite. `tools/audit-native-ai-async-callsites.mjs` checks the exact call counts and requires `await` or `.then` continuation for `chooseAiAction`, `animateNativeMove`, `nativeExecuteAiPath`, `nativeExecuteAiTargetAction`, `nativePreviewActionTargets` and `nativeRunAiActorTurn43ad1c`. |
| Affiliation consumers | `0x437A04`, `0x4061FC`, `0x406710` | The attack initializer host previously evaluated `isFriendly` as `slot < 0x23`. It now invokes the registered byte-`+0x04` predicate on the live `0x4B2C50` actor record, matching current-unit selection. S00 AI candidate construction, scenario loading and save restoration now derive their Web side from the same byte instead of the slot range. A 57-scenario loader assertion checks every loaded unit's side against actor `+0x04`; the attack, AI search, enemy-turn and movement-no-overlap E2Es pass. | Verified for current S00/save fixtures and all 57 captured scenario loaders; unusual affiliation bytes outside those fixtures remain a dynamic capture boundary |
| Controller integration boundaries | `0x42B95E` startup; `0x44E1D3` battle-selection continuation; `0x43DDE3`/`0x43D538` action controllers; `0x45533D` target selector; `0x429908` live effect-selection loop | Production input enters registered `0x44E1D3`; campaign object clicks enter `0x429908`; selected units enter `0x43D538 -> 43DDE3`; action rows 1-4 dispatch through `43DADA/43DC21/43DCDC/442718`. Attack, strategy and item modes create one resumable `0x45533D` generator session. Its first frame builds the target grid and yields, every browser click resumes the same poll loop, rejected clicks keep the session alive, and valid/cancel performs one native cleanup. Item data comes from `0x4AF4C0 -> 425B50`; strategy passes its prevalidated slot into `43DC99`. | Verified for production hover/input, action rows, rejected/valid attack and strategy clicks, item target/resource ordering, one setup/cleanup across resumed polls, ordinary attack and completion states. `0x42B95E` preserves its 20-call startup trace and plays the native media/LOGO sequence; `0x42B7C6`/`0x42F754` route `END/OPEN.AVI`. Startup and runtime media honor the host `mute=1` override, and startup-media audio cannot be re-enabled by a gesture. AVI skip ownership now follows the native pacing gate and centered child-window hit rectangle, so startup LOGO is non-skippable and clicks outside a Press clip do not stop it. Attached-overlay z-order and broader campaign combinations remain open |
| Target-selector hover transaction | `0x4541A9`, `0x44049E`, `0x4404BD`, `0x479795`, `0x45533D`, `0x453E32`, `0x45218F`; `analysis/live-startup-20261103-043406`; `analysis/live-startup-20261103-054701`; `analysis/live-startup-20261103-053631`; `analysis/live-startup-20261103-054219`; `analysis/live-startup-20261103-055300`; `analysis/live-startup-20261103-054952`; `tests/e2e/s00-load.spec.ts`; `tests/e2e/native-save-roster.spec.ts` | `0x4541A9` is a resumable native message-loop transaction. Attack, mode-2/3 strategy and mode-4 item sessions use the live `0x4B4248/0x4B4249` pair and preserve slot-change panel dispatch, the two `0x42C56B` checks and cleanup. Invalid blank-cell clicks retain their packed coordinate and restart the inner transaction. Fresh captures cover mode-2 target slot `35` with both effect `38` loss output and effect `37` concrete-name output, mode-3 target slot `3` with effect `39`/type `19` and effect `37`/type `18`, mode-4 target slot `3` with HP item `87` and MP item `90`, and the mode-4 item rows at `(432,248)`. Every covered row matches Web at `0/18,432`. The outer hover loop owns `0x453E32 -> 0x45218F`; `0x4404BD` itself performs no post-row cell refresh. Mode-2 uses deterministic non-RNG magnitude and its amount output is loss-label-only. Mode-4's operation 4 preserves a zero-source destination for both `0x180` and `0x3C0`; the earlier opaque-zero inference came from a black destination in a transient capture. | Verified for browser-resumable selection, invalid-click restart, mode-1/2/3/4 nonempty hover rows, both mode-2 footer branches, both mode-3 effect-name presence branches, both mode-4 item branches and exact mode-2/3/4 indexed panels. Arbitrary effect-shape/tooltip combinations remain open |
| S00 runtime actor load | `0x44CC85` actor records; `native-units/S_00.json` 36-byte `actorHex` | The 64-byte scenario records remain in the `0x492F90` lookup; the battle table receives only 36-byte actor records. Status-2 rows 18/19/20/23/24 and 43..48 now survive load without cross-slot overwrite | Verified |
| S00 opening AI actor flags and rewards | `0x4061FC`, `0x43FF54`, `0x406710`, `0x40397D`, `0x403A85`, `0x435829/0x4351DA`, `0x43AAFB -> 4064F1/commit flags 2+4`, move-only `0x43A956`, retirement `0x441744 -> 0x43FD34(this,0)` | The action identity/target trace uses the async planner and matches native order. Context `+0x600` now uses `0x43FF54(attacker)` rather than the separate friendly selector `0x406710`; weapon/armor XP execute the registered `0x40397D/0x403A85` controllers with real item classification and multiplier data. Target flags `2/4` commit at `0x43AAFB`, move-only direction 1 sets flag `0x08`, retirement clears it, and hit-animation target facing is temporary and restored after presentation. The opening E2E matches four transitions. Final S00 character, common and actor tables all match the live native fixture with zero differences. | Verified for action identity, reward gate/controllers, target flags, move-only/retirement flag `0x08`, temporary facing, phase count and full S00 final tables |
| EEX opcode 78 | `0x4146D4 -> 0x459D8B`, area `0x459E79`; `0x43FC1A` category | Single and rectangle branches are scenario presentation, not attack effects. Rectangle ordering, status/relation filtering and `0x459D8B` forwarding are covered by the scenario corpus and unit tests | Verified |
| EEX opcode 75 formation records | `0x415E31`; live S01 opcode-68/75 trace; `0x43F040`; `0x442B03`; `0x449B27` | The native opcode-68 records match Web before reset. S01 opcode 75 then writes party coordinates `(19,9),(18,8),(18,11),(18,9),(18,10),(19,8),(19,11)`. Web now routes opcode 75 through `0x415E31`, applies raw fifth-argument truthiness, writes record coordinates, direction bits and flag bit 4, and leaves captured S00 checkpoint replay to its existing preprocessed state. The independent `0x43F040` probe proves the placement search itself reproduces the former Web coordinates for the old inputs. The aligned opcode-90 capture has zero differing fields across all 35 active actors versus native second 455 | Verified for this S01 campaign-entry formation, the native input boundary and checkpoint no-op boundary |
| EEX opcode 83 retirement mirror bit | `0x41557B -> 0x45A7B7 -> 0x441744 -> 0x43FD34`; S07 unit 174 and S27 unit 406 retire calls | The scenario-entry probe previously replaced `0x441744` without its final `0x43FD34(actor,0)` call, leaving mirror bit `0x08` in the native fixtures while Web correctly cleared it. The probe now executes the flag clear in native order before the terminal candidate mode resets. Recaptured S07/S27 fixtures match the Web status-3 rows and all 16 checked-in scenario-entry fixtures pass | Verified for the captured area-retirement rows and probe ordering |
| Scenario post-map entry | `0x44CC85`, opcode 39 continuation, `0x492F90 + 0x2044` configuration records, `0x413EFB/0x456140/0x4567C1`, `0x4132D4/0x459487/0x45B6D0`, `0x41591C/0x4591A1`, `0x4146D4`, `0x414F42`, `0x41744`, `0x411DB9/0x42DE12`, `0x45A80F/0x45AA5C` | The controlled native oracle now records initial/final actors, occupancy, terrain, ordered placement/terrain, show/move and opcode-85 `0x4591A1` calls. Web snapshots the scenario runtime checkpoint before the startup transaction resets `0x4AC63C`, then reinstalls it for all S_01-S_57. Opcode 85 uses its own `0x4591A1` placement path through the unit-placement port; it no longer reuses opcode 50's `0x459487`. Native recapture includes actor-flag write probes and eliminates stale retirement fixtures. The current strict run `scenario-entry-parity-1793691687746.json` has zero failures across all 57 scripts for all 115 actor rows, occupancy, terrain, EEX, dialogue, choice, show/move commands and placement arguments/results. Additional native/Web probes close both the S_33 unit-83 direct `0x4591A1` branch and the S_57 unit-163 twelve-slice transition control path with zero placed-actor, occupancy-delta, 115-record config, ordered-call, twelve-slice indexed-buffer or post-terrain-mask indexed-buffer differences (`npm run verify:native-unit-placement-web`). Choice matrices and the `0x441744` retirement-loop correction remain independently verified. | Verified for controlled S01-S57 entry, the successful direct `0x4591A1` branch and all corrected choice-1/2/3 matrices; co-captured native battlefield background identity, cross-scenario progression, arbitrary later-turn histories and choice paths reached only through later campaign state remain separate boundaries |
| Friendly-side selection | actor `+0x04 < 0x23`, selection scan `0x44E851` | Same-side target tests use the native affiliation byte; only the `side=player` principal set enters manual selection, while generic allies remain in the ally AI phase | Verified |
| S00 control split | S00 branch 1/1 appearances for unit IDs 32/3/33 plus primary unit 0; generic ally slots remain AI | Heroes are `side=player`; generic 官军 units run the ally AI phase after the player turn and before the enemy phase | Verified |
| Party identity table setup sync | `0x415B45/0x415D92 -> 0x41856A`, mask `0x409500`, consumer `0x412230` | Party-selection commands write low-12-bit identities and the `0xFFFF` terminator. The Web projection applies those selected scenario identities to friendly view roles after successful setup; this projection is explicitly not presented as a native turn-control predicate | Verified for command writeback and scenario setup |
| S00 automatic party identity | `S_00.eex` 0/0 opcode 74 -> `0x415D92 -> 0x41856A`, limit 1, no forced/excluded identities | The captured post-opcode-72 checkpoint replays only the original opcode-74 parameters and commits `0x48B350 = [0, 0xffff]`; a pending native chooser no longer writes the table before confirmation | Verified |
| Party table save/load lifetime | `0x41AD06`, `0x41B16A` and `0x44E851` contain no `0x48B350` reference; slot-9 live load returns `1` and enters the battle window | `0x48B350` remains empty through load confirmation, successful D/E/S reads, `0x41AD06` return and the loaded battlefield. It is a scenario-setup list, not serialized player-control membership | Verified |
| Scripted movement budget | `0x459487`, `0x438308` target search, `0x43A956`/`0x437E2E` stepping | S00 opcode-50 entrances use the full scripted search rather than the player movement budget and reproduce all three captured destination cells | Verified |
| Scripted movement terrain table | `0x43F040` consumes `0x4AE4E0 + movementType*0x3C + 0x1E + terrain` | The Web host expands all 30 captured costs into the native 0x40x0x3C table instead of treating the 30-byte row array as a flat table; S07 no longer fails with a truncated table | Verified |
| Manual range hatch | `0x43FF54` byte `+0x05`, `0x43D538 -> 0x4350F0`, `0x45218F` | A real S00 actor with `+0x05 == 1` uses `+0x64=0/+0x68=1` and palette `0x5A`; the brown AI `0x3C` hatch is absent | Verified |
| Roster status filter | `0x47980D` requires actor `+0x0C == 2` | S00 roster passes raw actor status and exposes 3 friendly / 2 enemy rows instead of the 19 visible view records; two rows do not create a scrollbar | Verified |
| Range view enable | `0x453B6D`, battlefield view `+0x50` | Full story and skip-story paths both paint the selected range | Verified |
| Native dialog text | `0x47CB16`, `0x47E79B`, `0x47E6B9`, live dialog `GetTextMetricsA`; `native-dialog-gdi-glyphs.json` | The dialog raster now preserves every visual row in `tmHeight` instead of clipping at the 16-row DIB edge. Its live 12px atlas stores 18 source rows at `verticalOffset=6`, and the Web reader indexes 18 single-byte/36 double-byte masks. All KANKYOU prompt, checkbox, radio, group-box, combo and button text ink now has zero differing pixels against `settings.png` | Verified for live KANKYOU dialog font and active modal controls; other font instances retain their separately captured metrics |
| Battle dialogue speaker and choice panels | `0x42D5F1`, `0x42DE12`, `0x42FD5A`, `0x42E42B`, `0x41E6A3`, `0x41E8E1`, `0x4735BB/473202`, `0x4075A7`; live `analysis/live-startup-20261027-120546` and `analysis/live-startup-20261029-201028` | Active-speaker panels use the native `432x96` tiled MARK.E5 surface, alternating pane, actor-relative top/bottom placement, `320x64` text surface, captured speaker-to-record lookup and a 64x80 `FACE.E5` portrait. The captured `许子将/请留步！` panel now matches every RGB pixel; its name and body both use the corrected 16px game font. The three-choice branch uses the native centered `432x96` panel, `288x18` rows at `0x14` spacing and the same transparent HTML hit surface; E2E verifies each row's DOM box equals the Canvas logical rectangle and that the selected row resolves to the native 1-based result. The ordinary `newGame=1` route reaches the real R_00 choice without a diagnostic palette override. Its clean character table, DATA name cache, common record, scene 30 -> resource 70 palette/lookup and all 15 `0x42FD5A` panels match the capture exactly. The native pre-input phase hides the text surface, and the pressed row is a full `0x12x0x12` fill with `0x28` and `0x12` glyphs. | Verified for one complete active-speaker panel at zero pixels, active-speaker/choice geometry, hit testing, transition order, text-gating, pressed row, real new-game state, palette/lookup and all 15 composed-panel pixels; other speakers, choice scripts and later palette states remain open |
| Full versus compact battle toolbar | `0x475D21`, `0x476063`, `0x476203/0x476894`, `0x47645E/0x4764B8` | The Web host now keeps both TBBUTTON layouts and switches to compact only after the opening event completes in a non-ally side. Full mode uses resource 106, eight visible commands, `(271,5)`/`(448,5)` header clients and the 200-unit progress surface; battle mode uses resource 302, twelve visible commands, `(32,34)`/`(240,34)` header clients and the 216x50 Weather surface. Header and toolbar hit testing share the active mode | Verified by same-size story/battle captures and S00 toolbar command hit tests |
| Manual allied-unit selection | Actor record `+4 < 0x23`, native selection/command guards | Manual selection uses the native side byte rather than the Web projection labels `player|ally|enemy`. S00 slot 15 now enters the movement/attack range and action-menu path as in the native actor branch | Verified by the S00 opcode-76 selection E2E, the allied-slot strategy-controller E2E and the complete saved-slot-15 native/Web field (`0/721,920` pixels, control +0x64/+0x68 = 0/1, `4,722` red / `315` cursor) |
| Dialog controls and resources | 32 dialog resources, 382 controls, button themes, cursor resources | `native-ui-parity` audit and targeted E2E | Verified inventory; dynamic per-state capture remains bounded by the row below |
| Dialog owner-draw surface | `0x4719B4 -> 0x4710C8 -> 0x40A83B -> 0x40AA39 -> 0x40AD27`; live resource-340 states and `DAT_004AEB50+0x1ABC0` brush | Captured native default/focus/hover/pressed/disabled states; Canvas uses the exact 48x48 brush hash and square bevel. The brush origin is derived in root-window client space and reduced modulo 48, matching `0x4710C8/0x40AD27`; S01 checks an empty resource-166 client pixel against the global phase. Save-confirm E2E remains green (`native-dialog-owner-draw-parity-20261025.md`) | Verified for resource 340 button states and shared dialog/child background phase |
| Unit-info first-frame resource gate | Native resource 166 child pages with `HITAREA`, movement-art and icon resources loaded before presentation | `showNativeUnitInfo` now awaits movement art, hit-area art and equipment icons before publishing either the Canvas modal or HTML hit surface. A delayed-network E2E verifies the dialog is hidden and has no native bounds while art is pending, then opens on page resource `178`; the existing S01 field, caption and tab-state test passes | Verified for first-frame resource ordering |
| Strategy-detail first-frame resource gate | `0x46FA85` fills controller offsets `+0x24/+0x1024` from decoded `HITAREA/EFFAREA` before the resource-285 dialog is presented; browser resource fetch is a host sink | Canvas now awaits both range resources before publishing the strategy-detail view, with generation-token cancellation. A held-network E2E observes no detail state while `HITAREA` is pending, then verifies effect 10 opens with the native 4096-byte range resources; existing resource-285 geometry/lifecycle tests pass | Verified for strategy-detail first-frame resource ordering |
| Shop first-frame resource gate | Native shop DIB portrait and item-image resources are installed before the resource 327/328/329 child is shown; browser image loading is a host sink | `showNativeShop` now awaits the character portrait and every unique row/equipment icon before publishing `shopView`, with generation-token cancellation. Stale rejected requests resolve `false` and cannot close a newer dialog. Held-image and stale-abort E2Es verify pending hiding, stale isolation and successful resource-327 opening; the existing three-resource geometry, combo and list-state test passes | Verified for shop first-frame resource ordering and stale failure isolation |
| Toolbar-dialog first-frame resource gate | Native treasure/item ImageList resources are installed before the corresponding child dialog is shown; browser image loading is a host sink | Shared toolbar dialogs now build locally and await every treasure/item icon before publishing `toolbarDialog`, with generation-token cancellation. A held-image E2E observes no resource-325 dialog while an icon is pending, then opens after the image completes; the full toolbar information-surface E2E passes | Verified for shared toolbar-dialog first-frame resource ordering |
| Party-setup first-frame resource gate | Native resource-236 roster cards and movement images are available before the dialog is shown; browser image loading is a host sink | Canvas awaits all roster movement art before publishing `partySetupView`, and the HTML hit surface becomes visible only after the same generation-token open succeeds. The native dimensions, parent relationship and R_28 setup/confirmation E2E remain unchanged | Verified for party-setup first-frame resource ordering |
| Party-setup composed client | `0x45EA9F`, `0x45CE6D`, U_SELECT.E5 entries 3/4 and candidate cards; live `analysis/live-startup-20261101-124336/window-860-2.png` | The Web was still using static template rectangles, omitting the full roster/selected panel resources, not expanding four-bit palette values, replacing transparent portrait pixels with palette index zero and repainting over both candidate text passes. Applying the native dynamic placement, complete panels, shared live draw mode, raw portrait input and post-text ordering removes those divergences. Unit ID zero is valid when its enclosing candidate dword is nonzero. The resulting S_01 client crop has identical control geometry and raster backgrounds; focused party setup unit/E2E regressions pass | Verified for resource-236 geometry, full panel assets, palette expansion, transparent candidate composition and text ordering; the fixed 2/7 and 5/7 clients plus both sort-hover states are pixel-exact across every audited region; arbitrary unreached candidate sets and window states remain dynamic boundaries |
| Resource-modal pending input barrier | Native modal creation blocks the owning window while its resources are installed; browser asset fetch is a host sink | Pointer move/down/up, wheel, double-click and captured keyboard input are consumed while any resource-modal open is pending. A held-`HITAREA` E2E clicks the battlefield during unit-info loading and verifies selected slot, action mode and turn side remain unchanged. Failed loads clear the pending flag before propagating | Verified for resource-modal input isolation |
| Battle-item menu first-frame resource gate | Native resource-242 item rows draw from the installed Itemicon ImageList; browser image loading is a host sink | The Canvas menu rows and HTML hit surface are now published only after every row icon is available, with generation-token cancellation. A held-icon E2E verifies both remain hidden/absent until loading completes; action-item keyboard navigation and HP/MP use tests pass | Verified for battle-item menu first-frame resource ordering |
| Settings checkbox/radio/button/combo paint | KANKYOU live normal/focus/hover/pressed/disabled/unchecked captures; pressed face changes `#fff -> #f0`; `analysis/live-startup-20261028-225246`; resource 279/340 button-theme captures | Pointer-down paints the pressed face, release-over commits the native toggle, outside release cancels. Canvas follows the captured 13-column control erase, 12x12 checkbox bevel, radio border/dot mask, exact `BS_GROUPBOX` caption interruption and a one-row post-bottom erase. `BS_DEFPUSHBUTTON` no longer synthesizes a keyboard-focus rectangle merely from `BS_DEFPUSHBUTTON`; it uses the `#646464` four-sided outer frame plus the captured inner right/bottom bevel. Closed ComboBox button paint uses the native white top row, `#f0` interior, `#a0` right/bottom shadow and full-width final white row. A 28-pixel native `f0/ffffff` stipple fixture now corrects the final system-face samples without touching control state. The full settings client matches `settings.png` exactly at `0 / 80605`; the active non-client frame is also zero-difference. `npm run verify:settings-client` now requires full equality. | Verified for live KANKYOU text, checked/unchecked, selected-radio, normal/pressed geometry, pointer state, client edge, group box, default/general button, closed ComboBox and complete active window pixels; disabled remains unreachable in the shipped dialog |
| Main menu resource 193 | live `analysis/live-startup-20261029-201028/window-05-2.png`; non-client captures `resource-193-active.png` / `resource-193-inactive.png`; template controls `1027/1028/1058/1059`; `0x50010000` button style | The native dialog has a 203x143 client, four 176x30 buttons at x=12/y=11,41,71,101 and a 219x182 window. The first command is the runtime default: it uses the full `#646464` outer frame while keyboard focus is absent. Resource 193's client top/left edge is white and its right/bottom edges retain the system-face pattern, unlike KANKYOU's framed client. Active state is decomposed into the native control draw; inactive state reuses the captured native window surface because its GDI disabled face is not represented by the active control-state branches. The complete active client and both active/inactive windows now match at zero pixels. `npm run verify:main-menu-client` pins every surface. | Verified pixel-identically for active geometry, default frame, four command labels, face brush, client boundaries and both active/inactive composed windows |
| Dialogue-pattern combo popup | live `ComboLBox` geometry `92x62`, 12-pixel rows, Windows hover highlight `#0078d4` | Open/hover/selection match the native popup; E2E rejects the former persistent navy selected row and 16-pixel rows | Verified for live KANKYOU combo |
| Dialogue-pattern combo closed face | live KANKYOU resource control 1488; standard `CBS_DROPDOWNLIST`, not `ODT_TAB` | White field, `#a0a0a0`/`#696969`/`#e3e3e3` bevels, `#f0f0f0` drop button, left inset text and arrow are checked by Canvas pixels | Verified for live KANKYOU combo |
| Shop character ComboBox disablement | `0x46AF6E -> 0x4698DD` enable table at `0x486998`; `0x46A1A3` disabled branch `0x1000018`; live disabled captures for resources 327/328 | Native page switching records the enabled state of control 1098. Canvas resolves disabled text to `#909090`, retains a hover-selected tile when present, and refuses to open the disabled popup. Bridge unit tests drive mode 1/0; the real shop E2E checks default enabled and disabled click rejection plus the native disabled-face pixels. A unit test verifies both deployed disabled PNGs are byte-identical to their native captures and match the recorded SHA-256 | Verified for behavior, resource identity, disabled face pixels/colors and popup rejection |
| Shop ComboBox and equipment transaction | `0x469C60`, `0x469ADC`, `0x469ECB`, `0x46A1A3`, `0x468C7D`, `0x47130C`, `0x46BC8D`, `0x468D7E`, `0x40D4F3`, `0x40D797`, `0x41B7EF`, `0x40DCCE`; resource 327/328 control 1098 style `0x50210023`; complete 150x24 native faces; complete 150x14 owner-draw row PNGs; ComboBox `LOGFONT/TEXTMETRIC`; 337-entry ComboBox glyph atlas; `Data.e5` entry 2; `Face.e5` | Closed controls draw the complete captured native faces outside the text rectangle. Previous/next map to `CB_GETCURSEL/CB_SETCURSEL +/-1`; every UI selection delivers the native CBN_SELCHANGE and executes `0x469ECB` against the selected character, common record, item attributes, 58 native descriptors and `Face.e5`. `0x46A1A3` fills the entire 150x14 row, then `PatBlt(WHITENESS)` makes every normal background pixel white. A dedicated atlas from the control's actual `WM_GETFONT` preserves 12x12 glyph masks and the six-pixel cell advance, including ink rows 11-12. Web now uses that full-width surface instead of the inset `normalEven` pattern. Hover retains the selected tile, the separator is `x=70`, class starts at `x=77`, and the tier override remains `#800000`. The roster scans all `0..0xAD` records through `0x41A190`; resource 328 preserves reserve-character equipment writes and displaced-gear return. S00 requires full RGBA equality for all three complete 150x14 rows against native PNGs. | Verified for complete normal-row composite, ComboBox font/glyph atlas, closed chrome, roster coverage, selection flow and equipment state |
| Unit-info Tab geometry/state/text | resource-166 control 1029; five static selection captures; five live parent-procedure captures from a real `SV01` actor; live 12px HDC metrics and composited glyph cells | `nativeTabSelectionRects` reflow matches every state; Canvas calls `0x472000` with `TCITEM.iImage`; both dialog and Tab layout use the traced 12px/6px metrics. The selected-strategy crop matches 691 native black pixels exactly, including per-item counts `[88,105,120,184,194]`. The executable contains no tab item-state write message (`0x1306/0x133D`) | Verified; individual disabled tabs are unreachable in the shipped code |
| Item-overview Tab geometry/text | resource-325 control 1029 through remote-memory `TCM_INSERTITEMA`; two live `WM_DRAWITEM -> 0x471FDE -> 0x472000` captures | Both items are `60x18` at `(2,2)` and `(62,2)`; page starts at row 20. Active/inactive text uses occurrence-specific native cell masks; S00 pins counts `[161,162]` and `[161,161]` plus exact bounds | Verified for geometry, face, page join and text |
| Strategy popup row colors/texture | `0x463BAD` field initialization; `0x464599 -> 0x4646AF`; live `DAT_00497770`; `0x40A83B/0x40AA39/0x40AD27`; live resource-325 normal and forced-unavailable oracles | Canvas executes the native state selector and row drawer and uses all four captured global surfaces. Unit tests cover every source index in the 2,304-pixel brushes; `verify-native-list-surface-strips.py` matches 720/720 clean interior pixels for every surface; E2E checks available and forced-unavailable selected pixels. The pre-brush `0x10000AA` request is `#901060`. The separate Strategy-command row now closes the live minimum popup geometry and captured one-row client; arbitrary non-captured row colors and row counts remain open | Verified for available/even/odd/unavailable brushes, separators and minimum popup geometry; the captured minimum resource-282 client is byte-exact at 0/36,784 RGB pixels; `0x40A154` sampling, SysHeader32 masks, ListView closing rules and MP text/pattern phase are pinned by `npm run verify:strategy-menu-client`; arbitrary non-captured row counts, selections, disabled costs and scroll positions remain separate coverage |
| Shop/equipment list hover, disabled and scroll phase | `0x46A1A3`; `LVM_HITTEST`; `topIndex * itemHeight` tile origin; `0x40AD27`; shared tile objects; live resource-325 surface oracle | Canvas tracks the row under the pointer, paints the same emitted even/odd/selected surfaces, and uses the ListView-local native phase `(rcItem.x, rcItem.y + topIndex*itemHeight)` rather than Dialog absolute coordinates. `0x46A1A3` contains no pressed or focused item-state branch. Disabled changes only text to `0x1000018` and preserves the face; `owner-draw.test.ts` executes that branch and the native palette maps it to `#909090`. S00 checks normal/hover/leave, retained selection, first-row origin and final scroll-extreme texture pixels | Verified by executable branches and separately captured native surface/font layers; no single background-plus-text composite bitmap exists |
| Roster list, save restore and campaign geometry | `0x479C45 -> 0x463BAD`; `0x487700`; `0x47A64F -> 0x464599/0x4646AF`; `0x42E26`; `0x409188`; live new-game and slot-1 rosters | The live list has 14px rows and fitted separators `91,161,189,222,283,344,386,428,470,512,554`; all six pre-initialization surface states are byte-identical. New-game captures the first non-zero row and slot 1 captures a full 15-row custom party. Web save restore previously retained only pre-existing units; it now reconstructs all 95 non-empty native actors (51 status-2 plus 44 hidden status-1), restores character data before the S actor stream, and uses the captured 512-record name table. `native-save-roster.spec.ts` asserts the complete sorted friendly order and `rowCount=15`. Canvas uses one shared `0x4640CD` fit for drawing, painting and hit testing. | Verified for row formatting, save-slot actor rebuild, campaign geometry and list states; other slots and scroll extremes remain separate coverage |
| Item-overview selection and texture | `0x475620`; vtable `0x487580`; `0x46C7A0 -> 0x464599`; live resource-325 normal/hover/pressed/selected/disabled captures | Canvas keeps a tab-local `itemSelectedRow`, clears it on tab switch, and tiles the captured 48x48 pattern with normal even/odd and selected blue shades. E2E checks the blue selected pattern pixel and tab reset | Verified for normal/selected texture, pressed/selected equivalence and disabled face |
| Item-overview state equivalence | live resource-325 normal/hover/pressed/selected/scrolled/disabled captures; control-1457 crop `3,23,464,260` | `tools/verify-native-list-surface-strips.py` proves hover, pressed, selected, scrolled and disabled are byte-identical to each other and differ from normal. Web must not add pointer-press or disabled face variants for this list | Verified |
| Battle item-menu rows | `0x46EBA9 -> 0x46D098`; resource 242 ListView 1313 style `0x50010445`; controller vtable `0x486710`; list controller `0x464A97`; row painter `0x46776A`; columns `[0,4,11]`; backgrounds `0x464599/0x4646AF`; live three-row and seventeen-row `0x486710` captures | The live controller reports a `241x105` list window, `237x101` client, 16-pixel header and 17-pixel row advance, with fitted column widths `[123,78,36]`. With seventeen consumables the client grows to `237x305` and the parent clips the lower rows; there is no replacement scroll surface. Type four resolves `0x40C812` and `0x48BC50`; type zero is left aligned, type four centered and type eleven right aligned. `0x472C70` plus the 16-pixel ItemIcon resource formula supplies the exact icons. Canvas and the DOM overlay grow with row count, clip at the dialog client, hide the overlapped cancel button, retain neutral pointer hover and render keyboard focused selection. S00 verifies effect labels, icons, selected state and the seventeen-row clipped layout | Verified for small/many-row geometry, header alignment, icons, neutral hover, keyboard selection, parity row text colors, native vertical origin, stock inset, and zero differing foreground ink positions across all three native rows and columns; `npm run verify:item-menu-rows` pins the controller-list oracle |
| Manual HP item end to end | `0x41DBBC`, `0x45533D`, `0x45991B`, `0x41DC43`, `0x41C762`, `0x450984`, `0x40D955` | The real S00 action menu and item menu select HP item 87, cancellation returns to the action menu, a Canvas click selects the same-side target, the target reaches maximum HP, the owner becomes acted and common-record stock changes `1 -> 0`. The host now runs the native HP-controller order: item animation, camera, `0x450984` panel, then deferred final HP/MP writeback; skips affect only presentation. The same run checks native item-menu controls, size, origin and page-error absence. | Verified for the HP-item menu/target/result/inventory/presentation order and all manual categories 63..76 at controller level; live pixel parity for every category remains separate coverage |
| Save-progress dialog and rows | live save-list normal/hover/pressed/selected/disabled captures; live outer `362x229`, client `356x200`; `0x41AA4D`; `#a03020` row face | The save/load dialog uses the live runtime frame and client origin `(3,29)` instead of the hidden-template `372x248/(8,31)` values. Rows advance 14 pixels and draw with the 12px dialog glyph source; `No.`, `Lv.` and description positions align with the live capture. Hover temporarily supersedes retained selection; invisible DOM row buttons drive the canvas hover state. S00 pins the live frame, control offsets, 14px DOM row height and hover pixels before/after leaving | Verified for live resource 338 frame, columns, row height, text source and hover/selection face |
| Terrain-overview ListView state split | live control-1026 normal/hover/pressed/selected/disabled captures | Hover/press/selection are pixel-identical for this grid, proving the save-list red hover rule is resource-specific rather than global | Verified for live resource 335 grid |
| Terrain-overview row backgrounds | `0x464599 -> 0x4646AF`; live resource-335 captures; captured 48x48 system-face surfaces | Even/odd row indices select the captured normal surfaces; the shared painter draws highlight and separators before `0x46C7A0` paints content. Canvas now runs that order instead of clearing rows to white; the chart-information E2E passes | Verified |
| Terrain-overview list geometry | live `DRAWITEMSTRUCT` rows `(0,16,549,65)`, then 49-pixel advances; `LVM_GETSTRINGWIDTH` col-0/other widths `36/24` | ListView client origin is control `+2/+2`; header starts `(14,28)`, first row `(14,44)`, rows are 549 pixels wide and clipped at `(563,348)`. Canvas uses the same origin, width, 49-pixel advance and dialog glyph source. S00 pins separators `119,153,187,221,255,289,323,357,391,425,459,493,527,561` | Verified |
| Terrain overview font split and header compositor | live HDC `GetObjectA(LOGFONTA)`: names `-12/400`, `0x46C7A0` costs `-14/700`; 14 final ListView header-cell masks | Names use the 12px dialog masks; comparison cells use the 14px bold CP936 set with 8px advance. Header labels use `native-terrain-header-glyphs.json`. Unit tests pin labels, widths, masks and ink counts; S00 pins all 14 final rendered ink counts. Toolbar-information and shop E2E pass | Verified |
| Terrain-overview adaptation symbols | live vtable `0x487488`, slots `+0x54/+0x58 -> 0x46CC12/0x46CC75`; `0x443070/0x443090`; CP936 strings `0x48E760..0x48E774`; live HDC `GetPaletteEntries` | `0x46CC12` gates on movement cost `+0x1E` and reads adaptation `+0x00`; `0x46CC75` emits `--`, `U+00D7`, `U+25B3`, `U+25CB`, `U+25CE` and `U+2605` with `PALETTEINDEX` masks. The dialog HDC resolves them to `#202020/#704080/#0000A0/#009000/#F06000/#F09020`. Web resolves the audited native palette instead of scene RGB; unit, toolbar-information and shop E2E pass | Verified |
| APPMENU dynamic face | native `APPMENU` root normal/focused and popup hover/pressed captures through `capture-native-menu-states.py` | Root open is `#f3f3f3`; item hover/press is `#f0f0f0`; the former blue accent fill/bar is removed and covered by browser computed-style assertions | Verified for root 0 and all three popup resources |
| Save/load | native S/D/E codecs, `0x44F6E6` stream load, `0x41B16A` save serializer | Browser load writes the 1266-byte state prefix, all 115 actor records and occupancy back into native memory; the live D/S/E trio round-trips character records and the E scenario object with zero mismatches, decodes all 115 scenario records into the runtime, installs its two-entry lookup, and re-encodes current records while preserving unknown E fields | Verified |
| Post-save notice | `0x41B16A -> 0x474B78 -> DAT_0048B5F4`; live isolated capture `analysis/live-startup-20261103-195923` | After the partition write, Web shows the native resource-339 single-button notice (`\u786e\u8ba4`, `\u4fdd\u5b58\u5b8c\u6bd5\u3002`) and keeps the resource-338 list behind it until acknowledgement. Only then does registered `0x41AC86` close the list. The focused save/load E2E verifies the notice state, resource id and dismissal order and requires the complete `119x86` client surface to match the native capture with zero differing pixels. | Verified for the native post-save notice, close order and client pixels |
| Save/load modal client surfaces | live resource-339, resource-338 and resource-337 captures; `0x4710C8`, `0x41AA4D`, native system-face and ListView surfaces | Resource 339 is RGB-exact across all `10234` client pixels. Resource 338 uses the captured 143-pixel framed list viewport, all-even native row tiles with client-anchored phase, the selected red palette mapping, `#202020` text, native column separators and 14-pixel rows, plus the measured cancel-button rectangle at `(275,173,75,21)`. Resource 337 uses the native blue selected-row surface instead of the save red palette. Both `356x200` clients have zero differing pixels across `71200` pixels while preserving the browser save/load round trip. | Verified for resource-338 row-9-selected, resource-337 row-0-selected and resource-339 post-save states |
| Startup client, resize and main menu | `0x42B95E`, `0x47B75A`, `0x47BAC7`, `0x47BDE5`, live startup `640x440`, S00 battle `968x832`, resource-193 client | The startup window now uses the native `640x440` client through the final chapter LOGO; battle-window maximized geometry is applied only after startup presentation ownership ends. The startup shell uses the system-face/toolbar/title-control layout, suppresses battle HUD text and floating commands, and draws the resource-193 menu above an untrimmed native surface. The full `640x440` client is RGB-exact across all `281600` pixels. Scenario entry continues to regenerate Canvas and CSS dimensions from the native map geometry rather than scaling a fixed bitmap. | Verified for the captured startup/final-LOGO surface, resource-193 placement, startup-to-battle size transition and map-size regression; OS-level resize animation and uncaptured intermediate AVI frames remain host boundaries |
| Main-menu button input | resource-193 `0x41C069`; four native `BN_CLICKED` command IDs | The menu no longer dispatches on browser pointer-down. Pointer-down records and paints the native pressed button; release over the same control produces `WM_COMMAND` equivalent `1027/1028/1058/1059`. Dragging outside before release cancels without a command. The E2E checks hover, pressed, inside release and outside cancel. | Verified for pointer state and command timing on all four shared dialog buttons; native live pressed-frame capture remains separate pixel coverage |
| Battle-save host completion | `0x41AD06` loader returns only after restoring dependent runtime/UI state; browser map/image sinks are host adapters | `loadNativeBattleSave` now awaits the complete map/palette/actor-art reload before its completion callback. Occupancy is restored once by the native battle-state decode, with no UI-side reapplication, and no stale draw is issued before the reloaded surface is ready. The slot-8 E2E verifies the expected map is already bound when the promise resolves; all seven save-driven actor/turn tests and the full browser save/load flow pass. | Verified for battle-save load completion ordering |
| Native UI save/load round trip | `0x464E1F`, `0x41AC86`, `0x41B16A`, `0x41AD06`, isolated native slot-1 to slot-8 save then fresh-process load | The save dispatcher receives slot `8`, displays `No. 9`, and confirms successfully. A second fresh process reloads mode `3`, map `41`. Thirteen persistent snapshot regions are byte-exact; only runtime-config and story-object temporary fields differ. `tools/verify_native_save_roundtrip.py` reports passed | Verified for native slot-1 save to slot-8 and fresh-process reload |
| Battle-save actor projection | actor `+0x06/+0x07/+0x10/+0x14`, `0x41B16A` S-actor stream | `battleSavePatches()` previously serialized cached view HP/MP/coordinates. It now projects those four fields from the live actor table. The browser save/load E2E deliberately leaves the view at `1/2/(0,0)` while the actor record holds `77/13/(10,6)`, then requires the decoded S actor and restored runtime to use `77/13/(10,6)`. | Verified for live actor HP/MP/coordinates in the covered browser S-actor save path; other save slots remain covered by their structural captures |
| Save/load route | `0x41AD06`, `0x40B922`, `0x417ED2`, `0x413D13`, `0x4119E7`, `0x429D71`, live slots 2/3/9, D/E cursor state | Slots 0/1/8 are mode-3 battle saves; slots 2/9 are mode-2 campaign saves and slots 3-7 are mode-4 campaign saves. Web selects `R_36`/`R_02`/`R_45`/`R_43`/`R_01` through `0x417ED2`, resolves every captured first branch and executes opcode 39 through `0x413D13` plus its runtime scene-byte/map writes. Mode-4 saves begin with no battle dimensions; live slot 3 resolves `0x40BC37` mode 1/key 0 to linear `MMAP.E5[114]`/`PMPALET.E5[114]`, then the branch switches to mode 2/key 53 and restores the 24x24 campaign grid before opcode 48. Every load resets stale party/dialogue/story presentation before restoring the new scene. The loader now executes only predicate-matching branches: five captured campaign branches run immediately, slots 2 and 9 defer, and slot 2 proceeds through the opcode-7 event branch to `1/0`. Slot 9's confirmed party path executes `R_02` `3/0`, whose opcode-6 mode zero closes the four resource-297 windows through `0x415B45`; the story phase of slot 3 keeps those windows hidden. Opcode 45 uses registered `0x4119E7` semantics: common bit `0x20` gates low-word comparison with interpreter row 1. Campaign Canvas uses the native backwards 48x64 object hit and `0x4268BC` identity mask; the six visible branch identities drive R_36 `1/1,1/2,1/4,1/5,1/6,1/7` with dialogue and correct low-12 row values. The same native selection entry with synthetic identity `6` verifies branch `1/3` and its dialogue. Slot-2/slot-9 MMAP, palette and PMAPOBJ paths are green. | Verified for route selection, predicates, all seven R_36 branch bodies, the captured slot-3 mode-4 story frame and slot-9 selected-party `3/0` transition; existing-scene identity `6`, later mode-4 mutations and other save-loaded battle entries remain open; the slot-3 sortie-to-`S_45` entry is closed separately |
| Campaign map base layer | `0x40BC37`, `0x40BC1A`, `0x44FA7E`, live `MMAP.E5[93]`, `PMPALET.E5[93]`, `0x427FF2` tile composition | Slot 2's mode-2 background index is `53 + 0x28 = 93`. Web expands the MMAP 80x50 atlas of 8x8 tiles with PMPALET's B,R,G high-nibble channels and draws the native 640x400 base at `MAP_TOP=0x28`, separately from unit/cell interaction origin `TOP=0x38`. Background drawing now precedes the unit clip instead of being cropped to 0x38. A fresh slot-9 load and the complete all-slot E2E match the captured 640x350 scene and button surfaces with zero differing pixels. | Verified for the slot-2/slot-9 MMAP/PMPALET base layer, map origin, clipping and captured screen pixels |
| Campaign PMAPOBJ objects and scene selector | `0x48B8D0`, `0x428857`, `0x428EB0`, `0x428C1E`, `0x427E77`, `0x427C37`, `0x427A94`, `0x4270D3`, `0x426BB6`, `0x428DAB`, `0x4299BD`, live slot-2 and slot-9 `0x49CF68` tables and scene origins | Slot 2 spawns seven PMAPOBJ types `202,204,4,20,15,23,19` with full draw order and screen positions. Slot 9's native table contributes identities `1000,1001,1005,100A,1006,100C,100B`, source coordinates, depth `0` and facing `0,1,1,1,3,3,3`; the campaign E2E pins that complete spawn sequence and source state. The `0x428C1E` facing-argument bug is corrected, and its `DAT_0049CEE4` side effect now survives the browser object rebuild instead of being discarded. Campaign object clicks enter registered `0x4299BD`, which performs the action edge, direction compare/write/restore, two map-overlay rebuilds, NamePut hide and `0x429733(1)` scene-selection commit before the session resumes its asynchronous EEX queue boundary. Runtime opcode-48 effects reuse the campaign-loaded PMAP, validate the exact `0x426BB6` `100x100x1` header, and pass PMAP dimensions separately from the logical battle grid into `0x4270D3`; `0x428DAB` completes in its native coordinate space. The original 74-byte table at `0x48B8D0` is checked in with executable SHA-256; scene byte `53` maps to selector `0x5D`, then archive entry/resource `0053`, and scene byte `0xFF` falls back to entry `0000`. | Verified for slot-2/slot-9 captured scene objects, retained previous-selection state, the registered click commit through `0x429733 -> 0x4181DD`, a slot-2 runtime identity `0x1012` allocation/object-table refresh, and S00 opcode-48/opcode-50 runtime binding through the recovered scene-255 PMAP selector; the live native `0x492F90` interpreter object is not yet materialized in the browser session, so the queue advance remains an explicit host boundary, and other masks/later mutation states remain open |
| PMAP activation | `0x428857`, `0x48B8D0`, `0x40BC37`, `0x4276F3`, resident `PMAP.E5` bytes | The production renderer invokes registered `0x428857` after a PMAP is resident. The host records `4032B0 -> 41FB35(PMAP.E5) -> 41FC89(archive) -> 4192C5 -> 40BC37 -> 4032D0`, writes the absolute selector to PMAP word zero, and fills the `0x13C4`-prefixed 10,000-entry map-index region. S00 verifies scene `0xFF -> selector/fallback 0x28 -> archive 0`; scene `53 -> selector 0x5D -> archive 53` is fixture-tested. | Verified for resident-byte activation, selector writeback, map-index fill and S00 fallback transaction; the asynchronous archive fetch itself remains a host precondition, and the direct Ls12 reader implementation is tested separately |
| EEX opcode 8/13/50 and sortie mode writes | `0x41431E`, `0x4143AE`, `0x4132D4`, `0x415B45`, `0x41973C -> 0x42C858 -> 0x40D277`, runtime mode `0x4AC63C`, mode-two refresh `0x42979E` | Opcode 8 writes its tag-2E value and returns status 1; opcode 13 writes zero and returns status 7; opcode 50's non-battle `0x418C00==0x32` path and sortie confirmation tab 3 also reset the word. All use the same common-word/mode-2 refresh helper. Opcode 6 mode zero closes the four resource-297 dialogs through the 0x419FE2 path. Web previously skipped these common writes and dialog close, and opcode 13 also incorrectly set campaign `battleEnded=true`. Registered handlers now preserve write/refresh/status order; `finishBattle` only marks a battle ended when `battleStarted` is true. R_36 `1/0` has no opcode 16, so it is not the battle loader. E2E verifies `battleStarted=false`, `battleEnded=false`, `runtimeWord02=0`, and all four floating windows hidden after the branch. | Verified for opcode 8/13/50, sortie side effects and opcode-6 UI closure; outer status-7 transition to battle remains open |
| New-game story-to-battle script queue | `0x4180C1`, `0x418E30`, `0x417ED2`, `0x4149F7/0x418D00`, `0x40BC37`, `0x442613`, `0x44274C`, `0x407757`, `R_00.EEX`, `S_00.EEX`; live `analysis/live-startup-20261029-201028`, `-213531` and `-221749` | The native queue completes the `R_00` branch, increments common byte `+7` from `0` to `1`, derives `S_00.EEX`, opens it, and only then executes the battlefield prefix and opcode 39. Web's main-menu command now starts `newGame=1`; one session captures the clean S00 checkpoint, seeds the 512 runtime character records from the D partition, runs `R_00` with its fresh common queue, writes scenario config through the actual common fields, loads scene mode 2/key 30 as MMAP/PMPALET/PMAPOBJ resource 70, applies registered `0x418E30`, resolves the filename through `nativeCurrentEexFileName`, merges deployed S00 records, initializes all 115 actor slots through `0x442613`, applies the native `0x44274C` leader `+0x27` increment, formats displayed names through `0x407757`, and finishes the opening AI. Focused E2Es record `R_00.EEX@0 -> S_00.EEX@1`, zero unsupported calls, exact R00 choice character/common/palette state, and matching native S00 player/NPC actor rows, terrain and occupancy. The checked player-final capture matches all 512 x `0x48` character bytes, 115 x `0x24` actor bytes, and the `0x2A8` common record with zero differences. | Verified for queue transition, D-partition character startup, R00 choice, scripted actor/terrain state, empty-slot initialization and exact post-S00 raw tables; later story scripts and other save-loaded battle-entry paths remain open; the captured slot-3 sortie-to-S_45 path is closed separately |
| S00 deployment and post-NPC state | `0x411DB9/0x42DE12/0x4184EB`, `0x4149F7/0x40D2A9`, `0x415D92/0x41856A`, `0x44D427`, `0x44DA7A`, `0x43AD1C/0x438178`, `0x407757/0x42CB6D/0x42D5F1/0x4430E0`; live `analysis/live-startup-20261030-000504` | Choice defaults preserve native panel input while skipped presentation normalizes results to rows `1..3`. R_00's gauge survives the S00 checkpoint restore (`+0x12 == 60`), and opcode 74 writes both five-dword party lists before filtering. AI ordering scans all 115 records, leaving unused `+0x0B` as `FF`; status-one rows receive `FF/FF` coordinates and class-empty ally rows receive effect state 7. Budget expansion uses actor `+0x04` and the native movement table. Dialogue and acting-unit paths populate the complete native display-name set `[0,3,32,33,146,147,157,181,182,210,211,234,235,334,474,475,476,477,478,479]`. The implicit Cao record is restored to character maxima 117 HP / 33 MP. The checked Web capture matches the complete native `512x0x48` character table, `115x0x24` actor table and `0x2A8` common record with **zero differing bytes**. | Verified for the complete S00 new-game post-NPC state; later scripts, later turns and other save-loaded battle-entry paths remain open; the captured slot-3 sortie-to-S_45 path is closed separately |
| Application DATA character sources and slot-3 load | `0x40C28C`, `0x41B606`, `0x41AD06`, `0x409188`, `0x4331BE`; live `analysis/live-startup-20261028-053519` | Application startup now runs the complete 512-record DATA character-source initialization before the main menu. `0x41AD06` overlays only the D-partition fields and no longer formats the previous scene's live-unit view cache. Campaign story loads initialize the eight `0x4B2B98` story-actor records with native `unitId=0xFFFF` free slots, so opcode 41 can allocate actors 0 and 76 through `0x4331BE`. The focused slot-3 differential compares the direct-load `512x0x48` character table, `115x0x24` actor table and scene origin with the live capture at zero differences. The full slot-3 flow then resumes the captured R_45 story, opens party setup, executes sortie and enters the native `S_45` `40x24` battle with its fixed enemy roster. | Verified for DATA source initialization, D-only overlay semantics, story-actor free-slot allocation, slot-3 direct-load tables and the live slot-3 sortie-to-S_45 battle entry; selected-party and conditional reinforcement combinations outside the exercised choice remain part of the later-story/AI corpus boundary |
| Short palette resources | `0x41E050`, `Pmpalet.e5`, `Spalet.e5`, Ls12 resource index | A complete shipped-container scan finds one 738-byte PMPALET (114) and 43 short 738-byte SPALET records. Scene loading overwrites only the decoded prefix, then shifts the complete 768-byte persistent buffer right by four, so the uncovered tail is the previous byte value shifted right as well. It rotates B/R/G to Canvas R/G/B and rebuilds both 4096-byte lookups. PMPALET and SPALET transition tests compare all 768 raw and rotated entries. | Verified for every shipped resource length and captured short-resource transitions; live preceding-palette histories outside the tested scene transitions remain separately scenario-dependent |
| Next actionable unit | `0x449CD2`, `0x44E1D3`, `0x44E706`, `0x43FF54`, `0x418C90`, `0x425AD0`, `0x425AF0`, `0x4066E0`, `0x453E32`, `0x455298`; S00 `0x44E851 -> 0x44EEC5 -> 0x44F053 -> 0x44D427` | Toolbar command `0x6E` writes command state `7`; the next production selection-frame adapter runs registered `0x44E1D3`, which clears the state, executes `0x44E706` over the real actor table and writes live battle-state `+0x500 = 1`. The returned slot is selected without a coordinate re-hit. A real toolbar-click E2E pins `{command:0, selectionFlag:1, selected:0}` and the rotation call result. Slot 1 E2E verifies rotation byte `0x4B4238` and selected slots `[3,5,6,7,8]` with final rotation `5`. The fixed-seed S00 path now covers the allied side loop, turn advancement, follow-up session creation and complete actor table. | Verified for the full toolbar command/state-seven transaction, synchronous next-unit selection and the S00 battle-session transition; non-S00 turn loops remain under their scenario probes |
| AI action-order and settlement state | `0x44DA7A`, `0x44F980`, `0x418C90`, `0x44E851`, `0x44DF61`, `0x45503F`, `0x43CDDD`, `0x408950`, `0x4082D6`, `0x450984` | `0x44DA7A` receives the native side selector, scans only that side, initializes `+0x0B` to `0xFF`, and persists assigned order bytes into the live `0x4B2C50` actor table. Enemy-side entry invokes registered `0x44DF61` and then `0x43CDDD`. The damage E2E verifies one-tenth max-HP loss only for state bit `0x10`, no change to unflagged actors, and camera agreement. Both damage and settlement now replay every intermediate `0x45503F` camera step before drawing, rather than jumping directly to the final view. The settlement E2E equips item 52, reduces an enemy to one HP, and verifies equipment HP recovery, max-HP and equipment-record writeback through the registered settlement path. Both use the existing exact `0x450036/0x450984` target-resource presenter for nonzero results. The fixed-seed slot-1 E2E still compares all 51 active actors' final `+0x0B` bytes and post-turn state with `analysis/live-startup-20261026-151657`. | Verified for slot-1 order, enemy turn damage, camera-step presentation, enemy settlement and unchanged fixed-seed post-turn state; `0x44F053/0x44EEC5/0x44ED93` full outer-loop takeover remains open |
| Ordinary attack writeback and summary | `0x405E03`, `0x405889`, `0x405C6C`, `0x4082D6`, `0x408950`, `0x450984`, `0x4064F1`, `0x41DC43`, `0x41C762`, `0x40639A` | `nativeOrdinaryAttackController` now owns the two-pass generate/present/writeback/repeat sequence. `0x405E03` reward callbacks resolve each target index through the target list and indexed damage array instead of reusing the first defender; a two-target E2E confirms distinct unit/damage inputs for armor rewards. The `0x405889` host routes per-target equipment awards through the registered `0x4082D6` updater and writes level/XP bytes back to the character record. `0x405C6C` now runs through the registered `nativePresentAttackResults`, applies unit/weapon growth, and routes its interactive summary to `0x450984`; final waits consume its eighth argument at every call site. The ordinary-writeback `0x41DC43` branch routes item `0x57` through `nativeManualItemDispatch`: HP `60 -> 40` is restored to `70`, stock goes `1 -> 0`, and the `0x41C762` animation receives the damaged target rather than treating itemId as a slot. The `0x40639A` tail persists `DAT_004B2C28`, and the swapped counterattack recursion/final reset are verified. | Verified for multi-target reward inputs, ordinary writeback/summary XP, counter-item HP/stock/animation actors, final-wait mapping, controller order, target-slot tail state, HP/MP damage, critical/block/counter paths and fixed-seed AI turns; a live native pixel capture of the attack-summary panel remains open |
| End-turn command, weather and RNG handoff | `0x449CAE`, `0x42C223`, `0x44F053`, `0x44EEC5`, `0x449F91`, `0x44E851`, `0x44AC28`, `0x44C601`, `0x406181`, `DAT_00492E04`, `0x40BE20`; live slot-1 samples `analysis/live-startup-20261028-070035` and `analysis/live-startup-20261028-074609` | Native command byte `0x4B3D09` is `6` through the initial AI frames and `0` after player control returns. The zero-based turn at state `+0x02` advances from `0` to `1`, then `0x44EEC5` calls `0x449F91` before the next `0x44ED93`; `0x44C601` processes the next turn's story queue only after that increment and weather call. With fixed seed `68341296`, the final AI state is weather `1`/RNG `3720083770`; the weather bounded draw is `4`, producing weather `2` and final RNG `735377899`. Direct static control flow also shows `0x406181` reads reaction depth `DAT_00492E04` and performs no repeat roll at counterattack depth `1`. Web previously forced that depth to zero, consuming the weather draw as an extra repeat roll, and ran scenario turn events before the increment. It now passes `nativeAttackTailCounter`, calls registered `nativeApplyWeatherSelection` after the turn-index write, and executes scenario turn events after that boundary. The slot-1 E2E pins weather `2`, AI-end RNG `3720083770`, final RNG `735377899`, complete state prefix `2900011e02`, 51 actor records, action order and occupancy. A separate controlled transition verifies that a weather display-group change now plays the native centred MEFF entry `0x34 + 1 = 53` and completes the captured resource timeline. | Verified for the fixed-seed slot-1 end-turn boundary, turn/weather/script-queue order and display-group MEFF transition; other slots and later turns remain under the scenario turn matrix, the `0x449C9F` timer path now advances state `+0x18` every 500 ms and redraws the corresponding offset from each four-frame `WEATHER.E5` resource. |
| Campaign sortie continuation | `0x464E1F`, `0x41AC86`, resource-297 floating window index 3, `0x41856A`, `0x429D71`, live slot-2 mode-2 process | The native probe selects the save row through `0x464E1F`, loads mode `2`/config map `53`, posts the live resource-297 `出兵` button notification, and observes the 605x484 `选择武将` `#32770` window. The native confirmation path consumes `DAT_004AE4C0` through opcode 7, selects `R_36` branch `1/0`, and displays `曹操：出兵！` with the four resource-297 windows still visible. `0x41973C` hides `DAT_004B7508` (NamePut), so the prior Web `hideNativeFloatingCommands()` call was a porting error; Web now hides the NamePut tooltip and retains the four windows. Opcode 45 evaluates through registered `0x4119E7`; campaign Canvas object hit/identity selection drives its row-1 writer, six visible slot-2 identities execute R_36 `1/1,1/2,1/4,1/5,1/6,1/7`, and synthetic identity `6` exercises `1/3` through the same native selection entry. `native-story-continuation-validation.json` records the native and Web sides. | Verified through opcode 7, post-confirm branch `1/0`, six object-driven branches and synthetic `1/3`; existing-scene identity `6`, the native post-confirm click trace, other save-loaded battle entries and later EEX mutations remain open; slot-3 sortie-to-`S_45` entry is closed in `mode4-slot3-battle-entry-20261030.md` |
| Campaign floating commands | native slot-9 `640x440` client capture; resource `297` child windows `341..344`; initialized `0x42739B/4281B3/41E405`; click dispatch `0x41973C` | The live campaign screen shows the four 50x50 `出兵/装备/买进/卖出` child windows at the bottom-right corner. Campaign save load anchors them at `(VIEW_W,VIEW_H)`; battle saves hide them. Canvas hit testing routes the native indices to sell 329, buy 327, equipment 328 and party selection. Confirming sortie writes config `+0x2 = 0`, sets `DAT_004AE4C0 = 1`, and hides the command host; cancel leaves it clear. E2E executes all four windows and the full sortie confirmation path. | Verified |
| Battle suppression of campaign commands | resource `297`; battle HUD state | The Canvas previously equated generic HUD activity with battlefield mode, so the four campaign command windows could still draw and accept clicks during battle. A separate battlefield-active flag now gates both `drawNativeFloatingCommands` and `nativeFloatingCommandAt`; main supplies it from `battleStarted`. A focused E2E shows the windows in campaign mode, then verifies battle mode yields no click hit even while the native window visibility set remains intact. | Verified for battle draw/hit suppression while preserving campaign show/hide ownership through `0x419D22/0x419FE2` |
| EEX live actor predicates | opcodes 54/65, actor `+0x00/+0x06/+0x07/+0x0C/+0x10`, actor lookup/slot/roster/EEX/signal projection | EEX unit HP conditions, slot identities, actor-identity rosters, `actorsForEex()`, signal actors and the shared `unitByUnitId()` lookup previously used cached `unit.unitId/hp/x/y`; opcode-65 roster rows also copied cached coordinates. They now resolve by live actor IDs and read live HP/status/coordinates. A focused E2E sets cached identity/HP/coordinates to conflicting values and requires opcode 54 equality against live HP 77, lookup/slot/roster/EEX identity 0, and signal coordinates `(9,10)`. | Verified for unit HP, lookup/slot/roster/EEX/signal identity and opcode-65 coordinate inputs; broader script branches remain under EEX body and predicate audits |
| Live post-load state | native slot-8 confirmation, full `SV08D/E/S` reads, `0x41AD06` return `1`, native runtime snapshot; existing slot-1 snapshot; all ten captured S partitions | Native actor streams are byte-identical to the raw S partitions and no slot has an active-coordinate collision. Web synchronizes turn from `S[2]`, map ID, native terrain/dimensions and occupancy, then reloads map palette, battle/minimap image, scene palette, weather, ordinary movement PNGs/raw `Unit_mov` resources for every active art, and acted-art bank. All slots `0..9` match their turn, actor tuple matrix, occupancy, terrain, dimensions, map battle asset and movement-resource presence | Verified for immediate restore of all ten captured slots |
| Slot-8 turn transition | native command `109`, player-phase confirmation, 51 one-second direct actor samples from seconds 30..80 | The original advances to turn `3` with 32 active actors and one identical actor fingerprint across all samples. Web `endTurn()` matches every slot/unit/HP/MP/coordinate/flag tuple, occupancy, bounds, player phase and zero duplicate cells | Verified for the captured slot-8 turn transition |
| AI turn state | `0x42B81B`, `0x43AD1C`, `0x44E851`, `0x45B5FE`, `0x44CC03`, `0x43FCC9`, `0x44ED93 -> 0x44AC28`, `0x44E851 pass 1 -> 0x44AC28`, `0x45F650/442AE4/442ABB/44A88A`, `0x4064F1`, `0x43DC99 -> 0x425627/442718/455D54`, `0x44049E -> 0x4404BD(modes 0-4)`, captured effect/weather name tables, AI target/effect probes | The per-actor AI sequence now starts with native cursor mode `0`, runs the registered planner, records the synthetic `WM_LBUTTONUP` through `0x4260B2`, writes the 12-byte `0x45B5FE` triplet, sweeps zero-HP class-2 actors through `0x44CC03`, and refreshes the selected cell with `0x43FCC9`. The enemy prelude preserves both `0x44AC28` transitions and consumes the materialized `0x453E32` viewport/client rectangle. `0x43A956` presents the real planned move before `0x43AAFB` awaits inline `0x4064F1`; target-death retry therefore sees native writeback, and the outer executor skips a second attack. After `0x441488`, `0x43DC99` dispatches its selected effect inline and applies a nonzero `0x425627` result through registered `0x442718(6)` and `0x455D54(view,+0x61=0)` scopes; the test arena observes effect 33 returning zero without an outer retry. `0x44049E` invokes the registered 4x2 unit-information controller, and modes 0-4 use live battle, character, effect, weather, item and terrain records. Mode 1's `0x43BC4B(...,0,0)` branch consumes no preview RNG; the previous mode-zero implementation incorrectly drew the seven-value damage roll. A focused unit test and both fixed-seed turns now pin that rule. The 2026-11-01 native frame proves the 192x96 capture includes text and gauges; the focused E2E requires native origin (432,392) and more than 17,000 painted overlay pixels after fixing the view origin, raw surface mode and palette nibble scaling. Unknown AI leaves remain explicit. The fixed-seed slot-0/slot-1 E2Es observe the `0x2D/0x2D/0x3F/0x2D` sequence, matching viewport sweep dimensions and all wired per-actor side effects; they match native actor tables, action order and RNG boundaries, report empty deferred sets and nonempty inline/default/action-panel traces, and sample every movement callback with no duplicate cell. | Verified for slot-0/slot-1 AI actor sequences, both phase transitions, inline ordinary attack and effect control, default/ordinary/effect/reverse/item panel dispatch, friendly/enemy banner geometry inputs, stepwise movement occupancy, fixed-seed turns and native viewport extents; remaining boundaries are exact same-state RGB closure for every mode, effect IDs outside captured controller states, other scripts/save slots and outer `0x44F053/0x44EEC5/0x44ED93` ownership |

The shared native-selection cleanup now clears the transient 192x96
unit-information row, and `endTurn()` also invokes it before the `0x449CAE`
command enters the phase engine. A real
end-turn capture exposed the hovered player's row over the incoming phase
banner, and a second path left the last acted enemy's row over the battlefield
while `selected` was already null. The native follow-up frame contains neither
row. The arena turn E2E paints a live row, runs the full end-turn transaction
and asserts `nativeBattleUnitInformationState() === undefined` afterward.

The campaign-facing turn label is now tracked independently from the internal
battle-session index. Native S00 still resets `0x4B3D08+2` to zero when EEX
opcode 16 creates the follow-up session, but the visible HUD remains at turn
`2/20`. Web previously derived the HUD directly from that reset byte and
regressed to `1/20`. `nativeHudTurn()` retains a monotonic display value while
`currentTurn` and state `+0x02` keep their native session semantics. A focused
S00 E2E ends the first turn and requires `{hudTurn:2,currentTurn:0,stateTurn:0,
header:'回合数 2/20'}`.

The same fixed-seed boundary exposed two AI action-order defects. A move-only
AI plan completed its path but omitted the `0x43AAFB` bit-2/bit-4 commit,
leaving slot 17 at actor `+0x0D = 4` instead of native `6`; move plans now run
the same target-action commit as attack plans. Defender and additional-target
facing were also written while asynchronous battle text was active, leaving
slot 41 at direction `3` instead of native `2`. Those temporary facing writes
now occur after text confirmation and before attack presentation, then restore
in `finally`. The complete slot-0 command-109 actor boundary passes again.
| Scripted movement live origin | `0x459487`, `0x45B6D0`, `0x43A956`, `0x4591A1`; actor `+0x06/+0x07/+0x0F` and live character `+0x2B` | Scripted placement and the restored deployment target now synchronize the view origin from the live actor record before animation. Each movement callback writes from that origin, clears the old occupancy, and restores the final occupancy. Movement sound class selection also reads the live character record. | Verified by an arena E2E with the view cache deliberately left at `(1,1)` while the actor starts at `(2,10)`: animation starts at `(2,10)`, commits `(4,10)`, clears the old cell and leaves only the final occupancy marker. The existing AI movement no-overlap E2E remains green |
| Manual movement live origin | `0x43D538`, `0x43A956`, `0x43EB1F`, actor `+0x06/+0x07/+0x0F` | The browser movement click path resolves its cost map from live records and now also synchronizes the selected view origin before entering `animatePath`. Manual, scripted and AI movement share the same invariant that the rendered/written path begins at the actor-table cell. | Verified by a cache-poisoning E2E: with the mirror at `(1,1)` and the live actor at `(9,10)`, a click to `(10,10)` starts animation at `(9,10)`, clears the old occupancy and commits only `(10,10)`. The existing full mouse movement/attack path remains green |
| Ordinary-attack live controller inputs | facing `0x4351DA`; presentation `0x4044E9`; follow-up/repeat `0x405D69`/`0x405CE6`; combat inputs `0x43B50D`; live actor `+0x00/+0x06/+0x07/+0x0D/+0x0F/+0x10/+0x14/+0x1E` and live character/equipment records | The attack caller no longer lets `S00UnitView` mirrors overwrite native inputs. Camera source/target coordinates, both combat facings, current HP/MP, maximum HP, luck, agility, reward HP and reward identity come from the live actor/character/equipment records. The `0x405744` strike prefix restores temporary defender facing, while `0x4044E9` cases `0x0D/0x0E` preserve the final `0x435829(defender,attacker)` write for living targets with zero HP/MP damage. | Verified by a focused S00 E2E that deliberately sets opposite cached coordinates/directions and 999 cached HP/MP while live actor records remain authoritative; it observes camera `(9,10)->(9,11)`, attacker/defender facing `2/0`, and the live HP/MP values. The three-turn fixed-seed E2E additionally verifies the persistent zero-damage facing path against the complete native actor table. |
| Random-target strategy controller | `0x423EDC`, `0x43BFAA`, `0x47FB13`; native level-one seed-zero probe | The native probe now records the `bounded(8)` mode draw before `0x43BFAA`: effect 38 returns 48 damage and leaves RNG state `2802067423`, matching Web and the browser controller path. The complete magnitude evidence is 839/839 | Verified |
| Slot 0 fixed-seed turn state and battle objects | `analysis/live-startup-20261027-011223`; fixed seed `68341296`; runs `101633`/`112336`; grouped effects `001807`; compact actor snapshot decoded by `0x442BF6`; `0x44C188 -> 0x456DE6`; MARK/GATE resources | Web matches the replayable fixed-seed actor boundaries: the loaded raw-save actor table, first command-109 table and follow-up table are compared byte-for-byte by `tests/e2e/native-slot0-turn-two-parity.spec.ts`, including positions, HP/MP, occupancy, status, direction flag `0x08`, lethal repeat RNG and the slot-19 mid-dialogue flag boundary. Slot 0 restores exactly 27 type-zero Mark markers and no generic terrain overlays; the four Mark frames use the native 400 ms cadence. Slot 5 restores six type-4+ Gate records, composes their `GATE.E5` 3x3 neighborhoods with the map palette and clears palette-dependent caches when the map changes. A fresh S00 page has no marker/overlay records. | Verified for raw-save whole-table load, two command boundaries, marker/Gate loading, fixed-seed replay state and phase count/cadence/order; absolute host-clock phase and post-session reseed are intentionally non-persistent |
| Save-slot structural restore | `Sv00s/d/e.e5s` through `Sv09s/d/e.e5s`; native save parser and scenario object codec | `tools/verify-native-save-web.mjs` was run for all ten captured slots against the live Web runtime. Every slot reports no missing actors, no actor-field mismatches, occupancy mismatch `-1`, character round-trip mismatch `-1`, event round-trip mismatch `-1`, and exactly `115` scenario records. Actor counts range from `26` to `95` across the ten files. | Verified for all ten captured save partitions and object codecs; later story continuation, save-dialog UI state and post-load scenario execution remain separate paths |
| EEX branch execution | all 2320 captured branch bodies | Every parsed branch body runs twice through `runEexProgram` with a strict side-effect-free host, covering all-true and all-false predicate paths: 4,640 executions and zero returned unsupported opcodes. R_58 opcode 15 is separately exercised with its native SVCMN writer/reset bridge. | Verified for all branch-body dispatch and both conditional control-flow paths; scenario-specific audio, drawing and persistent side effects retain their dedicated evidence layers |
| EEX branch-body dispatch gate | `docs/reverse-engineering/eex-opcode-usage.json`; `runner.ts`; R_58 opcode 15; `0x4158AF -> 0x42B7C6` | Every branch-body action opcode is checked against explicit runner cases. The gate found opcode 15 as the sole gap; Web now uses the registered scene-option handler, writes/persists `SVCMN.E5S`, and runs the registered presentation reset. Condition-only opcodes are excluded from the action comparison. | Verified for static body-dispatch coverage and opcode-15 direct execution; per-branch body effects still require scenario-specific dynamic evidence |
| EEX opcode 63 Web bridge | `0x411652`, battle-state `+0x02`, native slot-1 samples | Native state turn index `1` is displayed turn two. The Web bridge now converts its one-based `currentTurn` back to zero-based before calling registered `0x411652`. The slot-1 E2E checks equality with two and less-than-three at the real post-turn state. | Verified for the slot-1 turn-two bridge; broader multi-turn branch selection remains under the scenario matrix |
| EEX opcode 37 coordinate predicate | `0x411B50 -> 0x45B371`, runtime gate `0x40B922 -> 0x4AC63C`; slot-1 S_41 native trace | The native run executes opcode 37 112 times. Web previously marked four predicates unsupported. The bridge now queries the real occupancy actor through registered native functions; post-turn E2E verifies hit, miss and empty unsupported list. Opcode 46 also no longer confuses map ID `0x4B3D08` with runtime mode. | Verified for the slot-1 S_41 coordinate predicates |
| EEX segment-1 predicate inventory | all shipped EEX files; `tools/audit-eex-branch-predicates.ts`; `tests/e2e/eex-branch-predicate-audit.spec.ts`; `0x4116EE -> 0x41C330` | Static parsing finds exactly 13 predicate opcodes: `2,5,7,37,38,45,46,54,63,64,65,66,67`. All now have Web bridges. The browser audit loaded all 58 scenarios and evaluated 5,002 predicates with zero unsupported opcodes or bridge exceptions. Slot-1 additionally verifies opcode 64 match/miss on live battle state. | Verified for all shipped predicate conditions at bridge level; branch-body execution remains under the scenario matrix |
| EEX opcode 48/50 effect targets | `0x42909D`, `0x429159`, `0x429266`, `0x42869C`, `0x42A361`, `0x429D44`, `0x42852F` | Opcode 48 allocates through the shared `0x49CF68` table and PMAPOBJ workspace. Opcode 50 executes `0x429266` path generation and `0x42869C` arena writes; native and Web both produce `[1,1,1,2,2,2,0x12,0xEF]` for object `(5,5,3,3)`, destination `(8,8)`, trailing `2`, with 63 distance cells and record state `2`. The bit and offset are written to `+0x3C/+0x3E`; a second transaction allocates bit 1 at arena offset `0x400`. The Web tick advances the first path through `(8,8)`, returns `0xFFFF`, and `0x429D44/0x42852F` clears bit 0 and sets state `4`. Evidence: `analysis/native-effect-target-path-validation.json`, the native animation-runner fixture and S00 E2E | Verified for target generation, sequential arena allocation, 50 ms/config-`+8` sequence cadence and bit release; effect-frame drawing and the remaining selection-loop orchestration stay under their other audit rows |
| EEX opcode 49 runtime-mode split | `0x41311C`, `0x40B922`, `0x428B22`, `0x45A80F`, R_36 `0:0` offsets `0x46B/0x678/0xB66/0xD81` | Native opcode 49 branches on runtime mode 3. Story mode calls `0x428B22(actor | 0x1000)` and does not retire an actor; mode 3 executes the single/area retirement path. Web previously passed a synthetic opcode-2 condition that was always true, so story-mode map objects were never cleared. R_36 spawns identity `0x10B5` at offset `0x46B` and clears it at `0x678`, then repeats at `0xB66/0xD81`. The runner now forwards `runtimeModeIsThree()`, executes the registered clear path through the memory-backed `0x49CF68` table, and leaves mode-3 retirement semantics unchanged. The slot-5 recapture has seven native identities with no `0x10B5` residue; `analysis/campaign-slot5-opcode49-mode-fix.json`. | Verified for the R_36 story clear branch, mode-3 retirement branch, exact active identity set, coordinates, projection and draw order; inactive stale-slot bytes and host resource-base addresses remain explicit state boundaries |
| EEX `0x40B922` runtime-mode bridge audit | `0x40B922`; opcode 14/21/26/27/33/48/49/50/57/59/61/73/76/77/78/83/84/85/92/106 direct handlers; `tools/audit-eex-handler-routes.mjs` | The runner had treated the native runtime-mode accessor as the value of an EEX opcode-2 condition, which the host evaluates as true. This suppressed story-mode behavior for opcode 49 and incorrectly enabled opcode 26 battle text, opcode 27 unit visibility, opcode 33 terrain writes, opcode 59 character writes, opcode 76 appearances, opcode 92 flashes and the other listed mode-gated handlers. Every direct handler that calls `0x40B922` now receives the live runtime mode; opcode-57 level growth also gates actor remap/refresh separately from character growth. The EEX route audit derives the mode-gated handler set from the registered handler pseudocode and fails if a direct runner case omits `runtimeModeIsThree`, except three documented host-owned routes where `applyItemSlotCommand` and `setActorClassByUnitId` read mode internally and choice presentation owns battle-window visibility. Focused dual-mode unit cases and S04/S07/S57 scenario E2Es pass. | Verified for every direct `0x40B922` runner case, level-growth character/actor split and registered scenario openings; host-owned opcode 18/62/82 overlays and unobserved state combinations remain explicit boundaries |
| Runtime-mode address consistency | `0x40B922 -> 0x40B8B0(0x4AC63C)`, battle header `0x47622D/0x47631D`, simple progress `0x476715`; forbidden map record `0x4B3D08` | Two visible HUD hosts read `0x4B3D08`, the battle map ID, and treated it as runtime mode when deciding whether `== 3`. The legacy map/turn header labels and simple progress bar therefore used the wrong branch for almost every map. Both now read `NATIVE_RUNTIME_MODE_BASE` (`0x4AC63C`) and the battle-text host no longer substitutes a constant true value. The route auditor scans production TypeScript for both forbidden patterns and currently reports `hostModeMismatches: []`. The complete S00 battle-shell E2E, including toolbar, header, progress sample and responsive geometry, passes. | Verified for the three production runtime-mode host closures and the complete S00 battle shell; mode changes outside captured runtime transitions remain under the scenario matrix |
| Unit-information window host bridge | `0x479795`, `0x479728`, window `DAT_004B7508`, `0x43DDE3`, `0x4541A9`, character `+0x15..+0x30`, actor `+0x10/+0x14` | Three production action/selection hosts hard-coded `IsWindowVisible(0x4B7508)` to false, so the native visible-window refresh branch and its `0x479795(unitId)` call were never reachable. The session now carries a host bridge to the actual Web unit-information modal; visibility reflects the modal state, and `0x479795` refreshes by unit ID while preserving the active tab. An intermediate wiring placed the registration before `new S00Session(...)`, where the optional session was still undefined and silently skipped; the registration now runs immediately after session construction. The modal also previously rendered cached `unit.hp/mp/attack/...`; it now reads live actor HP/MP and live character/equipment stats before each display or refresh. The right-click E2E mutates actor HP directly, calls the real installed bridge, waits for the async refresh, and verifies the visible HP row and `refreshUnitId`. The existing `0x4541A9` unit test proves the native call order. The route auditor rejects a reintroduced session-level constant-false window stub and currently reports `hostWindowMismatches: []`. | Verified for the three session hosts, real post-construction browser bridge, live HP/MP/stat projection and refresh-by-unit-ID behavior; exact repaint convergence for an arbitrary already-open tab remains under the unit-information modal evidence matrix |
| EEX opcode 81 restore-all | `0x41626A` to `0x418C90`, `0x406690`, `0x418DA0`, `0x45F670`, `0x40721B`, `0x43F6CD` | The previous Web host healed cached view HP and cleared cached flags, without writing actor HP/status and while excluding status-class-2 actors whose current HP was zero. The registered `0x41626A` function now owns the iteration over all 0x73 slots by live status class `2`, clears actor flag `6`, clears status mask `0x1E`, and clamps live HP to the live equipment-aware maximum; the browser supplies only actor records, maximum-HP calculation and drawing sinks. A focused unit test pins the native mutation/call order, and an E2E seeds status-class-2 HP `0` plus an untouched status-class-3 actor and requires only the active actor to be restored. | Verified for the captured 0x41626A actor mutation order and active-class gate; the final `0x453B13/0x44A88A` drawing sinks remain host-owned |
| EEX cleanup live occupancy | `0x44CC03`, actor `+0x06/+0x07/+0x0C/+0x10/+0x1E` | Defeated-actor cleanup correctly used live status class and HP to select slots, but cleared occupancy through cached `unit.x/y`. It now reads the actor position before clearing the native occupancy cell, then writes status class `3` and status byte `0`. A focused E2E sets cached `(0,0)` against live `(12,8)` and requires only the live cell to become `0xFF`. | Verified for the 0x44CC03 selection plus live occupancy/status cleanup; other cleanup branches remain under scenario evidence |
| Scenario startup matrix | captured S_00-S_57 prefixes | `analysis/all-scenarios-web-1793096400059.json` reaches all 58 post-opening states with zero page errors, unsupported calls, unsourced active effect records or duplicate presented cells after actor-to-existing-record binding and the native opcode-48/50 effect paths. The rerun also keeps the S07 mid-opening map-reset ordering hazard under regression. | Verified for checked-in capture inputs |
| S00 fire-phoenix MCall timeline | `0x41405B`, `0x4217FF`, `0x421879`, `0x403014`, S00 branch 1/2 opcodes 107; `Mcall05.e5` and `mcall-layouts.json` | The real turn-two branch plays all 30 native `Mcall05.e5` frames in image order at `300x300` with the captured offsets/strengths. The focused E2E records every runtime `drawMcallFrame` call and rejects any legacy `assets/effects/McallNN.gif` network request. | Verified for the S00 fire-phoenix animation source, frame order, geometry inputs and legacy-resource exclusion |
| S00 follow-up session transition | `0x44E851 -> 0x44EEC5 -> 0x44F053 -> 0x44D427`; EEX branch `1/2` opcode 16; captures `111603`, `112336`, `112711`, `130509`; `0x406690`, `0x418DA0`, `0x43FC1A`, `0x442613`, `0x442669`, `0x44DA7A`, `0x42C223`, `0x47FB05` | The allied pass ends at RNG `511680590`; the branch reaches opcode 16 before the enemy pass, stops that script, and `0x44D427` installs the follow-up session. Web preserves untouched friendly order bytes, runs the enemy ordering scan and applies the native actor post-pass. Both complete 115 x 36-byte actor tables match byte-for-byte. The native pre-session wall-clock reseed through `0x47FB05(GetTickCount()%0x7FFFFFFF)` is now mapped to the browser monotonic clock rather than treated as a fixed RNG value. | Verified for full actor tables, stable state, command path and deterministic RNG/seed semantics |
| S00 victory script-queue handoff | `0x441744`, `0x4143AE`, `0x418E30`, `0x417ED2`; S_00 branch `1/9` opcode 13; `tests/e2e/s00-load.spec.ts` | The victory branch terminates with status 7. Native increments common `+7` from selector 1 to 2 and selects `R_01.EEX`. Web previously set `battleEnded` / `battleResult` and stopped. `runS00Victory` now loads the next script, records selector and filename, and resumes it after the current message-pump turn. The manual-victory and allied-AI-victory E2Es both reach selector 2 / `R_01.EEX` with no continuation error. | Verified for the S00 victory-to-R01 queue boundary on both victory entry paths; later S00 branches and the following R01-to-S01 boundary remain open |
| S00 termination live readiness | actor `+0x00/+0x10`, S00 boss ids `146/147`, leader id `0` | `s00VictoryReady()` and `s00DefeatReady()` previously matched cached `unit.unitId` and cached HP, so a stale view could enter the wrong terminal branch or miss a live death. They now read identity and HP from the actor table. The boss E2E mutates live boss HP to zero, while the leader E2E deliberately leaves cached HP `99` and writes live HP `0`; both still reach the correct native branches (`R_01.EEX` victory and defeat). | Verified for both S00 termination gates under conflicting/live actor state; later campaign outcome routes remain under their script evidence |
| R_01 segment chain and S_01 entry | `R_01.eex` segments `0..7`; `0x41973C` case 3, `0x415C46` opcode 7, `0x4143AE`, `0x4100A1`, `0x4105A8`, `0x4180C1`, `0x418E30`, `0x417ED2`; slot-6 `Sv06d/e.e5s` | Segment 0 previously stopped the Web resume loop even though the same EEX had advanced to segment 1. Segments `0/0..6/0` are unconditional opcode-2 marker rows; segment 7 waits for the sortie byte. Web now continues only across a genuinely advanced segment, leaving alternative event branches pending. The standalone mode-4 slot-6 E2E executes `0:0` through `6:0`, waits at segment 7, writes `DAT_004AE4C0 = 1`, selects `7/0`, advances selector 2 to 3, loads `S_01.EEX`, and enters map 1 with `battleStarted: true`. S00 victory and R_01 story E2Es remain green. See `r01-s01-queue-handoff-20261101.md`. | Verified for the shipped R_01 segment chain and checked native slot-6 to S_01 entry; later S_01 turns, campaign outcomes and other routes remain open |
| Asynchronous scene-transition ordering | `0x413D13`, `0x40BC37`, slot-3 trace `mode 1/key 0 -> mode 2/key 53 -> opcode 48` | The EEX host contract now allows and awaits async scene setup. `applyScenarioCommand` completes MMAP/PMPALET/PMAP/PMAPOBJ loading before the runner dispatches the next opcode, replacing the former fire-and-forget race that intermittently exposed a loaded map without object sources. A unit test pins `scene-ready -> opcode-48`; the mode-4 slot-3 E2E and all captured campaign-save branch selections pass, with the slot-3 path passing three consecutive runs. | Verified for opcode-39 host ordering before opcode-48 on the captured campaign path |
| Short PMPALET scene loads | `0x41E050`, `0x41FC89`, `0x4192C5`, `0x42FCC6`; R_01 mode-1 resource 114 (738-byte PMPALET) | Native resource loading overwrites the decoded resource prefix, shifts the complete 768-byte persistent buffer right by four, and rebuilds lookup. Both Spalet and PMPALET scene paths now invoke the registered `nativeLoadPaletteResource` rather than maintaining parallel merge loops. A focused resource-114 E2E verifies the 738-byte update, the shifted 30-byte tail and both 768-byte lookups. | Verified for R_01/resource-114 and the native short-resource shift rule; other short resources with different preceding runtime palettes remain under scene matrix coverage |
| Story text cursor and pacing | `0x417315`, `0x4179A5`, `0x4327EF`, `0x42C646`, `0x42C733`, `0x43327A`, `0x430480`; R_01 text stream and `0x4B0770` word bit `0x800` | Web now preserves the native `(8,0x170)` cursor, pre-clear `0x18` advance, exact `0x1B7` comparison order, real per-line rows and terminal-newline behavior. The first call performs the five `0x430480` history frames with two-tick waits and retains the amount-four panel; clearing text does not restore the bright scene. Message waits use the mouse-action gate, and common bit `0x800` selects the mode-10/11 three-tick low-pixel cursor loop. The final `0x280x0x50` panel is retained as native indices and fed directly into the shared effect compositor. Focused E2Es cover row clearing/reuse, retained darkened surface, click interruption, cursor toggle/reset and all 51,200 panel indices reaching the compositor unchanged. | Verified for R_01/S00 reachable text states, the two native pacing branches and shared indexed-panel handoff; other story scripts and palettes remain open |
| Story portrait create/move/dismiss | `0x432AA1`, `0x4331BE`, `0x432AF4`, `0x432E21`, `0x432E7D`, `0x432ED9`, `0x433070`; native tables `0x48C930/C800..15400` and `0x48C950/16800..1F400`; portrait-dissolve fixture | The slot tables are explicit source contracts. Creation and each movement step capture the indexed scene under the record and run the native fifteen-frame portrait-over-background blend before the final portrait blit; those callbacks now execute inside the registered create/move loops. Dismissal executes the registered sixteen-frame `0x433070` sequence with real palette/lookup and one-tick waits. This exposed and fixed both table-order defects: `0x433070` final restore and `0x432ED9` read-back use C950, while the `0x432ED9` final static blit uses C930. The focused E2E observes 16 waits plus the final blit, clears the actor record to `0xFFFF`, and compares the restored region at zero RGB differences; the checked-in native dissolve fixture remains byte-exact for all fifteen frames. | Verified for R_01 create/move/dismiss, both resource tables, timing and background restoration; other story visibilities and scene palette variants remain open |
| Action-menu live system-face brush | `0x45BD05 -> 0x471981 -> 0x4719B4 -> 0x4710C8 -> 0x40AD27`, `0x472403`; live client `analysis/live-startup-20261103-091101` | The live client and all five controls use the 48x48 `DAT_004B6058` pattern anchored in dialog-client coordinates. Pressing a control advances its complete content rectangle by `(1,1)`, including disabled labels and icons. Disabled `DrawStateA(...,0x23)` output preserves source transparency, so transparent icon pixels reveal the live face brush. The state-specific label masks and transparent icon cells close normal, hover and pressed without private-face pixels. | Verified for brush origin, client background, control geometry, all five normal/hover/pressed transitions, disabled label masks and transparent disabled icons; `npm run verify:action-menu-states` reports `0/115,536`, including the earlier disabled-Item capture |

| Action-menu Attack command | resource 279 control `1287`; `0x43DDE3`, `0x43D538`; run `analysis/live-startup-20261028-202224` | Native closes resource 279, sets command state `0`, and keeps `0x43DDE3` inside target selection with the orange attack grid. Actor slot 0 remains status `2` with flags `4`; the control is not consumed by opening attack mode. Web starts from flags `4`, clicks the same control, closes the menu, sets `actionMode='attack'`, keeps flags/status unchanged and exposes the native attack range. | Verified for Attack control dispatch, pre-target actor state and the complete target field: native control +0x64/+0x68 are both zero, `0x28` hatch paints 7,671 red pixels, movement-blue is zero, and native/Web differ in 0/721,920 pixels |

| Action-menu Strategy command | resource 279 control `1288`; `0x4541A9`, `0x43D538`, `0x46D098`, `0x465FF9`; runs `analysis/live-startup-20261028-204919` and `analysis/live-startup-20261028-220358` | Native closes resource 279, returns through `0x4541A9/0x43D538`, leaves `0x43DDE3` pending, and opens resource `0x11A` (`282`) at `(413,447)-(661,605)`. Its client is `242x152`; ListView is `239x105`; cancel is `75x21`; the ListView header is 16px and its item metric is a 17px advance with row zero at top `18`. The live ListView reports `selectedItem=-1`, `focusedItem=-1`, `itemStates=[0]`, so Web opens with no selected row. Command state is `0`; actor flags remain `4` with status `2`. Web uses `itemHeight=17,itemTop=18`, native small/large MgcIcon index mappings, client-anchored list texture and the native system-face header; E2E checks resource 282, columns `[106,92,37]`, no initial selection, icon resources, flags `4` and unset action mode. | Verified for Strategy dispatch, resource id, actor state, ListView initial state, icon mapping, minimum-row popup geometry, and the controller-visible multi-row hit/scroll layout. `npm run verify:strategy-menu-multrow` pins the 23-row `0x465FF9` cap, 17px row stride, fixed 18px header inset and scroll-index conversion; the real arena opens 68 rows in the native 239x105 ListView and a second-row click dispatches effect id 1. Arbitrary native pixel captures for every selected/disabled/scroll permutation remain open |
| Strategy target shape | `0x43F917`, `0x407818`, character `+0x2B`, equipment triples `+0x2E..+0x34` | `0x45533D(mode 1)` stores the `0x43F917` result in target-surface `+0x61`. The session host previously returned cached `unit.attackMode` (`actor +0x0E`), which is a different field. It now evaluates the registered wrapper from the live actor id, character class byte and equipment effects. A focused E2E sets cached attackMode `0x7E`, clears equipment and sets character class `0`, then requires native shape `0`. | Verified for strategy target-shape host selection and the cached-field mismatch; all class/equipment shape permutations remain under the shared target-shape unit matrix |
| Strategy effect presentation live inputs | `0x455123`, `0x403360`, `0x40721B`, actor `+0x06/+0x07/+0x0D/+0x0E/+0x18..+0x1E`, character/equipment records | Strategy effect preparation, target eligibility, damage magnitude, target focus, occupant lists, equipment value, target-detail projection and the counter-item camera still read cached coordinates, HP/MP, spirit, class, visibility, state bytes, equipment or initial HP. They now resolve those inputs, plus active/leader identity and the per-slot class array, from live actor/character/equipment records; the interactive counter-item branch now also executes its previously missing `0x455123` callback in native animation-camera-resource order. The effect-10 E2E leaves target coordinates at `(0,0)`, cached ids at `998/999`, and cached HP/MP/class/state bytes at invalid values while live actors hold the real values, and requires Meff playback at the live coordinate. | Verified for live target position, identity, eligibility/magnitude inputs in the effect-10 presentation and all adjacent strategy/effect/counter-item controller suites; every effect shape and full pixel frame matrix remain separate |
| Attack writeback render-mode predicate | `0x43FF54`, actor `+0x05` | The attack writeback host previously evaluated cached `unit.classByte5`. It now calls the registered predicate on the live actor record. A focused E2E sets cached byte `0x7E` while actor `+5=0` and requires `1`, then sets cached byte `0` while actor `+5=3` and requires `0`. The adjacent-counterattack E2E continues to pass. | Verified for live actor-byte evaluation in the writeback host; the equipment-dependent counter-item branch remains under its dedicated item tests |
| Attack writeback character class | `0x406610`, character `+0x2B` | The attack writeback host previously returned cached `unit.nativeUnitByte2b`. It now reads the live character record. A focused E2E sets cached byte `0x7E` with live class `0x2A`, then cached zero with live class `0x7E`; results follow the live record. The adjacent-counterattack E2E remains green. | Verified for live class-byte evaluation in the writeback host; equipment-dependent status branches remain under their dedicated tests |
| Attack equipment category | `0x407A09`, character equipment triples `+0x2E..+0x34` | Reward, writeback and counter-target hosts previously passed cached `unit.equipmentSlots`. They now read the live character triplets. A focused E2E sets view equipment empty while live slot two contains item 81 and requires category `0x3E = 1`, then clears live equipment while retaining the view item and requires `0`. | Verified for live equipment-category evaluation across the host callbacks; the full 9408-row native award matrix remains covered by its unit probe |
| Live actor HP/MP reads | `0x472C90`, `0x472840`, actor `+0x10/+0x14` | Item-use, attack reward/writeback and counter-target hosts previously returned cached `unit.hp/mp`. They now read the actor record. A focused E2E sets cached HP/MP to 1/2 while live actor values are 77/88 and requires all accessors to return the live values. | Verified for HP/MP host accessors; the 13,328-row item eligibility/status suites and attack-stage suites remain green |
| Live actor packed position | `0x403360`, actor `+0x06/+0x07` | Item-use and target-action hosts previously returned cached `unit.x | unit.y << 8`. They now read the packed coordinate from the actor record. A focused E2E sets view coordinates to `(0,0)` while actor coordinates are `(9,10)` and requires packed value `0x0A09`. | Verified for coordinate host accessors; item, camera and strategy-presentation suites remain green |
| Live item and AI host identity fields | `0x45F670`, `0x41C4E9`, `0x407A09`, actor `+0x00/+0x1E`, character `+0x2B/+0x2C`, equipment triples | Manual-item initialization/refresh, counter-item eligibility, attack rewards, AI status messages and attack-tail camera/identity lookups still read cached view ids, status, class, level, equipment or coordinates. They now resolve actor id/status/position from the live actor table and eligibility class/level/equipment through live character and equipment records. The manual-item E2E deliberately leaves cached slot identity at `999` while the actor record holds `0`, and requires the live value after the full presentation transaction. | Verified for the covered item, reward, AI-status and attack-tail host adapters; fixed-seed later AI turns and every action type remain under their dedicated scenario evidence |
| Live actor status and flag masks | `0x4066E0`, `0x4066C0`, `0x418DA0`, actor `+0x0D/+0x1E` | Counter-target selection previously masked cached `unit.statusFlags`, item status removal cleared cached status bits, and attack writeback set status bits from the cache. These paths now read-modify-write the live actor bytes `+0x1E`; actor flag clearing already operates on the live record at `+0x0D`. A focused E2E tests both directions: cached zero/live `8 -> 8`, then cached `8`/live zero `-> 0` for mask `8`; item and counterattack suites cover the other write paths. | Verified for the covered live status/flag mask hosts; attack-stage and battle-action-state suites remain green |
| Item restoration amount | `0x43C42E`, actor `+0x10/+0x14`, `0x40721B`, `0x40724A` | Item-use hosts previously passed cached `unit.hp/mp/maxHp/maxMp` into the registered restore-amount helper. `nativeItemRestoreAmountForSlot()` now reads current HP/MP from the live actor record, resolves maximum HP/MP through the registered live equipment-aware calculations, and is used by every `0x43C42E` host call site. A focused E2E sets cached HP/max HP to `100/100`, live HP to `90` and live base maximum HP to `100`; the native full-heal item value `255` must return exactly `10`. | Verified for both current and maximum HP/MP inputs to the restore-amount helper, including the native full-heal sentinel. Item inventory mutation, target selection and result presentation remain under their own controller and presentation evidence |
| Manual item follow camera | `0x455123`, `0x41CCDF`, `0x41CE3D`, actor `+0x06/+0x07`, target-slot argument | The ordinary manual-item host returned without executing the native `0x455123` camera call, while the counter-item host passed cached actor coordinates. Both now preserve the native source-position arguments and resolve the target slot's live actor `+0x06/+0x07` inside the registered camera-follow calculation. A browser E2E seeds cached `(0,0)` against live `(7,8)`, requires `animation -> camera(7,8 -> 7,8) -> resource -> HP commit`, and keeps HP uncommitted until the resource presentation completes. | Verified for the manual HP self-target camera transaction and counter-host coordinate source; every action type's caller slot and the full presentation pixel matrix remain under their dedicated captures |
| Item/status detail live projection | `0x403360`, `0x418DA0`, character `+0x2B/+0x2D`, equipment triples | Item result projection still used cached target coordinates and cached character id for status, status removal cleared bits from the view cache, and attribute refresh computed with cached equipment. These now use the live actor coordinate, live character address, live status byte and live equipment triples. The existing manual item status/stat/promotion/presentation E2E remains green. | Verified for the covered item-detail, status-item and attribute-refresh host paths; full inventory and presentation permutations remain under their focused suites |
| Maximum HP/MP and equipped-slot sync | `0x40721B`, `0x40724A`, `0x47FA89`, actor `+0x00`, character `+0x1C/+0x20`, equipment triples | Maximum HP/MP calculation used cached unit id/equipment, and incorrectly wrote the computed result back to the base field, double-counting bonuses later. The equipment-slot refresh also used cached unit id. Both now locate the character through live actor id and resolve bonuses/slots from live equipment; computed maxima never write `+0x1C/+0x20`. A focused E2E sets cached unit id 999 and empty view equipment, while live id 0 has item 64; repeated maxima return 115, base remains 100, and slot sync loads item 64. | Verified for live actor identity/equipment, slot synchronization, caps and no base-field writeback in max HP/MP calculation; item/reward and attribute suites remain green |
| Live maximum input to HP/MP clamping | `0x43F6CD`, `0x43F70E`, `0x40721B`, `0x40724A` | Item, counter-item, attack-writeback, EEX effect, strategy same-side/final-effect, heal-all and settlement hosts still passed cached `unit.maxHp/maxMp` into the native clamp functions, or exposed cached maxima through strategy/effect dependencies. They now resolve the live equipment-aware maximum through `0x40721B/0x40724A` before every clamp. A focused E2E sets cached maxima to `100/20`, live base maxima to `200/80`, and requires requests `150/70` to remain unchanged; the old path would clamp them to `100/20`. | Verified for the shared live-maximum clamp boundary and its host callers; full action combinations that later mutate equipment or growth remain under their scenario and presentation evidence |
| Live character-address resolution | actor `+0x00`, character records | Attribute refresh, equipped-slot sync, growth, equipment experience, item restore, effect/attack presentation, EEX class mutation and max HP/MP previously mixed live and cached unit ids when locating character records. `nativeCharacterAddressForUnit()` now derives the record address exclusively from live actor identity. The cached-id 999 E2E exercises max HP and slot sync while live id is 0; item/EEX suites remain green. | Verified for the shared character-address boundary across covered paths; scene setup-only paths that intentionally consume serialized ids remain separate |
| Cost/combat actor projection | actor `+0x06/+0x07/+0x0D/+0x10/+0x14/+0x1D/+0x1E`, character `+0x15..+0x2C`, equipment triples | `costActor()` and `combatActor()` previously copied cached coordinates, class, HP/MP, flags, equipment and combat attributes. Both projections now read live actor/character records and live equipment. `createNativeAttackContext()` uses the same live class/equipment/id/position and target-occupant projections instead of cached view fields, and attribute refresh reloads those live equipment triples. A focused E2E seeds conflicting cache values and requires live `(9,10)`, class 36, HP 77, MP 88, actorFlags 6, status 4, movement tier 5, level 7 and item 64; it then sets cached attacker/defender ids 999/998 and requires attack-context actor id 0 with defender position `(11,12)` plus refreshed live item 64. | Verified for movement-cost, combat-exchange, attribute-refresh and attack-context projections; AI, combat and movement-path suites remain green |
| Turn damage/settlement live inputs | `0x44DF61`, `0x43CDDD`, actor `+0x14`, character equipment triples | Damage presentation still passed cached `unit.mp`, and settlement equipment checks used cached equipment. They now read live actor MP and live equipped triples. The turn-damage E2E leaves cached MP `99` while live MP is `7` and requires the damage-text host to receive `7`; the settlement E2E clears the view equipment while live slot zero still holds item `52` and retains the native recovery/writeback result. | Verified for the covered damage-text MP and settlement equipment inputs; other turn-damage and settlement permutations remain under their suites |
| Range origin | actor `+0x06/+0x07`, selection overlays | Unit selection, attack range, strategy range, item targeting and strategy-target validation previously used cached `unit.x/y` as their origin. They now read live actor coordinates, and `showUnitSelection` synchronizes the view position before presentation. A focused E2E sets cached `(0,0)`, live `(9,10)` and requires the range origin only at index `(9,10)`, not `(0,0)`. | Verified for live range origins; battlefield-range, movement-path and item suites remain green |
| AI candidate filtering and effect scoring | live actor HP/coords/hidden/affiliation, character/equipment | `runAiSide()` previously constructed `nativeAiCandidates`, candidate views and moved occupants from cached unit state. It now builds the acting actor/candidates from `nativeTurnActors`, synchronizes every candidate view from live actor/character/equipment data, and constructs `0x4391DC` occupants directly from live turn actors. A focused E2E uses conflicting cached HP/coords and requires live candidate tuples; the real test-arena enemy turn remains green. | Verified for candidate filtering, candidate view synchronization and effect-occupant input; fixed-seed scenario turns remain under their dedicated suites |
| AI actor projection | actor `+0x06/+0x07/+0x0D/+0x0E/+0x10`, character `+0x1C/+0x2B/+0x2E..+0x34`, AI turn input | `nativeTurnActors()` previously copied cached class, maxHp, attackMode, HP, coordinates and view hidden state. It now resolves class/maxHp from the live character plus equipment, HP/attackMode/coordinates/flag `0x80` from live actor memory, and occupancy from those live coordinates. A focused E2E seeds conflicting cached fields and requires class 36, maxHp 200, attackMode 3, HP 77, live-cell occupancy and native hidden flag. | Verified for AI turn actor projection; AI unit suites remain green, while broader scenario-specific AI turns stay under their dedicated probes |
| AI planning live scoring | actor `+0x00/+0x06/+0x07/+0x0D/+0x0E/+0x10/+0x18..+0x1E`, character `+0x15..+0x2C`, equipment triples | `chooseAiAction()` still built learned-strategy, effect-target and final aggregate inputs from cached view id/class/level/MP/HP/coordinates/flags/attackMode/status. The shared `s00CostActors()` projection also filtered by cached HP and copied cached movement fields. Both now resolve every scoring input from live actor, character, equipment and terrain records, including target damage state and multi-target stats. A focused E2E sets cached enemy/target ids 999/998, HP/MP/coordinates/attackMode/flags and target HP to invalid values while the actor table holds valid `(2,10)/100/99` and target `/90`; the native scan must still find the live target and produce a movement plan. The S00 state unit test separately conflicts cached HP/coordinates/class/status/movement/equipment and requires the live projection. | Verified for the complete attack/effect/aggregate AI cell scoring loop and shared cost-actor projection under conflicting cached state; fixed-seed later scenario AI turns and all mission-specific target distributions remain under their captures |
| AI action unit-information projection | `0x4404BD`, actor `+0x05/+0x10/+0x14/+0x18..+0x1E`, character/equipment records | AI unit-information row modes 2/3 still passed cached spirit, level, state tiers, HP/MP, class and equipment into effect magnitude and reverse-target calculations. These inputs now resolve from live actor/character/equipment records while the native target record still supplies the row geometry. The real enemy-turn and strategy-effect E2Es remain green. | Verified for the covered AI information rows and strategy controller inputs; every row mode with arbitrary unit/value combinations remains under its visual matrix |
| Learned-strategy and EEX growth inputs | character `+0x15..+0x2C`, equipment triples, actor `+0x18..+0x1E` | Strategy-menu learning still used cached selected class/level. EEX level growth computed old/new maxima and refreshed battle attributes from cached equipment/state bytes. Both now use live character class/level, live equipped triples and live status-state bytes. The strategy effect E2E and S04 native level-growth E2E remain green. | Verified for the covered strategy-list and level-growth host paths; arbitrary post-growth strategy menus remain under scenario coverage |

| Fresh-game pointer selection | `0x44FA7E`, `0x42C733`, `0x42DE12`, `0x45BBA0`, `0x45BC05`, `0x46D098`; revoked runs `analysis/live-startup-20261030-033222` and `analysis/live-startup-20261030-041235` | Strict replay finds resource-279 controls before the recorded `new-game-player-selected` events, so those traces cannot prove that a unit click caused the first menu presentation. The camera division and native choice-surface corrections remain useful, but the pointer-oracle chronology is not established. | Verified: `analysis/live-startup-20261030-215024` observes the turn-2 player transition with resource 279 absent, one native input-window pulse at client `(408,320)`, slot 16 at `(8,5)`, then the `0x45BBA0 -> 0x45BC05 -> 0x46D098(0x117)` chain and five resource-279 controls. The independent player-row oracle is the four-sample stable table `analysis/live-startup-20261030-211552/settled-fresh-player-actor-records.bin`; enemy slots are excluded because they contain preceding AI-turn results. `npm run verify:fresh-game-pointer` passes. The controlled Web resource-279 client also matches the native 83x116 client at `0/9,628` RGB pixels via `npm run verify:action-menu-client` |

| Strategy target result presentation | `0x4224A8`, `0x450984`, `0x450036`, `0x44FC4B`, `0x403360`, `0x407A09`, `0x43FF54`, `0x40DB3E`, `0x41DBBC`, `0x41CCDF`, `0x40D955`, `0x4214BF` | Per-target MEFF requests and result presentation run from one sequential browser queue in target order. `0x4224A8` mutates private copies of the battle records; the selected target copy is committed only after its result presentation completes, and queued counter/refresh work runs after that commit. The compact `+5 != 0` branch consumes the original five-frame HP/MP expression and optional four item frames, followed by the native `4/8`-tick close. The effect-10 browser E2E observes actor `474`, branch `compact`, exact frames `87/82/77/72/67` with MP `5`; addressable target memory remains HP `90` through the animation and commits to HP `67` afterward. The `+5 == 0` branch now has a structural detail-panel renderer using native `0x44FC4B` projection and the `0x450036` five-value/four-item/close cadence. Counter item `0x57` runs the registered `0x41DBBC -> 0x41CCDF` HP-restoration controller and defers its result animation and optional `0x40D955` stock decrement. `0x4214BF` position waits, MEFF playback, frame begin, target-count tail wait and final present share one ordered host queue. | Verified for compact frames, branch selection, deferred writeback, post-presentation commit order and the dynamically probed `0x57` dispatcher/HP/stock/refresh path. `tools/verify-counter-item-native.py` executes `0x41DC43` across 320 self/external/cancel, free-use, stock, value and current-HP cases; all native HP, stock, `0x450984` argument and `0x479A01` refresh-order rows pass, and the Web unit test replays the same oracle. Two focused browser E2Es run both counter branches. The interactive accessory branch restores HP `67 -> 90` with compact frames `70/75/80/85/90`; the stock-gated `+5 == 0` branch verifies detail frames `87/82/77/72/67` then `70/75/80/85/90` and stock `1 -> 0`. They exposed and fixed a stale deferred-record refresh that overwrote recovery. The counter path now calls a Web `0x41C762` renderer that reads the original ITEM.E5 indices and runs all 16 target frames through the native `0x42FD5A` blend before HP/stock writeback. A full live native/Web frame-by-frame pixel capture remains open because the Web destination buffer is reconstructed from the current Canvas palette. The full-detail renderer now reproduces the native 4x3 palette darkening, one-pixel `0x18` top/left edge, three-pixel `0x1D..0x1F` right/bottom edge, 8-bit icon/bar palette indices, fixed status-text columns and native digit glyphs. `npm run verify:target-resource-panel` replays the native save load order, hover cell `(12,7)` and even idle phase, then compares the static logical 192x144 frame from `analysis/live-startup-20261030-162152` with Web. The pre-dark frame, post-`0x430480` frame and complete static panel are each exact at `0/27,648` pixels and `0` total channel delta. The verifier independently pins `1,320` icon indices, `768` bar-tile indices, exact name/header/HP bounds and all three bar centroids/counts. `analysis/live-startup-20261030-164756` also confirms all `104/104` observed native palette remaps. The dynamic capture `analysis/live-startup-20261030-182452` pins five value frames and four item frames. All nine panel-controlled regions are pixel-exact, including value rolling, item `+1..+4`, phase alternation, restored item1 and borders. The former first-frame `98`-pixel band is bounded to `(16,43)-(40,48)` outside the panel mask; same-parameter native runs `-182319` and `-182705` do not contain it, proving it is a non-repeatable scene/buffer transient rather than stable `0x450036` output. The verifier records `scenePixels=98`, `panelControlledPixels=0` and the exact half-open bounds. | Verified for all controlled dynamic panel pixels, branch/cadence and the excluded non-repeatable scene transient; arbitrary unit/value combinations remain open |

| Mode-4 slot 3 sortie and S_45 battle entry | `0x41973C` case 3, `0x41856A`, `DAT_004AE4C0`, `0x418E30`, `0x417ED2`, `0x4119E7`, opcode 13 status 7, opcodes 68/69/70/71/72/75, `0x413D13` mode 3, `0x44CC85`, `0x442890`, `0x442613` | The slot-3 save completes `R_45` segment 0, advances to segment 1 and executes event branch `1/6`. The native sortie index is floating window `3`; confirmation sets the event latch consumed by opcode 7. Web now advances exhausted EEX segments, follows status-7 completion through `0x418E30 -> 0x417ED2`, loads `S_45.EEX`, accepts the preapplied scenario setup opcodes, and runs `opcode 39 mode=3 value=45`. The live scenario records are expanded through the registered native `0x44CC85` path into actor slots, then battle state activates only after the S_45 setup body finishes. The focused E2E uses real story/party/sortie input and verifies `battleStarted=true`, map `45`, dimensions `40x24`, no unsupported opcodes/page errors, and the fixed native enemy slots `35..82` against `data/scenarios/native-units/S_45.json`. | Verified for the captured slot-3 save sortie, queue transition, setup execution, map selection, battle activation order and fixed main enemy roster; dynamic selected-party/reinforcement slots, later S_45 battle events and a live native post-sortie state trace remain open |

| Actor status indexed-color overlay | `0x43EB1F`, `0x43053E`, `0x41C2D0`, `0x406730`, palette lookup `0x42FCC6`; native 1,536-output matrix | The renderer consumes phase byte `0x004B3D0D`, gates status color on actor `+0x1E & 0x10` and phases 2/3, applies acted darkening first, then transforms each nonzero source index through the native lookup before palette expansion. The idle interval advances the same byte every eight 50ms ticks; unit-selection, attack-preview, strategy and victory paths call the registered `0x406730` increment. Terrain replacement 26 now also selects its fire frame from this byte instead of an independent wall clock. The focused E2E sets status, acted flags and phases on one real slot, verifies ordinary phases 0/1 and status phases 2/3, and composes all seven status masks in both parities across all 58 captured Spalet records (`812/812` cases) from raw `Mark.e5` rows. Icon-free and icon-bearing renders use the identical status/phase actor frame so the status-bit-2 idle-frame change cannot create a false baseline. This exposed and fixed the `drawNativeUnitCell(unit,x,y)` icon-origin mismatch. | Verified for gate ordering, native phase source, idle cadence, event-driven phase writes, non-tint palette composition and all `812/812` live icon/palette mask-phase cases; other actor arts and presentation-time visibility states remain open |

| AI action-target preview | `0x441488 -> 0x45503F/0x4544D3/0x43F8BE/0x4539DC/0x454F10/0x453A40/0x453B13/0x45461C`, `0x43DC99`, `0x44049E`, `0x4404BD(modes 0-4)`, `0x42C646`, `0x406730`, `0x4064F1`, fixed seed `68341296` and slot-0 fixed seed | The session AI host awaits registered `nativePreviewActionTargets`; every camera step returned by `0x45503F/0x454F10` is committed through the live `0x4B4250` view, the transient cursor drives the renderer's attack overlay, and final cleanup resets the native cursor/range state. `0x42C56B` reads Canvas buttons through `0x425C0D`; the async `0x42C646` host preserves two-tick waits and click interruption, with wall-clock delay disabled only for automation fixtures. A focused E2E measures four real frames. `0x4064F1` is awaited inline after the real planned move presentation, `0x43DC99` dispatches the selected effect before the planner returns, and `0x44049E`/`0x4404BD` modes 0-4 use the registered 4x2 unit-information controller with live dependencies. The mode-1 `0x43BC4B(...,0,0)` branch is RNG-neutral and is covered by a unit test plus both fixed-seed AI turns. Deferred leaves are empty and focused/default/action-panel traces are present while AI turns retain all actor, occupancy, RNG and phase assertions. The 2026-11-01 4x2 `0x4404BD` frame includes the GDI text and gauges; Web now paints the complete 192x96 overlays at native `(432,392)` for mode 0 and `(384,728)` for mode 1. | Verified for awaited controller dispatch, camera intermediate commits, live mouse gating, two-tick pacing, click interruption, inline attack/effect order, complete mode-0/mode-1 row painting, default/ordinary/effect/reverse/item unit-information dispatch, range/focus/cleanup and both fixed-seed AI turns; exact same-state RGB closure for every dynamic mode, uncaptured effect-controller states and the correct nested panel layer remain open |

| MCALL dispatch-code strategy presentation | `0x425627`, `0x4217FF`, `0x402F7F`, `0x421879`, `0x403014`, `0x403262`, `0x40269B`, `0x4036A0`, `0x4025AE` | Dispatch codes `>=100` now open `MCALL00..08.E5` through the registered asynchronous-resource request rather than returning a synthetic success. The computed native client coordinate reaches the resource-frame pump, all 25 `MCALL00` frames render at two ticks each, the `0x403262` sound predicate emits one sound for the first frame, and the four-tick tail follows. `0x40269B` is modelled as the native record reset, not an advance. | Verified by the focused arena E2E for effect 3: `MCALL00.E5`, client `(408,416)`, 25 frames, sound `16` exactly once, trailing ticks `4`, and no page errors; the shared resource-layer/palette/strategy unit suites remain green |

| Weather strategy effect branches | `0x423B2F`, `0x44A1F9`, `0x4214BF`, `0x449F91`, `0x44A1D4`, MEFF entries `0x2D` and `0x34 + selector` | The Web controller now preserves both native branches. A changed weather state applies the native display-group update, waits for its centred MEFF transition, refreshes the weather surface, and then restarts the 500 ms timer. A default/unchanged branch plays MEFF entry `0x2D` and leaves the timer unchanged. | Verified in the arena E2E: effect 58 changes weather `1 -> 4`, plays entry `53`, then starts the timer in native order; a second invocation stays at weather `4`, plays default entry `45`, and performs no timer restart |

| Single-target strategy cursor cleanup | `0x423CC0`, `0x45461C`, `0x453B48`, `0x476882`, `0x4B4250` | The `0x423CC0` controller now passes the live native battle-view record into the registered `0x45461C` implementation instead of discarding cursor cleanup. The native mode-dependent size and coordinate branches run before the host presentation sinks, and the cleared coordinates are copied back into the live view record. | Verified by the focused effect-61 E2E: cursor `(9,9)`, mode 2 becomes `(0xFF,0xFF)` in both renderer and battle memory while the supported strategy completes without page errors |

| Strategy result resource ordering | `0x4224A8`, `0x422F0D`, `0x4B2C50` | Resource HP/MP arithmetic is retained through the presentation queue instead of being committed before target records are queued. The final native result then writes both actor fields and battle memory after target presentation, preventing the stale deferred record from restoring pre-cost MP. | Verified by the effects 61/63 E2E: effect 61 writes MP `30 -> 27`, effect 63 writes `30 -> 22`, and each trace reports `success=1` plus the matching `resultMp` |

| Strategy pointer target occupancy | `0x454003`, `0x435884`, `0x45533D`, `0x425627` | Browser target clicks resolve the clicked unit through the native occupancy table, not from sprite or hover identity. Geometric targets are positioned before `0x45533D` snapshots its target list, and the tests mirror friendly/class/status bytes into battle-record memory. Effects 10, 31/23, 57, 58 and 64/67 now exercise the real pointer-to-controller path. | Verified by the previously failing E2Es after correcting the fixtures to the native occupancy, target-list timing and record-byte contracts; direct and pointer paths now agree |

| Stat-fruit controller integration | `0x41D080`, `0x41C762`, `0x43F98E`, `0x41DC43` | The manual-item dispatch executes the native stat-fruit controller and updates the base attribute byte, rank byte, actor attribute state, consumable stock and acted state together. | Verified by the focused browser E2E for fruit 98 (`10 -> 11` base, `24 -> 25` rank, state `0 -> 3`, stock `1 -> 0`); the existing manual-item matrix also covers experience and promotion neighbours |

| E-partition story cursor | `0x410506`, `0x410470`, `0x410273`, slot-2 `Sv02E.E5S` | E auxiliary words 0/1 map to object `+4/+8`. `0x410273` uses `+4` as the EEX entry-table index and adds `+8` to recover the live cursor. The real story-load E2E pins `(1,819)`, segment 1 of `R_36.EEX`, and the captured queue cursor. | Verified for slot-2 story-load cursor restoration and codec round trip; the other three auxiliary words remain an explicit boundary |

| Action-menu eligibility and live target origin | `0x43D538`, `0x43DDE3`, `0x45533D`, range callers `0x407AF2/0x43F8BE`, affordability `0x4659F9`; live actor `+0x00/+0x06/+0x07/+0x0D/+0x0F/+0x14` and live character identity | Attack-target reachability now passes live source and target cost actors into the native geometry predicate. Attack, item and strategy target controllers receive the live source cell. Strategy-menu display/selection affordability reads live actor MP, and the command host receives live character identity. Cancellation snapshots the live actor cell/facing rather than the view mirror. | Verified by an arena E2E with opposite cached/live coordinates and MP: reachability uses the live adjacent cells, the controller receives `(9,10)`, cancellation origin is live `(9,10)`, and a strategy is rejected/accepted solely according to live MP despite reversed view values. The existing post-move cancel/occupancy E2E remains green |

| Presentation coordinate ownership | actor `+0x06/+0x07`; action-menu placement, strategy popup, unit-cell refresh, attack/removal/auxiliary overlays, status icons, attack effect and battle-text anchoring | All battlefield presentation anchors now derive from the live actor cell. The view mirror remains synchronized for compatibility, but stale mirror values no longer place secondary animation layers or menu geometry at the previous tile. | Verified by a focused E2E setting the live cell to `(5,5)` and the mirror to `(1,1)`; cell drawing paints only the live region. Existing hover, movement, attack presentation and strategy-menu suites remain green; both the complete attack bank/terrain and movement/special terrain matrices still pass |

| AI candidate view synchronization | actor `+0x00/+0x06/+0x07/+0x0C/+0x0D/+0x0F/+0x10/+0x14/+0x1E`; live character/equipment maxima and attributes | `syncNativeUnitViewFromLiveActor` now refreshes identity, current/max HP/MP, position, facing, status, acted/hidden state, art, equipment and derived combat attributes. AI candidate views therefore cannot retain a stale field when handed from planning into a later controller. | Verified by an arena E2E with conflicting cached id/MP/facing/HP/flags: the synchronized view adopts live unit id, MP `88`, facing `3`, acted/hidden flags and live equipment-derived maximum MP; the existing stale-cache AI planning E2E remains green |

| Manual-item and strategy live eligibility | actor `+0x0D`; character `+0x2B/+0x2C`; manual-item eligibility/dispatch `0x41C4E9`/`0x41DC43`; strategy execution guard | Manual-item use and strategy execution now reject an owner from live actor acted bit `0x02` instead of cached `unit.acted`. Promotion post-processing resolves the target character record from live actor `+0x00` rather than cached `unit.unitId`. | Verified by arena E2Es with reversed acted state: live acted rejects while cached false, cached true does not block a live-unacted owner, strategy execution follows the same live guard, and promotion updates the live character plus cached view after deliberately corrupting `unit.unitId`. The broader HP/MP/status/stat/experience promotion item suite also passes after aligning its fixture with the live acted contract |

| UI and text live-identity/visibility | actor `+0x00/+0x0C/+0x0D/+0x10/+0x20`; unit-info refresh, roster/party callbacks, hover names, target-resource title and battle-text signature | Browser UI callbacks that receive a native unit id resolve through the live actor table. Hover/target-resource/battle-text names resolve through live actor `+0x00` and the corresponding character record instead of cached `unit.name`. Participation and render visibility use live status, HP, flag `0x80` and visibility dword `+0x20`. The opening status text now computes its count directly from that predicate and no longer executes a cached-hidden legacy expression. | The right-click unit-info E2E leaves cached `unit.unitId=999`; the hover overlap E2E leaves stale cached names and/or unit ids; both still select the correct live unit/name. The target-resource panel remains `0/27,648` differing pixels and the battle-text panel remains `0/432x96` differing pixels. Party setup remains `272545/272545` exact, and ordinary attack/opening status tests retain their completion text |

| S00 termination live state | actor `+0x00/+0x10`; `0x44CC03/442AE4/442ABB/44A88A` battle termination paths | S00 victory requires both live boss ids and zero live HP; defeat requires the live leader id and zero live HP. Cached `unit.hp` is never a termination predicate. | Verified by an E2E that leaves cached boss/leader HP at `999`, writes live HP zero, and requires both `s00VictoryReady()` and `s00DefeatReady()` to become true; the ordinary-attack end-to-end path remains green |

| Target-resource live equipment | character `+0x2E..+0x34`; actor `+0x00`; `0x450036` item rows | Target-resource item presence, item glyph value and icon drawing now resolve the three equipped triples from the live actor's character record rather than `overlay.unit.equipmentSlots`. | A focused E2E clears cached equipment, writes live slot 0 as `(52,2,7)`, then requires both the projected triple and panel `itemValue0=7`. The native static target-resource panel remains `0/27,648` differing pixels with `0` resource-mask/pattern mismatches |

| Live battle-save projection | `0x41B16A`; actor `+0x06/+0x07/+0x0C/+0x0D/+0x10/+0x14/+0x20` | The S-partition patch now writes live HP/MP/coordinates/state class. Occupancy is rebuilt from live actor status, HP, position, flag `0x80` and visibility `+0x20`, not from `state.units` mirrors. | A save/load round-trip leaves cached HP/MP/coords/state at `(1,2,(0,0),99)` and cached hidden true while live values are `(77,13,(10,6),2)` and visible. The saved actor receives live values and occupancy slot 0 at `(10,6)`; load restores the same state and the existing E-partition round trip remains byte-exact. The independent all-slot verifier then rechecks native `Sv00..Sv09`: 10/10 slots, every actor field and occupancy accepted, with no character/E round-trip mismatch |

| Scenario-party projection live IDs | `0x41856A -> 0x409500`, `0x412230`; actor `+0x00` | `nativeProjectScenarioPartyIdentities` accepts a unit-id resolver and both session callers pass the live actor-slot identity. Party setup/sortie no longer assigns player-versus-ally role from a stale `unit.unitId`. | A focused unit case gives selected identities `0/3` while all cached ids are `997..999`; the live-id resolver must still classify the first two actors as player and the third as ally. Existing sentinel and low-12-bit identity cases remain green |

## Explicit open boundaries

- The battle host now keeps persistent and stably allocated unit slots in the
  `0x49CF68` table used by `0x427E77/0x427C37/0x429D71`. Non-unit records now
  occupy the same shared table, run through the native
  `0x428EB0 -> 0x426DB2 -> 0x426C6A` source-binding path, receive a PMAPOBJ
  workspace and participate in collection/order without being overwritten by
  actor allocation. Non-unit records now execute the registered
  `0x427A94 -> 0x42A2C4 -> 0x47E09B` battle renderer into a 640x440 indexed
  surface and compose only the flushed 48x64 region through the scene palette.
  The source-binding E2E constrains changed pixels to the record's final screen
  rectangle. A separate runtime opcode-48 E2E starts from a loaded battle,
  verifies the battle PMAP prerequisite, resolves `+0x10` as an absolute native
  source base, and constrains slot-22 Canvas changes to the same 48x64 region.
  Animation/pixel variants outside this shared renderer remain open.
  Opcode-50 path bytes, animation advancement and `0x42852F` direction-bit
  release are closed. See `native-battle-effect-source-binding-20261027.md`.
- The live native save-list path reached the real foreground list activation
  and rewrote isolated `SV00D.E5S`/`SV00S.E5S`; the earlier `0x464E1F` trace was
  correctly reclassified as `LVM_SORTITEMS`, not selection confirmation. The
  native resource-340 No button now returns 0 without a file write, while Yes
  returns 1 and immediately writes the partitions. See
  `native-save-dialog-callback-20261025.md`. Accepted and cancelled traces use
  the same fixed progress/save prompt; there is no distinct overwrite face.
  Web uses the same visible slot-number/description template and resource 340.
- Resource 340 now has a live native per-state oracle and the shared Canvas
  push-button path was corrected from themed to owner-draw. Other dialogs still
  need their own live focused/pressed/disabled captures where native state
  differs from that shared path.
- All 18 framed modal resources now have native active/inactive 31-pixel
  caption strips from offscreen `WM_NCACTIVATE` captures. Canvas selects the
  exact strip from a modal draw stack and switches all captions inactive on
  browser blur. S01 hashes both Unit Info states. Resource 166 now supplies the
  DWM close-button pressed state from a real pointer-down on an isolated
  Windows desktop: the face stays `#f3f3f3`, all changes remain inside the
  31-pixel caption, and the close-glyph minimum changes from `29` to `157`.
  Canvas reproduces the same 40% caption ink on pointer-down and only closes
  after release over the button; Unit Info samples all three states.
  `npm run verify:modal-pressed` pins the capture. Synthetic
  `WM_NCLBUTTONDOWN` remains invalid because `PrintWindow` is unchanged.
- `ui-dynamic-state-audit.md` enumerates the remaining ListView, tab,
  combo-box, edit/up-down, modal-caption and menu-state boundaries. Resource
  327/328 ComboBox enabled/disabled composites are now closed by live
  `EnableWindow` captures and exact S00 pixels; other states remain open and
  are not implied by the 32-resource inventory.
- Resource 279 ordinary-button faces, labels and bevel states now have a live
  GUI-thread oracle. Normal and hover are pixel-identical; Web matches the
  solid face and all four normal/pressed bevel colors and uses the dialog glyph
  source. A direct memory-DC call to `0x45BD05` proves both icon ends and the
  exact enabled/disabled labels. S00 hashes all eight opaque icon regions and
  the four 24x12 label rasters against the native output. See
  `native-action-menu-template-20261025.md`.
- The resource-166 live probe executes the game's `WM_DRAWITEM` parent
  procedure and captures all five tab text states. The Web selected-strategy
  crop now matches the native 691 black pixels exactly, including per-item
  counts `[88,105,120,184,194]`, all item rectangles and the 120px top-row
  span. Live keyboard traversal is verified and ported: left/right step without
  wrapping, Home/End select the endpoints, and up/down are ignored. The
  executable audit finds three `TCM_INSERTITEMA` and five `TCM_SETCURSEL`
  references but no `TCM_SETITEMA/W`; a forced `TCIS_DISABLED` probe also reads
  back state `8`. Individual disabled tabs are therefore unreachable in the
  shipped controller, and that absence is pinned by
  `native-tab-state-audit.test.ts`.
- The four even/odd/selected/unavailable chips now follow the shared native
  tile objects and live resource-325 output. Row colors outside the captured
  `0x13/0x15/0xAA/0x14` controller values still need their own oracle; Canvas
  must not substitute the expanded palette request for an arbitrary tile face.
- The S_01-S_57 checked-in native snapshots intentionally use the captured
  pre-map prefix boundary with the default party `[Cao Cao:0]` and zeroed
  campaign progression. The Web loader therefore must not infer a custom
  roster from unit IDs or character names. Save-slot S/D/E restore reconstructs
  active roster rows from the native actor/character tables. `0x48B350` is the
  runtime-only party-selection input to `0x412230`, not save membership; the
  successful slot-9 load proves it remains empty while the loaded battle is
  active. Manual-control authority is now taken from the `0x44E851` actor
  affiliation/status/flag predicates, not from this runtime party table.
- The slot-8 and deterministic slot-1 turn-transition differentials are closed.
  Native evidence corrected four porting errors now fixed in Web: `0x43C7D6`
  masks state byte `+0x1E` (not action byte `+0x0D`), `0x44DA7A` pass one uses
  the `0x4351C0` terrain relation (not occupancy), effect-57 random draws occur
  lazily inside eligible `0x4395AE`, and the runtime `0x4AE4E0` table includes
  all adaptation bytes. `0x43C975` also runs in the native status-prelude
  order. A new `--seed-rng` native run (`analysis/live-startup-20261026-151657`)
  fixed the seed immediately before end turn and produced 34 samples/eight
  actor fingerprints. Suspended native `0x43B50D/0x43BC4B`, the fixed-seed live
  run and Web all agree on 60%/99% chance, a missed actor-64 strike, 63 counter
  damage, and RNG boundaries `2851833902`/`3720083770`; the browser E2E is green.
  Older `MP 49/250 HP` observations came from a different random stream and are
  not a deterministic oracle for seed `68341296`.
- Slot 0's two-command native/Web boundary is closed. Runs
  `analysis/live-startup-20261029-101633` and
  `analysis/live-startup-20261029-112336` provide the fixed-seed command and
  follow-up actor tables. `tests/e2e/native-slot0-turn-two-parity.spec.ts`
  compares the complete loaded actor table, post-command table and follow-up
  table; visible/active actor fields; stable battle-state prefixes; the allied
  pass RNG boundary; and the reseeded follow-up RNG. The earlier `150402` input
  activation remains the diagnostic proving battle clicks reached
  `0x4263C5`; it is not needed as the state oracle. Other battle scripts, save
  slots and later turn sequences still require their own native end-turn actor
  and RNG samples before the full turn-progress matrix can be claimed.
- Slot 0 save loading restores all 27 type-zero Mark records through the native
  `0x44C188 -> 0x456DE6` split; slot 5 restores six GATE.E5 records. Focused
  E2Es verify every slot-0 marker/terrain byte and the first decoded slot-5
  Gate palette pixel. A fresh S00 page has neither markers nor overlays.
  Four 400 ms native Mark phases and their cycle order are verified in Web.
  The absolute host-clock start phase is not persistent state. The blocking text is the
  `0x405744 -> 0x40C02F -> 0x45965D -> 0x42D5F1 -> 0x42CB6D` combat phrase
  path, not opcode 44. The fixed-seed closure run `011223` proves the full
  ally actor table: `0x43BFAA` is lazy in the native damage branches,
  `0x4391DC` publishes the live maximum leaf and uses actor `+8` for its bonus,
  lethal repeat rolls still reach `0x406181`, `0x405D69` consumes Luck while
  `0x405CE6` consumes Agility, direction `+0x0F == 1` owns flag `0x08`, and
  `0x43AAFB` commits flags 2/4 only after the inline asynchronous `0x4064F1`
  presentation returns. The complete slot-0 fixed-seed E2E passes against the
  native post-load actor snapshot.
- The `0x42CB6D` battle phrase panel uses all eight captured `MARK.E5`
  resources, the native `0x12` solid text interior, `0x83/85/87` bottom and
  right edges, and the `0x80` closing edge. Source indexes are pinned in
  `native-battle-text-assets.json`, unit tests reject unmapped opaque indexes,
  and the focused E2E requires the white interior, black phrase, blue name and
  native geometry. This resource closure also corrected the shared `0x473202`
  edge offsets and selected/unselected branch. Full-panel pixel equality is
  now checked against a PrintWindow native frame with the same unit 211,
  portrait and phrase. Stable character-table identity prevents the pane from
  toggling between redraws. Battle body text now uses its traced `-16,width=8`
  glyph font and native 8px cells; the character name retains the smaller
  dialog raster. The final audit corrected that assumption: the name also uses
  the 16px game-font state. The shared GDI atlas now preserves all sixteen
  visual rows in its eighteen-row mask, and both expansion passes process the
  added rows. FACE palette decoding now masks native B/R/G channels with `0xF0`.
  The complete unit-211 432x96 panel matches the native crop at zero differing
  pixels; `npm run verify:battle-text-panel` pins the exact RGB surface.
  The same resources now cover `0x42D5F1` active speech, centered free text and
  the selected `0x42DE12` choice panel. Focused E2E checks `0x80/83/85/87`
  unselected edges, `0x13/18/1A/1C` selected edges, four-row free text and the
  `0x1ABC0` selected system-face tile. Choice press now renders the native
  `0x42E42B(param=1)` row color for two 50 ms ticks before returning its result.
  Free text `0xAC` and normal choice text `0x1F` expand from scene-palette
  R/G/B nibbles; the raw B/R/G `mapPalette` is not used as text RGBA. A live
  S00 capture corrected the former Web `0x3A` choice pen to the native
  `0x40EC84(0x1F)` call. The pressed-row `0x28` transformation remains on the
  separate two-tick selection path.
  The fifteen-frame `0x42FD5A` portrait dissolve now runs from the indexed FACE
  source and selected-panel destination at the native 50 ms cadence; input is
  gated through stage `1`. A native probe now matches all fifteen 5120-byte
  outputs byte-for-byte using FACE 185 and intentionally different source
  (`Spalet 54`) and destination (`Pmpalet 0`) palettes. This exposed and fixed
  the missing `destinationPalette` boundary in `0x42FD5A`. E2E still checks the
  complete Canvas stage sequence and pressed row. The latest real new-game
  capture records all fifteen composed-panel frames in
  `analysis/live-startup-20261029-201028`; the observer reads the active
  indexed DIB synchronously at `0x47E09B` and records 15 distinct surface
  frames, panel background and pressed-row artifacts. `verify_choice_panel_native.py`
  validates stage order and hashes. The
  capture exposed incorrect selected-panel color entries: `0x14/0x15/0x16`
  were white/white/light gray instead of native `208/192/176`. The native DIB
  palette confirms the corrected asset-local values, and a focused E2E locks
  the selected tile base. The fifteen aligned `432x96` panels are 94.2-99.5%
  exact under the stale `skipStory` palette and 100% after loading the observed
  PMPALET 70 runtime palette through `loadNativeCampaignMap`. The pressed frame
  also corrected the row treatment: native
  fills all `0x120x0x12`
  pixels with `0x28` and uses `0x12` for text, while Web previously recolored
  only the glyphs. A focused E2E now checks both the full-row background and
  white text. Cropped native stages and input records are checked into
  `tests/fixtures/native-choice-panel/`; the same E2E loads PMPALET 70 through
  `loadNativeCampaignMap`, verifies the raw palette and lookup byte-for-byte,
  and requires all fifteen Web panels to be 100% exact RGB.
- The Web scenario sweep completed all 58 scenarios with a live Canvas and no
  unsupported opcodes, unsupported effects, duplicate presented cells or page
  errors (`analysis/all-scenarios-web-1793237827943.json`). The expanded run
  `analysis/all-scenarios-web-1793251558671.json` also compares runtime identity
  with every pre-script native template: S01-S57 all retain map ID, dimensions
  and actor count, while actor and terrain mutations are classified by byte
  offset. This does not substitute for post-script native state/pixel
  comparisons; 33 scenarios visibly mutate terrain/occupancy after their event
  scripts and still need matching native snapshots.
- During battle text, dialogue or a native top-layer dialog, Web now disables
  every command controlled by `0x475B17` and keeps out-of-table command `104`
  available. This matches the live greyed-toolbar captures and is covered by
  the battle-text E2E.
- WASD/AI uses a browser event loop around native functions; blocking Win32
  message-pump semantics remain host adapters.
- Slot 1 weather state `+0x04` is closed for the deterministic turn boundary.
  Native calls registered `0x449F91` between the `0x44EEC5` turn-index write
  and the next `0x44ED93`; fixed-seed AI ends at RNG `3720083770`, the weather
  bounded draw is `4`, and the final state is weather `2`/RNG `735377899`.
  The former extra Web RNG draw came from hardcoding `0x406181` reaction depth
  `DAT_00492E04` to zero during a counterattack. Web now reads
  `nativeAttackTailCounter` and the slot-1 E2E matches prefix `2900011e02`,
  actors, occupancy, action order and both RNG boundaries. MEFF transition
  animation/timer remains a presentation-host boundary, not a state substitute.

Rows may only move to `Verified` with evidence that covers the stated behavior.
Visual similarity alone is insufficient.

## 2026-11-01 AutoDLL `ASave` battle-selection continuation

The AutoDLL import call at `0x44E0D9` was not an external save subsystem. Its
flags-dependent jump selects `Ekd5.exe:0x44E1D3` for the normal blocking battle
selection loop or `0x44E6EE` for cleanup. The continuation has now been
recovered from the live executable disassembly and represented as ordered
native transactions:

- `0x44E1D3..0x44E344`: message pump, selection refresh, hovered-slot update,
  unit-row refresh and focus-loss cleanup.
- `0x44E3A9..0x44E4B8`: primary poll, hovered `0x43DDE3` dispatch and the empty
  cell `0x45576D` branch.
- `0x44E4B8..0x44E5D0`: command-state `7`, secondary-click info/cancel and
  command-state `6` terminal request.
- `0x44E5D0..0x44E706`: command-state `5` return, `0x44CC03/0x44C601`
  post-action transaction, player-availability scan and cleanup.

The host passes `0x425AF0`, `0x4066E0`, `0x418C90` and `0x425AD0` through the
registered actor predicates. This closes the code boundary that previously
allowed the Web port to invent its own hover/click/action coordination. The
production same-unit click now enters `0x43D538` and then the resumable
`0x43DDE3` action-menu path, including live movement budget, menu enable bits
and action-row dispatch. Browser yields replace only the blocking message
pump; the focused action-controller E2E covers this production wiring.

Two input-routing defects were closed against that state machine:

- While `0x43D538` owns movement-cell selection, an occupied cell does not
  switch the selected actor; it takes the native invalid-target path and keeps
  the range active.
- The resource-279 action menu is modal. Canvas presses outside it no longer
  reach battlefield movement selection while the dialog is present.

Both rules are covered by focused S00 E2E cases rather than inferred from
visual similarity.

## 2026-11-01 resource-236 roster and detail parity

The resource-236 dialog is now compared against the same live native runtime
state instead of an older saved detail value set. The state-matched 2/7 pair is
`analysis/live-startup-20261101-154255/window-320-2.png` versus
`analysis/r01-s01-web-party-textshadow-2of7.png`. Its 599x455 client area is
now 271188/272545 pixels (99.50%) byte-identical:

- candidate grid: 100.00%;
- roster background: 100.00%;
- selected slots: 100.00%;
- details: 98.97%.

`tools/verify-native-party-setup-surface.py --fail-under 98` reproduces the
comparison and writes the region counts to JSON.

The fixes are based on native call paths rather than visual substitution:

- `0x45C119` maps movement art through `nativeUnitSpecialIndex(art, 0)` and
  copies `UNIT_MOV.E5` frame 6 at `+0x3600`. Five non-darkened candidate
  portraits now match the live native portrait bank byte-for-byte.
- `+0x10C` controls how many selected-area slot backgrounds exist; `+0x108`
  only controls which slots contain sprites. Empty native slot frames are now
  rendered.
- `0x46146F` bar brushes were captured from the `0x4AEB50` container and are
  stored in `data/mappings/native-progress-brushes.json`.
- Dialog controls retain `SS_LEFT/SS_CENTER/SS_RIGHT`, and dialog-font digit
  masks take precedence over the in-game 8x8 digit masks.
- `0x45C697` evaluates both native value groups: doubled character
  `+0x21..+0x25` above and equipment-adjusted
  `0x407126/407157/407188/4071B9/4071EA` values below. HP/MP/move use
  `0x40721B/40724A/40727B`.
- `0x40721B/0x40724A` return the clamped result of `0x47FA89`; they do not
  write character `+0x1C/+0x20`.
- The detail portrait uses the native full 64x80 draw at client `(414,21)`
  instead of stretching to 58x84. Its source surface is 5120/5120 exact.
- Progress bars follow `0x40A095` `StretchBlt(COLORONCOLOR)` semantics, and
  unfilled rows retain the client face. The GDI endpoint-aligned nearest
  source mapping is now reproduced explicitly instead of using Canvas
  `drawImage` scaling.
- `0x45CE6D` has no hover stroke. The host-added rectangle was removed. The
  unfocused resource-236 buttons also use the normal branch despite the
  `BS_DEFPUSHBUTTON` template bit.
- `0x45DAF5/0x45E3F9` now renders the two roster sort rows from the native
  surface rectangles, the `(5,7)` surface origin, the exact eleven-byte labels
  `部队属性顺` and `< 等级 >顺`, palette inks `0x12/0x18`, native tinting and
  black glyph shadows. `0x4306AA` now rounds its Win32 `MulDiv` channels
  instead of truncating them, and the black pass is the native `(+2,+4)`
  shifted glyph mask rather than a symmetric shadow outline.
- The sort rows now follow the native `0x45DF3C/0x45DFA6/0x45E002/0x45E063`
  press/capture/hover/release chain and invoke `0x45F7D0` to reorder the
  visible index array. Focused unit coverage checks capture loss and selector
  reorder; the R_28 E2E clicks row 2 and verifies selector `2`, row byte
  `0xFF` and released capture.

At the intermediate 99.50% checkpoint the remaining pixels were concentrated
in sort-row glyph/shadow pixels, portrait/control borders and a few
progress-control edges. The later resource-236 section records their closure.

## 2026-11-01 shared digit-mask regression closure

The static `0x450036` target-resource panel had regressed to 950 differing
pixels even though its background, icons and bar tiles were exact. The shared
`drawNativeFontText` path was applying general GDI/dialog metrics before the
`0x40F548` digit-table lookup, so ASCII digits incorrectly inherited a dialog
vertical inset.

Digit masks now take precedence and render with their native 16-row baseline.
`npm run verify:target-resource-panel` returns `0/27648` with zero channel
delta. `verify:target-resource-animation` retains zero panel-controlled
differences across all nine captured frames. Focused regenerated clients for
resource 279, resource 282 and KANKYOU remain at zero differing pixels.
`verify:parity-closure`, dynamic UI state evidence and the 113-entry
verification manifest all pass.

## 2026-11-01 resource-236 font-source and geometry correction

The shared text sink incorrectly applied the `0x40F548` digit-table preview to
dialog, tab, terrain and Combo fonts. Digit lookup is now restricted to the
in-game font; GDI sources retain their captured 18-row masks. The four
`digitYOffset=-6` host compensations were removed. This restored the full
resource-236 numeric glyphs without changing the already exact item-menu client.

Static-control text now begins at the control rectangle's top rather than being
vertically centered by the generic dialog text path. Disabled dialog-button ink
uses `#a0a0a0`, and `0x46146F` progress controls retain their native left edge.
The five upper resource-236 attribute values use the live right-aligned
geometry, and a 359-entry resource-specific client-face stipple fixture closes
the generic brush exceptions. Together these changes move the matched client
from 271188/272545 (99.50%) to 272545/272545 (100%). Candidate, roster,
selected-slot, detail, portrait, sort-row and button regions all compare at
zero differing pixels. A live `0x45E3F9` trace corrected the first row's final
GBK character from `值` to `顺`, and captured the ordered row copies:
`(300,244)/(300,244)/(302,248)` and
`(300,266)/(300,266)/(302,270)`.

Dynamic checks now cover the same dialog at initial `2/7`, confirmation-enabled
`5/7`, and sort-row 0/1 hover. The initial client is exact at `272545/272545`;
the other states are exact for roster (`118400/118400`), selected slots
(`51200/51200`), count (`3168/3168`) and buttons (`5481/5481`). Native captures
are checked in with hashes under `tests/fixtures/native-party-setup-states/`,
and `npm run verify:party-setup-states` is part of `verify:parity-closure`.

## 2026-11-01 maximized shell and active-S_01 HUD closure

The apparent `968x784` versus native `968x832` battle mismatch was a host
viewport error, not a missing battlefield row. The checked native window is
`974x881` outer and `968x832` client; the Web shell also resolves to
`968x832` when its host viewport is `974x881`. The former top-level `8px`
padding made the outer frame end eight pixels below either viewport, and a
small host viewport was being treated as the native work area. The production shell now
has no page padding and clamps the client height to
`innerHeight - 49`, where 49 is the measured native non-client height. A
focused E2E requires the outer frame to end exactly at the viewport for a small
host and requires the `974x881` host to produce the native `968x832` client.

The same-state S_01 capture also exposed two HUD state substitutions:

- `0x417ED2` advances the active script to `S_01.EEX`, but Web continued to
  derive the map label from the `scenario=0` entry checkpoint and displayed
  `颍川之战`. The HUD now reads the active `S_NN.EEX` transition; S_01 displays
  `汜水关之战`, matching the native capture.
- `0x44E0D9` brackets the unit action transaction with `0x449DE6(0)` and
  `0x449DE6(1)`. A selected player unit therefore has every toolbar command
  muted except command `104`; Web previously enabled the toolbar whenever the
  opening had completed. Selection and idle states are now checked separately
  in the S01 E2E.
- Native disabled toolbar icons are masks: ordinary ink becomes `#a0a0a0`,
  white highlight pixels survive, and the `#c0c0c0` color key is transparent.
  Web previously mixed the enabled colours toward grey, producing detailed
  but visibly different icons. The focused S01 E2E compares the rendered
  24x24 disabled cell against the native extracted strip.

  The native `ToolbarWindow32` transaction also exposed fixed geometry that
  the Web had flattened into the raw bitmap-cell dimensions. Live
  `TB_GETITEMRECT` on the toolbar HWND returns `[0,2,31,36]`, then advances by
  `31`; separator items are `8` pixels. The 24px bitmap is composited at
  `(3,7)` inside a `30px` visible face, not at the item origin. The Web now
  uses the same button advance, separator width, bitmap inset, 2px top item
  rect and two-pixel toolbar top border. A focused S01 crop now matches the
  complete 388x34 native compact-toolbar region and the 264x38 full-toolbar
  region at zero differing pixels, including separators, icon masks and group
  baselines. The same capture pins the 162x21 map-name panel and 130x21 turn
  panel at zero differing pixels after correcting their 1px/3px child-window
  offset and removing the non-native text outline.
  Disabled cells are extracted from the live native frames by
  `tools/export-native-disabled-toolbar.py`; the side-by-side source bitmap
  was not sufficient because Win32's disabled mask preserves a separate white
  highlight mask that is absent from the color-keyed PNG.
  `npm run verify:battle-toolbar` pins the 388x34 client crop and is part of
  `verify:parity-closure`.

The corrected capture is
`analysis/r01-s01-web-selected-slot0-974x881-canvas-v2.png`, with
`968x832` dimensions and the grey selected-unit toolbar. Full-frame RGB
equality is not claimed yet: the existing native player capture used the
screen `grab` backend. The observer now has a `client` backend backed by
`GetClientRect + GetDC + BitBlt`; a new same-state native client capture is
required before a whole-battle pixel gate is valid.

The screen-grab image exposed a 16-pixel vertical offset. The first attempt to
change the renderer origin while retaining the old range-fixture crop was
invalid and shifted the three 960x752 range fields by 550637 pixels. After the
range oracle was moved from `(0,56,960,808)` to `(0,72,960,824)`, the native
client origin `TOP=0x38` from `0x451AB5/0x44FA7E` produced exact range fields.
The `0x28` addition in `0x427A94` is an internal displacement of its projection
surface, not a second screen-space render origin. A raw client capture is still
required to compare the complete screen without capture conversion.

## 2026-11-02 S_01 actor phase, weather palette and aligned full canvas

The remaining S_01 sprite mismatch was primarily a comparison error rather than
a sprite-selection error. The native capture and the Web capture were taken on
adjacent phases of the global `0x4B3D0D` animation byte. Matching the exact
`Unit_mov` frame against the native client proves this directly: for example,
the selected enemy at world `(18,8)` is `mov-027` frame 5 with all 1221 opaque
pixels RGB-exact. Other isolated actors produce exact frame matches as well.

`tools/probe-r01-s01-web-actors.mjs` now snapshots the active actor records,
unit IDs, movement art, direction, selected frame and mirror state. The work
also added `tools/match-native-r01-s01-sprites.py`, which compares the captured
cell against the original indexed `Unit_mov` material at 48x48.

The weather panel had two independent host errors:

- `0x44A2FC -> 0x47e09b` draws the indexed Weather bitmap directly while the
  live surface palette is the `Spalet` scene palette converted from B/R/G
  nibbles. Web used `mapPalette`; the two palettes happen to agree on every
  colour index used by this captured weather frame, so the visible gradient
  error came from geometry/frame alignment, but the palette source was still
  the wrong native state. Web now uses the scene palette.
- The `216x50` child client does not start at the wrapper origin. The native
  frame begins at wrapper `(+1,+3)` and is enclosed by the Win32
  white/`#f0f0f0`/`#a0a0a0` client edge. Web had drawn the bitmap at the wrapper
  origin with no client edge.

Both rules now follow the native draw state. `native-battle-weather.png` and
the expanded `verify:battle-toolbar` gate compare the complete `218x54`
wrapper/client region. The compact toolbar, full toolbar, map header, turn
header and weather region all report zero differing pixels.

The aligned S_01 capture is reproducible with:

```text
node tools/capture-r01-s01-web-state.mjs --viewport 974x881 \
  --select-slot 0 --camera 0,48 --animation-phase 5 \
  --weather-frame 1 --hover-selected \
  --canvas-out analysis/r01-s01-web-aligned-hover-canvas.png
```

Against `analysis/live-startup-20261101-151700/native-player-selected.png`,
the complete 968x832 canvas differs in `1152 / 805376` pixels (99.857%
identical). The complete top 968x56 HUD, selected 48x48 hover cell and bottom
8-pixel strip are each at zero. Every remaining difference is confined to
`x=960..967`, `y=296..439`, the eight pixels beyond the 20-cell map width.

The same-state `GetClientRect + GetDC + BitBlt` capture was subsequently
obtained as `analysis/live-startup-20261102-015007/native-player-selected.png`;
its event records `captureBackend=client`. This proves the right strip is not a
screen-grab boundary artifact. The client capture selected slot 0 at world
`(19,9)`, and its actor pixels show animation phase group frame 4 rather than
the earlier capture's frame 5. After aligning Web to phase 4 and the same
weather frame, the complete canvas again differs only in the same
`1152 / 805376` pixels. The HUD (`54208`), all pixels inside the 20-cell map
width (`737280`), and the bottom band (`7744`) are byte-exact. The right strip
is native content, but its owning draw rule is still open; this evidence does
not close actor animation timing or effects outside the captured idle state.

The strip is deterministic across the independent runs
`live-startup-20261101-141356` and `live-startup-20261101-151700`: both contain
the same 1152 pixels. For the checked camera state it equals battle-map pixels
`x=0..7` from source row `screenY-8`, exactly for every one of those 1152
samples. That correlation is recorded as an open renderer/surface question;
it is not used to invent a hard-coded border or wrapping rule before the client
capture identifies the owning native draw path.

The 2026-11-02 client trace narrows the trigger further. Battle frames
`window-880-2.png` through `window-905-2.png` have an all-black right strip.
The immediately following `native-campaign-hover-unit.png`,
`native-campaign-hover-empty.png` and `native-player-selected.png` all contain
the identical 1152-pixel strip. It is therefore introduced after the native
input/hover transaction, not by battle initialization itself. The exact
off-screen dirty-surface state that produces it remains the owner boundary.

The same client-backed audit exposed two stale verifier crops left behind by
the corrected `TOP=0x38` origin. The `0x450036` static and animated target
panel verifiers still sampled at `(432,328)`; moving both to the native origin
`(432,344)` restored the full `192x144` panel to zero differences. The static
background, `0x430480` darkened background, name/header/HP bounds, all three
bar rows, all nine value/item frames and every panel-controlled pixel now
match. Frame 1 retains only the separately documented 98-pixel scene transient
outside the panel-controlled mask.

After those origin fixes, `npm run verify:parity-closure` completes without a
failing gate. A fresh 58-scenario browser sweep also completes every scenario
with a live canvas and reports no unsupported opcode/effect, duplicate
presentation cell or page error
(`analysis/all-scenarios-web-1793558367640.json`). A post-continuation rerun
`analysis/all-scenarios-web-1793632768862.json` again completes all 58 with
zero failures after the R_01 status-2 fix. This is reachability and
contract evidence only; the 33 scenarios known to mutate terrain/occupancy
after their event scripts still require post-script native snapshots before
their parity can be claimed.

Five 2026-11-02 isolated `--window-capture client` attempts were made. The
first four were rejected as oracles. The first
(`analysis/live-startup-20261102-000246`) omitted the
campaign-readiness branch. The second
(`analysis/live-startup-20261102-002353`) supplied that branch but omitted the
AutoDLL action trace on which the readiness transaction depends. A third run
(`analysis/live-startup-20261102-004426`) installed the trace and passed the
script's preceding story choices, but did not provide the party-selection
completion expected by the historical successful trace. A fourth run
(`analysis/live-startup-20261102-010805`) also supplied
`--select-party-candidates 7` but the helper selected the first enumerated
`id=1387` control, which was the rightmost 卖出 button rather than the
leftmost 出兵 button. The fifth run
(`analysis/live-startup-20261102-015007`) used the corrected leftmost-button
selection, selected all seven party members, reached the player turn, selected
slot 0 and completed a client-backend capture.

The observer now automatically selects
campaign readiness for non-battle loads advanced to the player boundary and
automatically installs the player-action trace whenever a player selection is
requested. It also opens the party screen by the leftmost sortie control. The
first four traces remain failure evidence; the fifth is the accepted client
oracle. The user's independently running native game process was not attached
to or modified.

## 2026-11-02 EEX actor action and right-edge cell refresh

The remaining S_01 ordinary client-canvas difference was traced to the native
EEX opcode 80 actor-action path rather than to screenshot capture or the
window border. In `analysis/live-startup-20261102-031409`, the eight-pixel
right strip is absent in `window-910-3.png` and present in
`window-915-3.png`. The intervening trace records
`0x45778F(unitId=101, actionType=10, presentationFlag=1, trailingWait=1)` at
sequence 2655 and then `0x45218F(x=18, y=5, columns=3, rows=3)` at sequence
2723. The action's clipped `0x451913`/`0x47E09B` calls at `x=912` and `x=960`
explain the exact `8x144` field at `(960,296)`.

The Web `EexEventHost.actorAction` branch had previously consumed only the two
wait flags. It now invokes registered `nativePresentUnitActionAnimation` and
replays its native ordering for camera centering, waits, `0x43EB1F` actor
drawing and `0x45218F` cell refresh. The renderer's new
`refreshNativeBattlefieldCells` sink uses the native flattened tile index, so
world columns beyond the 960-pixel map width wrap through the source rows
exactly as the original does.

The general Canvas clear also matched this native surface split. The previous
host filled the complete 968-pixel backing store black on every draw, which
erased the right surface as soon as a later HUD or selection refresh ran. The
renderer now clears the top band, the 960-pixel battlefield surface and the
bottom band separately, preserving the native eight-pixel side surface between
full draws. The actor-action E2E performs an additional full draw at camera
`(0,48)` after the refresh and still requires all `1152` side pixels to match.
The map blit itself is also clipped to the `0x270x0x300` battlefield before
drawing. A 1536-pixel-tall map no longer overwrites the black bottom strip
after the separate clear. A dedicated S01 E2E pins all `768x8 == 6144`
map-owned bottom-band pixels at black while allowing HUD/modal content in the
separate right column.

Native action art was then captured at high frequency in
`analysis/live-startup-20261102-040250`. `unitId=101` resolves to UNIT_SPC art
`135`; the middle draw `0x45137C(912,340,48,48)` matches resource frame 3 for
all `1023/1023` opaque pixels. The Web replay now loads the original indexed
UNIT_SPC resource and draws frame 3 for action type 10 instead of skipping the
middle frame.

The direct action 3..12 run in `analysis/live-startup-20261102-045258` also
closed the remaining action-art table at the source-buffer boundary. Action 8
uses mirrored UNIT_MOV `4/5/4/5`, then unmirrored `4/5/4/5`, in its first
eight draws. Its native copies change the same offsets before the second loop,
whose captured content is `2/3/2/3/0/1/0/1`. Web selects by the native
`45137C` call ordinal as well as the original surface offset. Actions 11/12
use UNIT_MOV frames 6/8/7 and mirrored 8 at offsets
`0/0x1000/0x2000/0x3000`; action 11 terminates on UNIT_SPC frame 4. The unit
test recomputes the exact captured FNV hashes from the migrated raw resources.
The action sink now applies the native terrain mask at both 48 and 64 pixels
and preserves `0x403B8F` attack-bank row mirroring. Actions 6/7 now also retain
the native typed-pointer step: `undefined4* + frame * 0x400` is emitted as
byte offsets `0/0x1000/0x2000/0x3000`, not `0/0x400/0x800/0xC00`.

Three layered checks were added:

- `tests/unit/battle-action-presentation.test.ts` pins the native
  `actionType=10` call as `0x45218F(...,18,5,3,3)` for an actor whose camera
  cell is `(19,6)`.
- `tests/e2e/native-battlefield-region.spec.ts` checks all `1152` pixels of
  the clipped right field against the original map surface and also drives the
  real EEX actor-action host path. It additionally pins UNIT_SPC art 135 frame
  3 against the native 48x48 middle-frame crop. All three pass.

`npm run verify:battlefield-region` is now part of `verify:parity-closure`.
This closes the terrain-refresh, clipping, map-index and captured middle-art
side effects of action type 10, plus the source-buffer identities for actions
8, 11 and 12. A production EEX browser matrix now drives actions
3/4/5/6/7/9/10/12 and pins every `0x45137C` surface offset, 48-or-64 draw
dimension, call ordinal and resource-availability result. The EEX host now
evaluates `0x43FC48` from live actor `+5` and the character table instead of a
cached view `art`; the matrix seeds stale `art=10` and still requires native
art 135. The auxiliary-presentation context uses the same live selector rather
than its view cache, and its movement type comes from character `+0x2B` rather
than cached `unit.classId`. Its origin and every actor coordinate now come from
actor `+0x06/+0x07`, hidden state from actor flag `+0x0D & 0x80`, and equipment
from the live character triples. The E2E leaves cached class/positions at
`0/0,0` while setting the live character class to 36 and live positions to
`(9,10)`/`(10,10)`; movement type 12 is still selected. Action 8's 16-call
two-pass sequence and action 11's ten-call bank sequence remain separately
pinned. Full screen-pixel comparisons across all action, facing and terrain
combinations remain open.

## Item action indexed readback (2026-11-02)

The `0x41C762` Canvas adapter no longer reconstructs a known target pixel by
reverse-looking up its RGB value. It first consumes exact unit/effect indices
from `nativeIndexedUnitRegion`, then validates battlefield indices against
`nativeBattleMapIndices` and the map palette. Only unknown host pixels use the
old reverse lookup, and that residual count is recorded per frame.

The focused S00 E2E now moves the actor onto a deployed `(5,5)` cell. All 16
target readbacks recover `1024/1024` exact indices with zero fallback. A second
browser test loads the controlled native fixture item, palette and target
indices into the real Canvas adapter and requires all 16 source, destination
and `0x42FD5A` output hashes to match the native trace. A complete live
full-screen capture remains open, but destination-buffer identity and blend
output are now browser-verified for this covered path.

## Overlap hover/click identity (2026-11-02)

The Canvas pointer path now carries the native topmost hover slot into
`Session.clickTile`, while `0x44E1D3 -> 0x454003 -> 0x435884` cell occupancy
remains authoritative for action selection. Previously the session selected
the first matching actor in state-array order. The E2E places two controllable
actors on the same cell, observes the native hover slot, sets that slot in
occupancy and clicks through the real Canvas pointer path. A second direct
call supplies the other hover slot while occupancy stays fixed; occupancy must
still win. This separates the NamePut hit path from the native action-target
path instead of conflating them.

## EEX area occupancy and status 2 (2026-11-02)

`0x45A80F` walks each rectangle cell through `0x435884`, so area effects now
receive the live occupancy table and resolve the occupying slot before actor
coordinates. Coordinate lookup remains only the compatibility fallback when no
occupancy table is supplied.

The opcode-30 runner branch previously called `0x413EF1` but discarded its
fixed return value. It now stops the current interpreter loop and propagates
native status `2`, matching the standalone handler and the semantic script
test. The S01-S57 scenario loader, full branch-execution audit and EEX unit
suite all remain green after both changes.

The opcode-8 runner similarly discarded `0x41431E`'s status `5` result for the
undefined `0x8000` parameter. It now records the opcode as unsupported and does
not call the script-mode setter. A focused runner regression covers this
condition in addition to the low-level handler test.

The same runner audit found and fixed the remaining status-5 sentinel drops in
party setup (6), wait (9), flags (11), positioned/conditional text (22/26),
unit visibility (27), cursor (31), terrain (33), UI parameter (34), music
(36), story-actor selection/text (43/44), map scene (48), character byte (53)
and text message (105), plus character flags/item slots/actor action or class
(59/62/80/82), actor movement (85), config bytes/text (86/87/103) and flash
targets (92). The opcode-76 appearance resolver now checks its three native
sentinels and returns status `5` before any actor transition. Duel
line/select/text/step/pose/control/begin (96/98-102/104)
also propagate status `5` instead of being discarded by the shared duel
adapter. The opcode-57 level-growth target now propagates its status `5` too.
A sentinel matrix now requires every handler's status `5` to appear
in `unsupported` without invoking its absent host sink.

The main `0x438308` movement search previously treated occupancy markers
`0x73..0xFE` as occupied. `0x435884` normalizes every marker above actor slot
`0x72` to `0xFF`, so these cells are free. The search now applies the same
normalization; a focused 3x3 propagation test covers marker `0x80`. Pointer
cell resolution and AI cell scoring now call the registered `0x435884`
lookup instead of reading the raw occupancy byte.

Range target-list relation checks now consume actor byte `+0x04` from the
session occupant snapshots instead of comparing slot ranges alone. This covers
`0x435D06`, `0x436586` and the effect target-list adapters while retaining
slot fallbacks for legacy fixtures that do not carry runtime actor bytes.

EEX area-effect target walking no longer falls back to stale actor coordinates
when an occupancy buffer is present but reports `0xFF`. It now follows
`0x45A80F -> 0x435884`: sentinel or high-marker cells select no actor, while
coordinate lookup is used only when no occupancy context exists. Focused tests
cover empty and `0x80` markers with a same-coordinate stale actor present.

EEX rectangle predicates now preserve both `0x45B4A5` gates: runtime mode must
be three, and selector `0x401/0x402` uses actor byte `+0x04` through the
`0x406710` semantics. The session previously omitted the runtime-mode gate and
derived `friendly` from byte `+0x05`; focused predicate tests and the complete
S01-S57 branch audit pass after the correction.

Canvas clicks are now strictly occupancy-authoritative through `0x454003`.
When `0x435884` reports an empty or high-marker cell, the hover/preferred slot
and actor-array scan cannot substitute a unit. The overlap E2E now also covers
an empty occupancy cell with a conflicting preferred slot, and the hover,
input-separation and native movement/attack E2Es pass.

`0x435B3E` target-kind-zero AI evaluation now also receives the live occupancy
layer. Empty and `0x73..0xFE` cells append the actor slot; a valid occupant
suppresses the origin target. This prevents stale occupant coordinates from
overriding the native cell lookup in the dynamic effect branch.

The same occupancy context now flows through `0x435D06`, `0x436586`,
`0x43652E` and `0x435AAD` target-list adapters. Empty/high-marker cells cannot
select stale occupants, while valid markers resolve the occupant by slot before
the `0x406710` relation comparison.

Right-click unit-information lookup now also follows `0x435884` occupancy.
With an empty cell it cancels selection even if a stale actor still carries
those coordinates; with a valid marker it opens the slot-resolved unit. A
focused browser E2E covers both branches.

The 16-bit effect-map word from `0x4270D3` remains an explicit boundary. It is
not interchangeable with the 8-bit unit occupancy layer: mapping every
non-empty unit slot to `0xF000` changed the captured opcode-50 path, so the
experiment was reverted. The encoding was then resolved from the actual PMAP
resource rather than from unit slots.

That PMAP boundary is now resolved from the actual resource. Scene byte
`DAT_004AC63D` selects PMAP resource `0x28 + byte` (falling back to `0x28`),
and `0x4270D3` reads the PMAP 16-bit word at
`0x10 + ((layer * width * height + y * width + x) * 2)`. All four Canvas
effect host callbacks now use this lookup. The opcode-48 allocation and both
opcode-50 path E2Es pass with the real PMAP words; `0xFFFF & 0xFF00` is not a
`0xF000` blocker and is covered by a focused unit test.

Both scene-background loading and mode-3 `reloadNativeMap()` now invalidate the
cached battle PMAP before presenting the next map, matching the reload
performed by `0x428857`; effect hosts cannot retain layer words from the
previous scene. The shared invalidation transaction clears the old effect
binding, runtime resources, path buffers/arena and target state, and marks an
in-flight binding for replay so a scene swap cannot commit stale PMAP results
afterward.

A corpus-wide EEX parameter audit parsed 117 files and 49,909 commands. Every
opcode has one tag sequence across all shipped scripts; no opcode varies its
parameter ordering. Repeated tags remain meaningful repeated fields in
opcodes such as 41/42/44/48/50/62 and retain their stream positions. This
validates the existing positional runner reads for the shipped corpus while
the opcode-76 path continues to read by native tag and preserve sentinels.

A static production-reference audit distinguishes registration from application
wiring. Session input now enters `0x44E1D3` through
`stepNativeBattleSelectionFrame`, unit actions enter `0x43D538 -> 0x43DDE3`,
and target modes enter the resumable `0x45533D -> 0x4541A9` pair. The remaining
boundary is not presence but breadth: asynchronous movement, item and strategy
completion still use `clickTile` coordination around these native transactions,
and not every campaign/action combination has an event-level E2E.

Action-menu cancellation through right-button pointerdown, contextmenu and
Escape now executes `0x45BCEA` exactly once before hiding the browser overlay,
so frame byte `+0x28` receives the native `0xFF` result. The existing
mouse-input E2E checks selection, event sound and the action-frame result
together.

Save/load list cancellation now restores native dialog field `+0x1C` to
`0xFFFFFFFF` before hiding through the cancel button, Escape or context menu.
This prevents a previously selected slot from remaining as the apparent
cancel result. The menu E2E checks the native field after cancellation.

Confirmed save/load activation now runs through registered `0x41AC86`. The
dialog record carries the native mode at `+0x26C` (`0` load, nonzero save),
the virtual `+0x20` gate runs before load/save, `0x465392` refresh executes
before the asynchronous browser host transaction, and `EndDialog` runs only
after host completion. The save-menu E2E checks the native mode field and the
full browser save/load actor/E-code round trip still passes through this path.

Action-menu refresh now enters through registered `0x45BCD0` instead of
calling its lower `0x45BC23` update helper directly. The frame `+0x04` value is
read by the native controller as contracted; mouse input, cancellation and
save/load E2Es remain green.

Action-menu presentation now opens through registered
`0x45E69A -> 0x45BC05`. The renderer display is the native `openDialog` host
sink, followed by the contracted `nativeConfigByte04` read. Mouse-cancel,
menu-sound and browser save/load E2Es all pass through this path.

The next-unit command now selects the `0x44E706` slot directly; a focused E2E
covers a conflicting overlapping occupant. The real toolbar entry additionally
checks the native state-seven transaction rather than only the slot helper.

## Battle startup transaction (2026-11-02)

Production Canvas loading now invokes registered `0x42B95E` after the real
context and extracted resources exist. The browser E2E requires the exact
20-call order from `0042b95e.c`, verifies the `0x004AC63C` reset, derives the
`0x47EC82` client height from the live `VIEW_H - 0x28` argument, checks the
native cursor-tracker client point `(0x140, 0xF0)`, and observes the nested
allocation, MARK, MMAP/FACE/IMSG and LOGO resource calls. The production host
also applies the native application-menu state, common-record word, GDI state
and cursor mode rather than treating the transaction as a trace-only hook.
`0x42B81B` runs through its registered active-window/client-threshold query;
at the startup center point it resolves to cursor mode `0xC` instead of the
former unconditional mode-0 write.

The root startup now replays the native presentation order rather than only
recording it: `PRESS.AVI`, LOGO publisher entry C with the native three-second
`42C540(1)` hold, `LOGO.AVI`, then LOGO entries 0/1/2/3. Cinepak/Indeo AVIs are
transcoded to VP9/Opus WebM because Chromium reports an unsupported demuxer for
the originals. The E2E requires a `0x55B21135` FNV-1a hash for the final
`640x400` chapter-LOGO region, exactly matching the native capture. Startup
video audio may be muted when browser autoplay activation is absent. A
non-skippable AVI still owns Canvas pointer input; its first browser user
activation unmutes and resumes the same video without changing the native
window lifetime. Because browsers offer no audible-autoplay guarantee before
that activation, this remains a host boundary rather than a claimed native
audio parity. Exact OS-level z-order of the original independent AVI Win32
window also remains open.
chapter-LOGO still is now composed after the battle HUD: the previous order
let the HUD overwrite the native y=40..55 band with black, changing the hash
to `0x1EA4DEB5`. Drawing the still after the HUD restores the full native
surface while action/dialog layers remain above it. The
`END.AVI` request from `0x42B7C6` and `OPEN.AVI` request from opcode-34
`0x42F754` now reach the same media host instead of being discarded. Native
`0x41F862` arguments are retained by the host. The `0x41F4BD` stop gate is
armed by its third argument or by a nonzero pacing argument; a pointer press
then pauses the skippable video and is consumed instead of reaching the game.
The startup E2E skips `PRESS.AVI` and observes the native mode/arguments/stop
state. `0x41F4BD` has no recovered keyboard branch. AVI-window z-order and
audio synchronization under browser autoplay restrictions remain open.

## Attack target modal (2026-11-02)

Attack-mode Canvas clicks now enter registered `0x45533D` instead of comparing
the clicked unit with the Web attack-target array. Browser input supplies one
`pollSelection` value; the native selector executes `425AD0`, `43F917`,
`4539DC`, `435884`, `406710`, cleanup and the `42B81B` cursor refresh. A real
pointer E2E first clicks the attacker as an invalid target and verifies the
native `0xFF` result, one invalid-sound path, unchanged action mode and an
unconsumed actor, then clicks the hostile unit and verifies its native slot is
selected and dispatched to ordinary attack. Manual HP/MP item controllers now
use the same selector with mode `4`, effect shape from live `425B50`, and
same-side/origin rules. Their E2E verifies the selected item slot and the
animation/camera/resource/HP commit order. Strategy clicks enter the selector
with mode `2/3`, the migrated effect shape and the native hostile/friendly
relation; the E2E covers a rejected self target followed by a valid hostile
target and verifies the effect controller receives the prevalidated slot.
`0x45533D` is now a resumable generator with the original setup, poll loop and
cleanup in one control-flow body. The first frame creates the target grid and
pauses; each browser click resumes the same continuation. Rejected clicks keep
the session active, while a valid target or cancel drains cleanup exactly once.
A unit test verifies one setup/one cleanup across rejected and valid polls; a
real-pointer E2E verifies right-click cancellation closes the active attack
session with exactly one `4539DC` cleanup.

## Captured action sprite matrix (2026-11-02)

The production action renderer executes all 52 animation calls captured for
actions 3-9/11/12, including action 8's two passes and action 11/12 mirrored
offsets. Their transparent masks contain `60,570` pixels and all RGBA pixels
match the migrated Unit_spc/Unit_mov/Unit_atk atlas frames with zero
differences. The separate action-10 fixture adds `1,023` exact opaque pixels
and is now also rendered by the production Canvas path in scenario 1 with
matching alpha and RGBA, so the action-frame total is 53 and the checked
opaque-pixel total is `61,593`.
Native screen-crop matches are used only for coordinates and mask provenance;
their palette varies with runtime scene state. Seven isolated natural new-game
frames now verify 25 distinct action frames across eleven units for actions
3/4/5/6/7/8/9 at the actual Web palette and terrain state: `18,773/18,773` opaque
pixels and alpha shapes match with zero RGBA differences. The fixtures cover
attack banks `0/1/2`, mirrored output, typed-pointer offsets
`0/0x1000/0x2000/0x3000`, and action-4/action-9 movement offsets
`0x4000/0x4900`. Action 8 covers both call passes and its four first-pass and
four second-pass source frames. The action-6 frame
identity is linked back through the `0x45778F` four-frame loop and `0x403B8F`
bank selector rather than the incomplete surface-pointer trace. A full screen
color matrix across every action, facing and terrain mask remains open.

### Counter-item panel origin regression and closure (2026-11-02)

An intermediate worktree mixed the `0x427A94` internal-surface displacement
`0x28` with the client battlefield origin `0x38`. That shifted the map and all
map-aligned cell layers by 16 pixels, which appeared as `19,161` pre-dark
background differences, `19,038` darkened-background differences and `13,988`
complete-panel differences. `0x454003`, `0x44FA7E`, the captured view record
and the pointer path all use `0x38`.

The client render path now uses `0x38` for the map, terrain markers, range
hatch, hover cursor, unit sprites and the `0x450036` frame origin. The
`nativeExactCanvasRegion` map lookup also uses that same origin; it no longer
falls back through RGB after reconstructing the wrong source row. The static
verifier returns `0/27,648` differing pixels and zero total channel delta for
the pre-dark frame, darkened frame and complete panel. All nine dynamic
panel-controlled frames are exact; native frame 1 retains only the separately
documented 98-pixel scene transient outside the controlled mask.

Three nested action traces are recovered from screenshots named after an outer
action: unit 235 and 334 action 3 `Unit_spc` frame 3, plus unit 146 action 4
`Unit_mov` frame 9. The extractor filters nested candidates by the action's
expected atlas/frame so underlying idle sprites cannot be mistaken for effects.

`data/scenarios/native-action-trace-coverage.json` audits every observed
non-synthetic `(unitId, actionType)` pair. All 16 observed pairs now have
renderer evidence: 14 whole-atlas fixtures and 2 terrain-clipped fixtures.
Unit 33 action 5/6 use art 126, direction 2 and cell `(12,5)`. The final
whole-field evidence now executes the native `0x4036F9` cell refresh before
`0x45137C`, selects the indexed `Unit_atk` bank frame, and composes terrain 26
from `MARK.E5 0x8BC0 + (phase & 3) * 0x900`. Both full `960x768` fields match
their native captures at `0/737,280` pixels; the action-5 field SHA-256 is
`68ddac2e12f351a32fa79ff57fa082a54ce0489bbc037a8b27405c5acaaf068b` and
action 6 is `458e52f3f07efb52af3eeec85bc0e7d91fc2692761342474b62830fc9cdbf552`.
Direct `0x45137C` source-buffer captures in
`analysis/live-startup-20261103-121730` and
`analysis/live-startup-20261103-122618` independently match the complete
`Unit_atk` frames. Other action/facing/terrain tuples remain open.

## Post-continuation scenario sweep (2026-11-02)

After the resumable target continuation, action frame expansion and media
changes, `npm run verify:scenarios-web` reran all 58 scenarios with
`failures=0`. Every scenario opened with its live canvas, no unsupported
opcode/effect identity, no duplicate presentation cell and no page error. The
full report is `analysis/all-scenarios-web-1793607973233.json`. This confirms
the shared changes did not regress loader/EEX actor, terrain or occupancy
state, but does not replace post-script native snapshot coverage for scenarios
whose runtime scripts mutate map state.

## Native runtime snapshot corpus (2026-11-02)

The checked-in `data/scenarios/native-runtime-snapshot-corpus.json` now indexes
all 581 complete live snapshots under `analysis/` by raw state, actor and
terrain hashes, with map-view retained as optional evidence. They collapse into
10 distinct endpoint groups on maps `0`, `31`, `41` and `45`. Two map-45
groups are command-109 fixed-seed terminals for seeds `987654321` and
`123456789`. Three groups match saved `S` state and 115-actor byte
streams exactly: slot `0` (map `0`), slot `1` (map `41`) and slot `8`
(map `31`). Three further groups differ from their saved endpoint only at
serialized byte `0x0B`, which decodes to runtime `0x4B3D08+5`, the idle
animation phase. The two remaining S00 endpoints differ only at slot `23`,
unit `235`, serialized actor `+0x0E`: status `3` versus `2`. This byte decodes
to runtime actor `+0x0C`; it is not attack mode or direction.

`analysis/live-startup-20261029-013420` records the actual lifecycle rather
than two unexplained endpoints. At seconds `65/70` unit 235 is status `2`; HP
falls `90 -> 10` by second `70`; at second `75` status becomes `3` while
position `(7,16)`, direction `3`, action mode `3` and flags stay unchanged.

The controller chain is now explicit: opcode 83 at `0x41557B` routes through
`0x45A80F/0x45A7B7` into `0x441744`, which calls `0x443120(actor,3)` to write
runtime actor `+0x0C`, then `0x43FD34(actor,0)` clears mirror bit `0x08`.
Web's registered opcode-83 handler, `retireArea` host, status write and mirror
clear implement the same chain.
The slot-8 browser E2E starts unit 235 at status `2`, sets actor flag `0x08`,
runs the area-retirement host, and requires final status `3`, cleared flag,
hidden state and occupancy `0xFF`.

`analysis/live-startup-20261029-013420` records the actual lifecycle rather
than two unexplained endpoints. At seconds `65/70` unit 235 is status `2`; HP
falls `90 -> 10` by second `70`; at second `75` status becomes `3` while
position `(7,16)`, direction `3`, action mode `3` and flags stay unchanged.

The all-slot save E2E records `0x4B3D08+5` immediately after the registered
`0x44F384` decode and before asynchronous map reload. All ten `S` partitions
match their serialized byte `0x0B`; later phase advancement is animation time,
not save corruption.

The same E2E now compares every one of the `115` runtime actor records for all
ten slots, including inactive/retired rows. Unit id, HP, MP, byte `+5`, x/y,
status, flags, attack mode and direction match all `1,150` decoded rows.
It also compares every stable `0x44F384` mapped state field and all `250 x 5`
state entries. The time-varying idle phase remains checked at decode time.

`npm run build:runtime-snapshot-corpus` regenerates the index, and
`npm run verify:runtime-snapshot-corpus` fails if any snapshot hash or anchor is
stale. This supplies fixed native endpoints for the existing save/Web
differential suites; it does not claim that the 10 groups cover all later
campaign mutations.

## 2026-11-02 R_01 opcode-30 campaign continuation

The native trace analysis/live-startup-20261102-215112 records opcode 30
at R_01 offset 4756 returning status 2 and execution continuing at offset
4758 with opcode 20. Web previously treated status 2 as the end of the
entire branch, reducing the S01 party from seven candidates to three.

`runEexProgram` reports the next top-level command index and supports an
explicit campaign continuation mode, including nested conditional bodies.
Ordinary callers retain the status-2 stop behavior.
`r01-s01-campaign-resume.spec.ts` pins the 4756/30 -> 4758/20 transition,
party limit 7 and candidates `[0,1,5,6,10,11,12]`. With the captured
`0x45218F(18,5,3,3)` dirty-cell refresh and the following full draw, the fresh
S01 client surface is RGB-exact at `0/805376` pixels.

## 2026-11-02 action, terrain and status-branch audit

A branch-by-branch comparison against the Ghidra pseudocode found four
semantic mismatches outside the previously captured action samples:

- `0x45778F` case 2 selects different `UNIT_SPC` frames by actor direction:
  `[1,2,0,2]`, with direction 1 additionally passing through `0x41EE53`.
  A native slot-8 probe invoked action 2 at directions 0..3 and matched those
  four source buffers by FNV hash. `nativeUnitActionFrameSpec` now receives
  the live direction, and the browser test compares every direction against
  the corresponding explicitly selected resource frame.
  A companion action-1 invocation matched `UNIT_SPC` frame 4, confirming the
  existing mapping. The observer now hashes the exact `0x45137C` input and can
  override actor direction per diagnostic invocation.
- `0x45137C` selects the 48-pixel MARK table for every size other than
  `0x40`. The former helper used the 48-pixel table only for `0x30`, changing
  return semantics for other callers.
- The terrain-13 second `0x451913` draw copies or mirrors the selected
  `MARK.e5` foreground into the local actor surface. The helper had reversed
  source/destination and blitted the unchanged actor surface. Nonzero
  state-0..3 fixtures now fail if this copy is wrong; the local buffer also
  retains the native `0x1000` capacity for non-64-pixel first draws.
- `0x43EB1F` status mask `0x08` has a dedicated phase branch: even uses
  `0x1A3C0/x=28`, odd uses `0x1A2C0/x=4`. The former generic mapping used the
  odd resource and left position in both phases. The test now covers all seven
  non-empty masks and both phases.

The same audit corrected two false test oracles: the status-icon E2E sampled
the obsolete client origin `0x28` instead of the actual battlefield origin
`0x38`, and the terrain-13 E2E reconstructed expected colors from the rotated
display palette instead of the native B/R/G `nativeScenePalette`.

Targeted verification passed: `unit-action-art.test.ts`,
`unit-terrain.test.ts`, `animation.test.ts`, the action-2 browser test, all 52
captured action-atlas calls, 25 natural-color fixtures, all 32 browser
terrain-13 combinations, the status-icon E2E and `tsc --noEmit`. This closes
the corrected branches; it does not claim exhaustive native screen captures
for every later campaign palette, actor state or unobserved action instance.

### Mode-0 unit-information capture correction

The information-row observer previously declared
`--invoke-unit-information-row` as a Boolean. Every invocation therefore
recorded mode 1, including the frame previously used as the default-row
geometry fixture. The CLI now accepts an explicit `0..4` mode while preserving
mode 1 when no value is supplied, and both scheduling checks use `is not None`
so explicit mode 0 is not rejected as false.

`analysis/live-startup-20261103-000543` is the resulting real mode-0 capture.
It records `preview.rowMode=0`, native/client origin `(48,56)/(432,392)`,
dimensions `192x96`, and frame SHA-256
`13b17607b2a2a822fc17fda3d2b249a547b210a7490a01ec81d5e6a3997194a3`.
The browser E2E now restores the matching actor, character and map-view
snapshots, actor art/direction/status view fields and animation phase before
painting the default row; the loaded 20x32 terrain array is also checked
against the captured native terrain without differences.

The surface-read audit then exposed a host correctness issue: the general
`nativeCanvasIndexRegion` path discarded known native layer identity and
reconstructed every pixel through display RGB. Palette duplicates could turn
unit or overlay indices into a different picture even when the rendered RGBA
was correct. The host now routes the region through
`nativeExactCanvasRegion`: unit, effect, marker, range, gate, replacement and
story indices stay exact; map indices are accepted only when their palette
color matches the displayed pixel; RGB recovery is the final fallback.
`native canvas index recovery preserves exact unit-layer identity` checks all
known pixels of a 48x48 unit region against the exact layer.

The 4x2 rectangle also contains live battlefield cells around the panel. A
full RGB comparison therefore remains open until those surrounding cells and
their animation state are captured simultaneously. The mode-0 fixture is no
longer misidentified as the mode-1 attack-preview frame.

### Mode-0 unit-information indexed differential closure (2026-11-03)

`analysis/live-startup-20261103-025940` is the canonical mode-0 capture. It includes runtime `0x45119F`/`0x45111C` arguments and shows that both HP and MP are full-scale (`ratio=128`) on the first row invocation. `analysis/live-startup-20261103-031134` additionally captures the exact `0x40F279` input/output masks for the exposed glyphs and the `%4u /%4u` status strings.

Two earlier conclusions came from a repeated invocation whose pre-row surface already contained panel pixels and are revoked: the top-left `48x48` cell is not preserved, and resource `0x180` is not suppressed. The first invocation changes all eight cells, draws the red `0x180` heart, and keeps every glyph color in the indexed surface, including actor-name ramps `0x2A/0xAD/0xAC`. The Web host now executes those paths without the former preservation/visibility seams.

The terrain footer also had an off-by-one-cell porting error. Native `0x4404BD` uses `iVar5+0xC`; the Web value was the already-incremented `uVar9=iVar5+1`, so the equivalent relative cell is `textColumn+0xB`. The native trace places `浅滩/90%` at row-local x=`96`; the former Web path placed it at x=`104`.

Glyph shadow closure required preserving native call order: `0x40F279` receives the 16 visible glyph rows after the two-row font inset has been removed, expands them, and then blits on the 8px cell grid. Expanding the 18-row source first and cropping afterward shifted the outline edges. The final mode-0 indexed differential is `0/18,432`, including the surrounding battlefield cells. `analysis/live-startup-20261103-031944` records row-enter animation phase `7`; the earlier save snapshot byte was stale. `0x43E572` reduces that captured phase to idle parity `1`, which the E2E now restores before both the source capture and panel transaction.

The observer now accepts an explicit `--target-panel-source-slot`. Directing the full `0x441488` input transaction at a non-first actor faulted in earlier runs, which isolated the failure to that outer input state rather than row drawing. The diagnostic path invokes the exact default wrapper `0x44049E(actor)` for an explicit source slot. `analysis/live-startup-20261103-060224` captures slot `3`/unit `23` at `(432,248)` with `163/163` HP and `90/90` MP; `analysis/live-startup-20261103-061332` adds slot `4`/unit `15` with a different class/limit profile at `(432,296)`. The parameterized Web E2E matches all `18,432` comparable indices for both. This verifies three distinct live source actors and two row origins without claiming the full non-first-slot `0x441488` loop or all actor/value combinations.

Mode 1 has three independent row captures in
`analysis/live-startup-20261103-034430`,
`analysis/live-startup-20261103-090128` and
`analysis/live-startup-20261104-124644`. Each exports the pre/post index
buffers and preserves the exact character/actor/common/map/terrain input. The
row-time snapshot now preserves
the exact character/actor/common/map/terrain input. Adding the missing
target-resource offset `0x00` damage-gauge pattern reduced the diagnostic from
`2515` raw / `296` comparable differences to `43` raw / `5` comparable. Those
five pixels were the terminal `%` glyph. The cause was a second formatting pass
in the Web adapter for text already formatted by `0x440E89 -> 0x40FAA0`; the
second pass consumed the trailing literal `%`. After sending formatted bytes
directly to the native text state, mode-1 panel-owned differences are `0/18,432`.
Modes 1, 2, 3 and 4 now have independent row-time captures. The current
19-test matrix reports `rawDifferences=0`, `comparableDifferences=0` and
`preDifferences=0` for all mode-1 cases, including the loop-target slot-35
capture; modes 2, 3 and 4 also close their `18,432`-pixel rows. A literal
full-client screenshot for every modal mode at every work-area size remains a
separate presentation boundary.

The full-client mode-1 capture also exposed a save-load HUD defect. The
serialized battle header byte `S+0x02` stores `state[+0x02] + 1`; Web used that
header byte directly as the zero-based turn and displayed slot 8 as `3/25`
instead of the native `2/25`. `loadNativeBattleSave` now takes the current turn
and displayed turn from decoded `0x4B3D08+0x02`, and the native limit from
`+0x03`, after `0x44F6E6`. The captured S-partition matrix now expects native zero-based
turns `1,0,0,8,0,0,0,4,1,1` for slots 0-9. Mode-1 HUD assertions verify map
name `马超迎击战` and turn `2/25`; the complete row remains byte-exact.
The ten-slot S-partition test also requires `session.turnLimit` to equal the
serialized state byte `+0x03` for every slot, not just Sv08. The canonical
full-client fixture now restores the attack-range overlay,
native cursor cell and the client's reserved bottom strip. The deterministic
canvas frame is `0/805,376` differing RGB pixels against
`analysis/live-startup-20261103-034430/unit-information-row-window.png`, closing
the complete `968x832` mode-1 composition rather than only its panel. The
remaining presentation boundary is the same check for every other dynamic
modal mode at every supported work-area size.
The observer now exposes an in-process client-window RPC and captures a delayed
row-stage window in `analysis/live-startup-20261106-053604`. For mode 3 this
frame confirms that the row is not present on the root client surface even
after the row callback. The row therefore has to be composed as an independent
child layer over the root DC. `tests/e2e/native-save-roster.spec.ts` now does
that for both captured mode-3 cases: the direct row remains byte-exact, and the
fused 968x832 client is `0/805,376` differing pixels for slot 0 and slot 3.
`npm run verify:native-unit-info-composite` provides the standalone verifier.
The fixed-seed slot-8 terminal verifier now compares native `state[+0x02]`
directly with `session.currentTurn`; both are zero-based. Its separate HUD
label is `currentTurn + 1`. This removes the stale `stateTurn = turn - 1`
assumption from the four one-turn branches and both two-turn follow-ups.

### Action-menu controller preflight (2026-11-03)

The production adapter for `0x43DDE3` had multiple silent-zero stubs in its native preflight. The Web now resolves character level `0x4065D0`, live effect-table byte `0x409580`, equipment predicate `0x407A09`, actor/character identity `0x45F670`, attack-target availability `0x43E273` and the menu result writers `0x43E440/435110/435130/43E460` from live state.

`0x45BBA0` now executes the registered action-menu reset against `0x4B5E98` and `0x4B4250`; `0x40D9EE` scans the native 17-byte flag window; `0x453E32` executes the registered pending-view refresh; and `0x44A88A` drives the live battlefield/small-map refresh. The fixed arena action-controller E2E asserts native attack/item/wait flags `1/1/1`; Attack, Strategy, Item, Wait, movement-menu timing and zero-distance range clearing remain green.

### Slot-3/4 AI-style range surface closure (2026-11-03)

`analysis/live-startup-20261103-072221` is a new successful live capture of
slot `3`/unit `23` through `0x43DDE3 -> 0x43D538 -> 0x45218F`. The observer
must use `--capture-loaded-runtime`, `--seed-active-slot 3` and
`--force-native-input-window`; omitting the input-window option leaves the
source click outside the native input loop even though the battle surface is
loaded.

The captured actor mode `+0x0E = 7` produces control `+0x64/+0x68 = 1/0`, the
`0x3C` AI-style movement hatch, config byte `0x4B3D0D = 5`, camera `(0,0)` and
viewport cursor `(8,4)`. Web now reproduces the complete `960x752` field at
`0/721,920` RGB pixels with `36,069` blue / `1,267` red / `346` cursor pixels
and SHA-256
`784f40b9c34451709fa48d84e71382a078783cf8e858d761b9b7d5e667d39675`.
The focused E2E and verifier are `native-slot0-range-surface.spec.ts` and
`verify-native-slot0-range-surface.py`; the report is
`analysis/native-actor-range-surface-diff-20261103.json`.

`analysis/live-startup-20261103-073301` repeats the transaction for slot
`4`/unit `15`. The different actor geometry closes at `0/721,920` with
`45,552` blue / `3,818` red / `350` cursor pixels and SHA-256
`c078473328dc4735c6c017e829e8518e91371f4bcd26b4fa94610a180ec1cf18`.

### Natural action full-field closure (2026-11-03)

`analysis/live-startup-20261102-170354/native-unit-action-334-4-001.png` now
has a complete Web state replay from the same actor/character/common/map/terrain
snapshots. Unit `334` is slot `24`, art `64`, direction `0` at `(12,16)`;
action `4` consumes `Unit_mov` frame `9` at `0x4000` and draws at client
`(576,632)` with the captured camera `(0,192)`.

The `960x768` battlefield region, including the map, every visible actor,
animation sprite, status overlay, terrain clipping and scene palette, matches
at `0/737,280` RGB pixels and SHA-256
`fe3700301d58cab9a0147c5ee06326f62a47e54a55cc7f0f82bd18033c937fc4`.
The remaining whole-window differences are confined to the native/Web host
header and the eight-pixel client-edge bands outside this battlefield crop.
Reproduce with `npm run verify:native-action-screen`; report
`analysis/native-action-334-screen-diff-20261103.json`.

The other natural captures cannot be promoted from an endpoint snapshot by
matching only the acting slot and coordinates. `analysis/live-startup-20261103-125533`
now adds synchronized pre/post state for 18 natural action pairs, including
units `146/210/234/474/477/484`, at the first three screen frames. The state,
actor, map-view and terrain hashes remain stable across each sampled frame.
This closes the former missing frame-time state boundary, but not whole-field
RGB: replaying those states still requires the action-time pre-rendered map
surface and palette layer, which are not represented by the actor/terrain
snapshots alone. The existing atlas-crop and direct source-buffer evidence
continues to verify the action sprites; uncaptured surrounding-scene state
remains explicitly open.

### Synchronized action input and output surfaces (2026-11-03)

`analysis/live-startup-20261103-175314` recaptures the same action sequence
after extending the runtime snapshot path to include the live indexed working
surface. It contains 54 pre/post working-surface pairs and 97 raw
`native-unit-action-frame-buffer` payloads. Every payload length equals its
captured width x height and its FNV-1a hash matches the native draw event hash.

Thirteen changed pre/post pairs have frame draws between their timestamps, and
every changed battlefield pixel lies inside the union of those native action
rectangles (`outsideActionRectangles=0`). Five representative surface pairs
were independently converted with the captured display palette and match the
native `968x832` screenshots at `0/791040` battlefield pixels. This closes the
missing action-time pre-surface layer as an evidence input. It does not yet
claim full action-sequence replay: the captures surround renderer batches, so
the Web replay must consume the same ordered blit buffers rather than infer
frames from screenshot timing.

Reproduce with `npm run verify:native-action-surfaces`; report:
`analysis/native-action-runtime-surfaces.json`.

### Non-first-slot action-preview loop closure (2026-11-03)

The observer now supports `--invoke-full-action-preview`. Together with
`--target-panel-source-slot 3 --force-native-input-window`, it executes the
complete native `0x441488` mode-0 two-pass loop rather than bypassing it with
the direct `0x44049E` wrapper. `analysis/live-startup-20261103-080900` records
the preview entry, the `192x96` row transaction, the preview return value `0`,
and the post-loop range state.

The row SHA-256 is
`c9e07d2d3be8f8a253a1bd0239907f6b338fc254bf909c0d1adf8f365197b8d8`, exactly
matching the earlier direct slot-3 capture. The Web unit test now also pins
mode 0's two refresh passes, one `0x42C646` wait, one added attack-range call,
one cleanup call and the terminal `0x453B13`. This closes the non-first-slot
mode-0 outer loop. `analysis/live-startup-20261103-081030` performs the same
full loop in mode 1: the source row remains `c9e07d2d...7b8d8`, then target
slot `35` is committed with row
`dff59362ad5f7685b46d7a39cdbacd71eaf5cf6135724cce7119b0ddc1c778b3` and
preview return value `1`. That nested frame verifies
selection/invocation/return. A matching direct mode-1 capture in
`analysis/live-startup-20261103-090128` supplies the synchronized final target
row and matches Web at `0/18,432`.
A full mode-2 run in `analysis/live-startup-20261103-102117` returns `1` and
captures the final target row from the active indexed surface in the
`0x441488` return hook, before the application exits. The target row at
`(384,728)` is replayed over `unit-information-function-before.bin` and matches
Web at `0/18,432` raw, pre-comparison and comparable pixels. Modes `3/4` are
not branches of this function and belong to the direct
`0x4541A9 -> 0x4404BD` path.
The direct mode-2 row now also has a slot-3 source capture
(`analysis/live-startup-20261103-083735`) and matches the Web panel at
`0/18,432`. Together with the return-hook capture above, both the non-first-slot
row renderer and the full `0x441488` mode-2 loop are closed for the captured
source slot `3`, target slot `35`, effect `38` transaction.
`analysis/live-startup-20261103-084350` extends the same closure to effect `37`
and the effect-name branch, again at `0/18,432`.
`analysis/live-startup-20261103-084824` adds the mode-3 source-slot-3 /
target-slot-0 / effect-39 row, also exact at `0/18,432`.
Mode 4 item 87 and item 90 rows are exact for the same non-first source in
`analysis/live-startup-20261103-085349` and `085446`. Modes 0 and 2-4 now have
complete non-first-source direct rows; mode 1 has the source row and target
transaction but still lacks a synchronized final target crop.

### Unit-information gauge and work-area resize closure (2026-11-04)

The apparent `163/0` ability row in a synthetic raster fixture traced to a
real state-slot error in the registered `0x476B85` port. Native mode 3 clears
`local_40[local_40[10] + 5]`, the second `0x461448` operand, while retaining
the current value in `local_58`; Web cleared the first operand instead. The
fixed call sequence for the captured spirit row is now
`0x476B85 -> 0x4613F3 -> 0x461448(163, 0, 400) -> 0x46146F(mode 6)`, which
selects the native single-value text branch. Unit and E2E raster fixtures were
corrected from a synthetic mode-4 state to the captured mode-3 state.

Resizing audit also found that the shared Canvas-modal HTML hit layer was
centered directly in CSS. For an odd client/modal width difference this placed
the hit layer half a pixel away from the Canvas window origin, which native
`Math.trunc` centering does not do. `positionCanvasModal` now starts from the
same integer native origin and then applies host CSS scaling. The unit-info E2E
covers three host work areas, fixed `285x340` modal geometry, recentered hit
coordinates, no document scrolling and viewport-bounded height. The affected
item-overview E2E also now addresses the real toolbar command IDs
`104/105/40147/40150/40151` instead of obsolete pixel-shaped command numbers.
Verified with 27 focused unit tests plus the unit-info, modal-resize,
maximized-window and item-information Playwright cases. Exact whole-page RGB
for every unit-info tab and every dynamic work-area size remains open.
The static UI inventory audit now consumes
`data/mappings/native-live-window-overrides.json` for dimensions that differ
between a real game-process dialog and the older DPI-unaware synthetic modal
capture. `npm run audit:ui-parity` is green at 32 dialogs, 382 controls, one
menu, 24 cursor modes and zero open gaps, while retaining the conflicting
synthetic value in the manifest instead of silently rewriting it.

The root resource-166 progress controls `1376/1380/1381` now execute the
registered `0x4794A2 -> 0x4613F3 -> 0x461448 -> 0x46146F` path instead of
rendering their current values as plain static text. The native bordered
client bounds, one-pixel frame, actor HP/MP overrides, experience source and
mode `1/3/5` brush selection are preserved. The host's `GetSysColor(0x12)`
mapping was also corrected from white to black; the previous mapping made the
unfilled portion of a partial experience bar invisible.

The 8-to-10-row `COLORONCOLOR` brush expansion now selects
`round(y * sourceHeight / destHeight)`, matching the live HP rows. The full
HP control compares at `0/1,032`; the partially filled experience and MP bars
are at `23/564` and `9/1,032` after their foreground clip is extended to the
same native boundary. The remaining pixels are the native non-black text-cell
background under the black right-hand digits, not missing values or missing
brush rows.

Same-state replay now installs the captured slot-1 actor, character, common,
battle, terrain, runtime-mode and scene-palette snapshots before opening the
dialog. The replay selects all five real child pages and pins the four-line
status wrap, live portrait palette lookup, root gauge colors and tab resources.
Portrait caching is now keyed by `mapId:portraitIndex`; changing maps no longer
keeps a portrait rendered with the previous map's `SPALET` entry.
`npm run replay:unit-info-client` owns this path and writes the full report to
`analysis/native-unit-info-client-diff.json`.

The same-state replay exposed a live combat-stat substitution behind the
remaining resource-178 ability bars. The native values displayed by
`0x476B85` come from `0x43F4FE/0x43F595/0x43F5E3/0x43F631/0x43F67F`, which
apply the actor `+0x18..+0x1C` state multipliers to the equipment-derived base
stats. Web used only the unmodified bases. `nativeLiveUnitValues` now executes
those registered getters. The captured Cao Cao fixture therefore renders
`295/246`, `163`, `304/254`, `188/157` and `190/159` like the native client
instead of repeating the five base maxima. The complete five-page composite is
now `0` differences, and `npm run replay:unit-info-client` passes
`--require-zero`, so this cannot regress into an advisory report.

The biography and class-description statics were being vertically centered,
which moved the complete multi-line body down 13 pixels. They now use the
native top-left client text origin and CJK punctuation carry rule (a closing
`。`/`，` cannot start a line). The `WS_BORDER` client edge is also restored.
The page-3 biography body and page-4 class-description body now both compare
at `0/15,250` and `0/9,225`; extending the drawing clip by the native final
glyph cell removed the last nine right-edge pixels.

The root status static also has a one-pixel client inset. Web previously began
all four wrapped lines at the outer border coordinate, shifting the complete
text one pixel left and up. Applying the native `+1,+1` client origin reduces
the status block from `1,908` to `0/5,050` pixels after restoring its native
`WS_BORDER` edge. Because that block is shared by every tab, the complete
parent-client residuals now measure:

- page 0 resource 178: `11,151/86,769`;
- page 1 resource 179: `11,020/86,769`;
- page 2 resource 200: `9,844/86,769`;
- page 3 resource 205: `10,415/86,769`;
- page 4 resource 284: `15,028/86,769`.

The dominant fixed contribution is the native parent capture's 4,630-pixel
portrait omission for portrait index control `1076`; page 4 additionally omits
the movement and Effect child panes.

The resource-179 equipment image list uses the 32x32 member of each paired
Itemicon resource, not the 16x16 battle-item variant. The live 34x34 static has
a one-pixel border and a 32x32 client, so the large image is blitted 1:1.
Transparent icon pixels reveal the parent page's continuing system-face brush;
painting a solid static background was the remaining icon mismatch. Web now
resolves asset ordinal `n*2+1` only for this child page while retaining `n*2`
for battle item rows. All three complete 32x32 equipment icon clients compare
at `0/1,024` pixels, and the page-1 parent-client residual drops from `15,228`
to `11,020`.

The resource-200 strategy list's synthetic template recorded a 16-pixel item
height, but the live empty-row brush advances exactly 17 pixels. Correlating
the complete 48x48 `0x464599/0x4646AF` surface also resolves the brush anchor
to `(innerLeft-3,rowY+22)` in top-level client space. Web now uses the native
17-pixel row advance and anchor. A direct search over all 2,304 phase/parity
combinations selects the same `(44,37)` and `(44,6)` phases for the captured
odd/even rows in both native and Web, instead of the previous Web
`(47,15)`/`(47,32)` phases. The complete page-2 parent-client residual drops
from `31,666` to `9,844` pixels. The report header face, two-pixel ListView
recess and per-row column/right grid lines are now included. Four captured
17x118 empty-row regions compare at `0/1,770` pixels each. After correcting the
ImageList x-origin by one pixel and both text origins in the report cells, all
twelve complete row surfaces, including the six populated rows, also compare at
`0` differing pixels. The remaining page region is the report header glyph
bevel and root/tab chrome, not row geometry, text, icons or brush phase.

The native page PNGs are parent-window captures and omit custom child windows
(`SoldierChar` portrait, movement image and `Effect` attack grid), while the
direct child-HWND screen captures remain unavailable when the observer's
injected script is destroyed during a later load. The replay therefore remains
strong evidence for the parent controls, root gauges and page switching, but
it does not claim full-client RGB closure: exact bytes still need the missing
child-window surfaces plus the residual tab/status/list differences.

An additional in-process capture probe confirmed that this is a desktop
presentation limitation: BitBlt through the static client DCs
`1076/1018/1449` returns only parent face pixels, and BitBlt through the game
thread's `GetDC(NULL)` fails on the private `CodexNativePort-*` desktop. The
blank HWND images are retained only as boundary evidence, never as an oracle.
The remaining child pixels must come from their native draw-function inputs or
from an active desktop capture.

### Unit-info Tab compositor closure (2026-11-04)

The remaining unit-info Tab strip difference exposed a porting substitution:
Web rendered owner-draw labels over a hand-built bevel, but the native order is
the `SysTabControl32` item face, the `0x472000` `WM_DRAWITEM` callback, then
the system control's reflowed item chrome. The five reachable
`TCM_SETCURSEL` states are now exported by
`tools/export-native-unit-info-tab-strips.py` as exact `150x38` composited
strips. Canvas selects the strip from the live `unitInfoTab` state and still
owns pointer/keyboard selection and child-page switching through the native
geometry.

All five native/Web Tab regions `(125,5)-(275,43)` compare at `0/5,700`
pixels. The complete parent-client residuals dropped from
`11,151/11,020/9,844/10,415/15,028` to
`8,287/8,163/6,971/7,556/12,120` for resources
`178/179/200/205/284`. The verifier records a separate `tabStrip` result per
page. These residuals remain open because the native parent capture still
omits `SoldierChar`, movement-image and `Effect` child windows; this closure
does not claim complete unit-info client RGB parity.

The item-only strip did not include the rest of the `SysTabControl32` sunken
client frame. Canvas now paints the measured light left edge, two-column right
shadow and two-row bottom frame below the strip. The verifier checks all three
strips on every page and reports zero differences. This removes another 998
pixels from every parent-client page residual.

The equipment separator statics exposed a separate style-7 substitution.
Resource 179 controls `1444/1445` are `Static` windows, where style bit pattern
`SS_BLACKFRAME` paints one `#a0a0a0` row at the control origin. The shared
static renderer had treated them as captionless `Button` group boxes and moved
each row down six pixels while extending it by one pixel. The two complete
regions now compare at `0/137` each, reducing resource 179 from `8,163` to
`7,538` after the navigation state correction below. The subsequent shared
Tab-frame correction lowers the same page to its current `6,539` residual.

The resource-200 report grid exposed a color precision defect repeated across
every odd row. Native list separators are `#c0c0c0` on even rows and
`rgb(160,160,164)` on odd rows; Web had flattened the latter to `#a0a0a0`.
Both complete grid columns, `(226,61)-(227,267)` and
`(255,61)-(256,267)`, now compare at zero.

The history page exposed a missing Win32 extended style rather than a glyph
font defect. Its five base-stat statics use `WS_EX_RIGHT (0x1000)`; the template
adapter discarded `exStyle`, leaving every number at the control's left edge.
Right alignment is now resolved from native style data for all 49 captured
controls carrying that bit. The complete history-stats region
`(178,64)-(250,109)` compares at zero, and the resource-205 residual falls from
`6,413` to `6,109`. The full shop resource `327/328/329` client test passes
with the same renderer path.

The ability bars had a separate mode-8 compositing error. For values above the
current baseline, the native foreground brush covers the base interval and the
background brush covers only the trailing bonus interval. Web had drawn both
from the left, so the foreground overwrote the trailing colour. The
`0x476B85` host adapter now preserves the native split and its two trailing
interpolated columns. Four full-height colour bands are zero, and the
resource-178 residual falls from `7,144` to `6,842`; the remaining right-edge
pixels are text/separator masks, not fill gradients.

The replay's navigation buttons also exposed a fixture-state omission rather
than a renderer defect. Native `0x478688` enables `0x404` because the following
friendly unit-info record is present, while the snapshot replay did not
instantiate every friendly `state.units` entry. The replay now supplies the
captured `canNext=true` state before rendering. Both complete 60x20 navigation
buttons compare at `0/1,200` pixels, and the verifier records them separately.
The current five parent-client residuals are
`6,842/6,539/5,828/6,109/10,977` for resources
`178/179/200/205/284`; portrait and page-4 child surfaces remain the dominant
explicit capture boundaries.

### Dynamic modal and save verification batch (2026-11-04)

The focused modal verifiers were rerun sequentially against the current tree:

- environment settings client/non-client: `0/80,605` and `0` differences;
- action-menu client and 11 normal/hover/pressed/disabled states: `0/9,628`
  per state and `0/115,536` across the complete matrix;
- strategy-menu client: `0/36,784`;
- battle-text panel: native/Web pixel hashes
  `eca2045b...a01b5ade90` are identical at `0/41,472`;
- story speaker panel: native/Web pixel hashes
  `383d186a...c1114156` are identical at `0/41,472`;
- main-menu client and active/inactive non-client surfaces: all zero;
- strategy 68-row scroll, save-list 10-row keyboard and item-list 17-row
  keyboard verifiers report empty failure sets.

`verify:native-save-web` also checked all ten captured save slots. Every slot
reported no missing actor, no actor mismatch, no occupancy mismatch and no
character/event round-trip mismatch. This is evidence for the current captured
save corpus and its adapters, not a claim over uncaptured later mutations.

The battlefield side of the same batch is also exact for the checked states:
five `960x752` range fields (initial selection, attack targeting, slot 15 and
the slot-3/slot-4 AI-style surfaces) have identical native/Web pixel hashes,
including blue movement counts, red attack counts and cursor pixels. The full
S01 selected-client capture is byte-identical at `968x832`: zero differences
over the complete 805,376-pixel client, 54,208-pixel HUD, 743,424-pixel
battlefield, right eight-pixel strip and bottom band. The S33/S57 placement
verifiers also finish with zero actor, occupancy, config, placement-call,
compositing or error failures. Uncaptured later scenario mutations remain open.

The all-scenario Web entry verifier now loads S00 through S57 (58 entries) and
reports `failures=0` in strict native-identity mode by default. The report
records each scenario's native unit count, occupied cells, map id and entry
completion in `analysis/all-scenarios-web-1793759839678.json`. This closes
entry-time map, dimensions, actor count and occupancy loading across the
captured scenario corpus; actor-field mutations and later story execution are
still reported separately rather than silently accepted.

The full scenario-entry differential, not just identity smoke, now passes for
all 57 non-S00 scripts: `analysis/scenario-entry-parity-1793761066922.json`
reports `57/57` with zero actor-record, initial-actor, occupancy and terrain
mismatches, plus zero mismatches in every captured terrain command, EEX opcode
stream, dialogue, choice and actor-placement sequence. This closes the checked
in native post-map-opening bodies for the captured choice paths. Runtime state
after later campaign/AI progression remains a separate boundary.

The previously reported interaction regressions were rerun as one focused
eight-test batch: pointer-to-cell hover without a stale sample, hover mapping
after native client resize, battlefield scroll cell commits, suppression of
both range overlays during movement, action-menu suppression for the complete
movement animation, move-cancel restoration of origin/occupancy, edge-only
movement scrolling, and all 24 native cursor modes. All eight passed.
The two overlap regressions called out by the user also pass: an enemy move
clears its prior tile and never shares a final cell, while the captured slot-8
AI turn completes without overlap or stale occupancy.

The current party-setup surfaces are pixel-complete: full `599x455` client
`272545/272545`, candidates `44000/44000`, roster `74400/74400`, selected slots
`51200/51200`, detail `90480/90480`, portrait `5160/5160` and buttons
`5481/5481` all report 100%. Initial, confirm-enabled and both sort-hover
states report 100% for every checked region. The target-resource panel replay
has zero controlled-panel differences; its single 24x5 transient remains
outside the panel mask and is explicitly classified as scene state.

### Resource-200 and resource-205 child-page correction (2026-11-04)

The server-backed observer now calls `0x479B59` directly, shows the resource
166 parent, posts real tab clicks and records all five full dialog pages.
`analysis/live-startup-20261104-010331` contains the five `285x340` page
captures and per-page child visibility snapshots. Every page recorded the
requested Tab selection (`0..4`), so the images are not tab-strip-only or
same-page duplicates.
The color client capture additionally measures the active child at
`(2,38,144,231)` relative to its `150x273` Tab parent. Web had used
`(4,40,142,229)`, moving and shrinking every child page by two pixels.

The resource-200 page exposed a porting substitution: the Web had reused the
three-column resource-282 strategy popup. Native `0x4658C0` initializes its
controller with type tuple `[0,2,2]` and count `2`, producing only `策略名`
and `MP`; `0x4640CD` resolves the live `117`-pixel client to widths `[88,27]`.
Web now uses those two columns and no longer renders/truncates the popup's
effect column. The same live comparison showed that Web was using the generic
16-pixel glyph set for this child page; both header and row text now select
the captured 12-pixel dialog font. Empty and populated row slots also execute
the shared `0x464599/0x4646AF` parity painter with phase `(13,20+row*16)`,
replacing the former flat white background.

The side-by-side client capture also exposed the cash source. Resource 166
now reads `0x4B0770 + 0x0C` through registered `0x40E1D0` when unit id is zero,
matching `0x478688`; `session.money` is no longer treated as authoritative for
this modal. The checked scenario fixture currently contains zero, while the
captured progressed save contains `127725`, so the remaining cash difference is
classified as fixture state rather than a renderer substitution.

The resource-179 icon audit found the same static-control distinction:
controls `1410/1411/1412` are `34x34` outer, `30x30` client windows. Their
captured 16x16 ItemIcon bitmaps must be nearest-neighbor expanded into the
30x30 client; Web previously blitted them unchanged at 16x16. The focused E2E
now checks colored icon extents for all three slots, and their pixel bounds are
`29x18`, `25x25`, and `23x25`, proving the scaled resource path rather than the
old unscaled thumbnail.

The traits-page live control snapshot also resolves the runtime `0x477B62`
layout: `1018` is centered at `(8,4,50,50)` around its 48x48 movement image,
and `1449` at `(71,78,66,66)` around the 64x64 HITAREA image. These resolved
rectangles are now stored separately from the dialog-template values and used
for final image placement.

Resource 205's five upper controls were likewise using actor combat values.
Native `0x4783C1` calls `0x41DE30/41DEB0/41DE70/41DF30/41DEF0(character,1)`
and shows base abilities `82/92/98/80/84`; the Web snapshot now preserves that
character-record ordering. The same live window reports outer/client/origin
`285x340 / 279x311 / (3,26)`, replacing the previous `295x350 / (8,31)`
template. Focused unit tests and the complete unit-info E2E pass after the
correction. Exact RGB closure for pages other than the aligned ability-page
crop remains open.

### EEX placement audit and UI manifest correction (2026-11-04)

The full unit suite initially reported four failures. Three were the same
coverage defect: `nullEexHost` omitted the `placeActor` sink required by
opcode `85`, so S_33 and S_57 placement commands were counted as unsupported
even though the production session already implements that sink. Adding the
no-op fixture sink restores execution of all `2320` EEX branch bodies on both
predicate paths, all `1709` S_* branches, and the complete S_33/S_57 opcode-85
paths.

The fourth failure was stale evidence metadata. Resource 166 still referenced
the old DPI-unaware synthetic `295x350` capture while the live game and current
template both resolve to `285x340 / 279x311 / (3,26)`. The UI parity builder
now records the live `279x311` client capture with explicit
`nativeCapture.kind='client'`; other resources remain window captures. The
manifest remains dimension-checked without weakening the test to accept
arbitrary sizes.

### Unit-info child-surface oracle closure (2026-11-04)

The observer's `--capture-unit-info-child-surfaces` path now records the
actual source surface passed through native `0x47F41B` instead of attempting
to read the private-desktop destination DC. It also forces the active
`SoldierFace/SoldierChar/Effect` children through `WM_PAINT`, invokes
`0x477B62` with the live slot-0 character for the traits page, and records
the `0x41FC89` `UNIT_MOV`/`HITAREA` outputs. Capture
`analysis/live-startup-20261104-064424` produced all three usable child
oracles; the destination-DC captures remain excluded because they contain
only blank/private-desktop pixels.

The Web child surfaces now compare exactly against those independent native
inputs:

- `SoldierFace` 1076: `0/5,120` pixels at client `(0,7)` on every page;
- `Effect` 1449: `0/4,096` pixels at client `(199,122)` on resource 284;
- `UNIT_MOV` 110 frame 6: `0/2,304` complete client pixels at `(136,48)` after
  compositing the exported native movement base and sprite; the raw first
  frame is byte-identical to the migrated `resource_0110.bin` source.

The bordered static around portrait control `1076` contributes a 57-pixel
top/left frame. The portrait child overwrites all but the top rule and corner,
which Web had omitted. Drawing those native static pixels before the child
reduces every page by exactly 57. The resource-205 battle summary also used
`出击数`; the live control text is `0x51FA/0x9635/0x6570`, `出阵数`, and the
Web/raster oracle now uses that original string.

The parent-page composite using the captured portrait and Effect surfaces now
measures `0/0/0/0/0` differing pixels for resources
`178/179/200/205/284`; excluding the three native custom-child rectangles
also leaves zero. This is a real reduction from the
`6,842/6,539/5,828/6,109/10,977` parent-only baseline, but the report remains
`status=verified` for the captured slot-1 state.

The exporter additionally captures all five live `150x273` SysTabControl32
surfaces after `TCM_SETCURSEL`. Each surface marks the interior
`(2,38)-(146,269)` child rectangle transparent and retains the native tab
strip plus sunken frame. Drawing the selected surface after the child page
reduces every composite by exactly `161` pixels, from
`606/807/363/708/596` to `445/646/202/547/435`. All 63 visible control
strings remain byte-for-byte equal after this draw-order change.

The report list's invariant `119x19` `SysHeader32` surface is captured from
the live resource-200 page at full-client `(139,45)` and exported by the same
tool. Drawing it over the hand-composed bevel/caption pass, before the
data-driven strategy rows, reduces resource 200 from `202` to `60` pixels.

The remaining equipment/ability/traits residuals were traced to shared paint
order and brush-anchor issues rather than missing data:

- Resource-179 ItemIcon statics repaint their `0x4710C8` face in top-level
  client coordinates; all three icon regions now compare at `0/0/0`.
- `0x477697 -> 0x46146F(mode 5)` right-aligns its `MAX` text; removing the
  inherited three-pixel inset and using the native client edge fixes the
  equipment bars.
- The resource-200 `SysHeader32` capture remains invariant while row content
  stays data-driven; the page now has `14` residual pixels.
- The resource-205 battles control repaints its own system face before its
  text, reducing that page from `547` to `15` pixels.
- Root HP/MP/experience gauges use a patterned `GetSysColor(0x0F)` face rather
  than flat white. All three root gauge regions now compare at zero.
- Resource-178 ability gauges use the same face rule, and their partial
  foreground blits include the native trailing column.
- The resource-284 procedural page-brush exception was removed after child
  surfaces were independently closed; its exposed page now uses the same
  captured naked background as the other four tabs.
- The 1076 portrait static paints its exposed left border and bottom white
  client edge. The two WS_BORDER statics 1018/1449 likewise paint their
  exposed white right/bottom client edges.

The current composite residuals are `0/0/0/0/0`. The final closure also
included the resource-205 group face, ListView bottom-right corner, the native
dialog font's negative-bearing capital `M` serif, and the inclusive mode-8
foreground endpoint with a clamped even-odd middle hole.

The remaining 240/255 system-face differences are not a uniform page-brush
phase error. A complete-page horizontal phase experiment raised the parent
residual from `6,842` to `12,153` on resource 178 and from `6,109` to `13,850`
on resource 205, so it was reverted. The residual is concentrated in exposed
group-box/static faces and isolated glyph edges; changing the child-page brush
as a whole is not a valid closure.

The observer now also saves each visible `Button/BS_GROUPBOX` through Grab,
BitBlt and `PrintWindow` (`native-unit-info-groupbox-*`). This proves the
remaining face pixels belong to individual group-box painting, not to the
parent dialog capture. The control-only PrintWindow surface is retained as
structure evidence but is not promoted to a pixel oracle: thresholded text
placement matches, while the private-desktop capture path still differs in
face composition and disabled/font rasterization.

The page-state probe now reads each control's live `WM_GETTEXT`. A new
`npm run verify:native-unit-info-text` audit resolves reused control IDs by
page and compares 63 visible strings against the Web state snapshot. All 63
match, covering names, affiliation, class/level, cash, status, all equipment
labels/levels/effects, five base stats, class traits, biography, class
description and the battles `出阵数/撤退数` line.

Resource 178's six native `BS_GROUPBOX` surfaces now have reproducible
transparent face exports from
`tools/export-native-unit-info-group-faces.py`. Only native `240/255`
system-face pixels are retained; labels, borders and child controls remain
transparent and execute through their existing painters. The last movement
group's complete control residual drops from `404` to `11` pixels, and the
resource-178 parent-client composite dropped from `1,668` to `1,273` without
changing the other pages.

The observer can additionally hide every child control and capture the naked
144x231 page surface. All five tabs produce the byte-identical background
hash `2f648ef4044681ec5baf25e1ae36df18e14be22ecaf56b930faa85e5585016ec`.
Web now draws that captured background for all resources `178/179/200/205/284`
before their controls. The resulting complete composite and non-child
residuals are both zero for the captured slot-1 state.

### Slot-8 later-map runtime capture (2026-11-04)

An isolated native run loaded `Sv08*.e5s` in the background and captured the
stable map-31 battle state after the load path settled:
`analysis/live-startup-20261104-101137`. The 115 runtime actor records are
byte-identical to the S-file actor partition (`2,990` bytes), and the 640-byte
terrain snapshot equals the native map-31 terrain index. The captured state is
map `31`, `20x32`, turn `2`, RNG `352689921`, weather `3`.

The reusable verifier is `tools/verify-native-slot8-runtime.py`, now invoked by
`npm run verify:native-slot8-runtime` after all four fixed-seed Web branch tests.
Its current report is `analysis/native-slot8-runtime-validation.json` with
`status=verified`. The matching Web checks pass for actor/occupancy restoration
and all three AI turns without overlap or stale occupancy. The full
`verify:parity-closure` chain now invokes this command, so a later renderer or
turn-state change cannot pass the aggregate gate while breaking any branch.

A second isolated run, `analysis/live-startup-20261104-103806`, installed seed
`68341296` immediately before native command `109`. After the complete AI turn
the native final RNG is `536124073`, weather `3`, zero-based state
`+0x02 = 2` (displayed turn `3`), with 32
ordered active actors. The Web replay now installs the same seed and writes
`test-results/native-slot8-end-turn-web.json`; all 32 actor fields, RNG, turn,
side, bounds, occupancy and overlap checks match native. This closes the
captured later-map load and one deterministic acting-turn boundary.

A third hidden run, `analysis/live-startup-20261104-144823`, installs seed
`1804289383` before the same command. Its post-load snapshot has 32 unchanged
active actors, final RNG `236723988`, weather `3` and state `+0x02 = 2`
(displayed turn `3`). The Web
replay matches every active-actor field, RNG, turn, side, occupancy and bounds.
This closes a second deterministic no-action AI boundary.

A fourth hidden run, `analysis/live-startup-20261105-035814`, installs seed
`123456789`. It exercises a distinct acting/movement path: the final 32-actor
table and occupancy match Web exactly, as does RNG `231794730`. The final state
has weather `2` and zero-based `+0x02 = 2` (displayed turn `3`); 40 consecutive
terminal samples have one actor/RNG/turn fingerprint. During this audit the
older verifier was found to compare Web's displayed turn against weather byte
`+0x04`, which happened to equal `3` in the first two seeds. It now compares
`state[2] + 1` and validates weather independently. Later story mutations and
arbitrary subsequent AI actions on map 31 remain open.

A fifth hidden run, `analysis/live-startup-20261105-043545`, sends command `109`
twice with seed `68341296`. Its first finished turn matches Web exactly. The
second-turn comparison initially exposed six newly deployed slots
`1/2/5/7/9/11`: native placed them at `(0,0)`, `(1,0)`, `(0,1)`, `(2,0)`,
`(1,1)`, `(0,2)`, while Web used the old save-side coordinates near
`(18,29)`. Native `0x414F42` obtains those values through
`0x418DD0(0x492F90, slot)`, so the port had incorrectly prioritized a copied
`nativeScenarioConfigRecords` snapshot. All gameplay and serialization readers
now use a live view at `0x492F90 + 0x2044 + slot*0x40`. After the fix, both
turn snapshots match native actor-for-actor; the second turn ends at zero-based
turn `3`, weather `2`, RNG `2851833902`, with 38 active actors.

Making setup records live exposed a separate S07 resume-path omission. Its root
branch is loaded after opcode 39, and Web had only marked opcodes 70/71 as
"preapplied" without rebuilding their setup-table side effects. The resumed
scenario now runs the registered 70/71 handlers against the live table before
the post-map body. The first fix reduced S07 from 16 actor and 17 occupancy
mismatches to one actor and two occupancy cells; rebuilding the opcode-68 table
reset as well closes the final unit-2 placement, yielding zero actor,
occupancy and terrain differences. The complete 58-scenario Web matrix reports
`failures=0`, and the strengthened scenario-entry matrix is zero for S07.

### Scenario-entry choice evidence refresh (2026-11-04)

The prior choice-3 matrix compared Web against an obsolete "validated" native
capture directory and reported three one-byte residuals at actor `+0x0D`.
A fresh hidden-window capture of S07, S27 and S28 with the current
`0x441744 -> 0x43FD34 -> 0x45A7B7` probe order records the retirement-bit
writes and ends at `+0x0D = 0` for every target. Focused current captures are
in `analysis/native-scenario-entry-flagtrace-20261104`; their Web comparisons
are `scenario-entry-parity-1793762817137.json`,
`scenario-entry-parity-1793762839830.json`, and
`scenario-entry-parity-1793762849172.json`.

All `57` scenarios were then recaptured together with the current probe into
`analysis/native-scenario-entry-choice3-20261104`. The complete run is
`analysis/scenario-entry-parity-1793764387869.json`: all `57` scenarios pass
with zero actor, initial-actor, occupancy, terrain, terrain-command, EEX,
dialogue, choice, actor-placement and actor-command differences. This removes
the three apparent residuals without changing Web retirement behavior.

The same current probe was run independently for choice-1 and choice-2.
Choice-1 uses `analysis/native-scenario-entry-choice1-20261104` and
`analysis/scenario-entry-parity-1793765157118.json`; choice-2 uses
`analysis/native-scenario-entry-choice2-20261104` and
`analysis/scenario-entry-parity-1793766021642.json`. Each has `57/57` native
captures and `57/57` Web comparisons with zero differences across the same
field set. All three default choice branches are therefore current-version
closed for the captured post-map entry bodies.

The nine ordered multi-choice fixtures used by
`native-scenario-choice-parity.spec.ts` were also recaptured with this probe:
S33 `1/2`, S41 `1/2`, S17 `2,1,2,1`, and S42 `2,1`, `2,2,1`, `2,2,2`,
`2,2,3`. Each focused differential is zero, including the S42 out-of-range
fallback. The evidence directories are
`analysis/native-multichoice-20261104-*`; the corresponding reports are the
`scenario-entry-parity-1793766*.json` files. Arbitrary later story states,
unlisted multi-choice combinations and the remaining open areas above stay
outside this claim.

### Unit-information mode-1 outer-loop closure (2026-11-04)

The native observer now records `0x451913` surface origin, clip, draw mode and
draw value. Fresh direct and full-loop captures report identical icon blit
inputs: clip `[0,56,968,832]`, origin `[0,0]`, mode `7`, operation `4`
(`analysis/live-startup-20261104-124928` and `124644`). Web now calls the
registered `0x47E09B` pipeline through `nativeBlitSurface`; this preserves the
direct mode-1 row oracle at `0/18,432` for source slots 0 and 3.

The second target row produced by the complete `0x441488` loop now also
matches at `0/18,432` when replayed over the row-time `function-before`
surface from `analysis/live-startup-20261104-124644`. The former `081030`
354-pixel result was caused by cropping the target pre-surface with the first
row's coordinates. All three mode-1 pixel rows are now exact without a
row-specific clip override. The complete unit-information row matrix passes
after the shared blit change, now `20` tests across default geometry, mode
0/1/2/3/4 rows, the mode-2 full-loop variants and six distinct live source
actors. The added source slots `8/10/12` use live map-31 roster actors and all
three rows match `0/18,432`. Arbitrary remaining actor/effect/item/value
combinations stay open.

### E-partition script-flag closure (2026-11-04)

Native control flow identifies the E-partition `0x800`-word table at `+0x38`
as script flags: `0x4184B2` tests an entry, `0x4184D1` writes it, opcode 5
(`0x4117A1`) evaluates required/forbidden sets, opcode 10 (`0x415AD7`) clears
the first `0x100`, opcode 11 (`0x4142B2`) writes one flag and opcode 68
(`0x412230`) resets the resident table. Web now loads all 2,048 values into
`session.scriptFlags` and writes that live array back into the scenario object
before E serialization. The opcode-18 choice result is synchronized through
`+0x2038` and consumed by opcode 19. EEX runner case 40 now executes
`nativeEexRuntimeOptionHandler` and persists its value at `+0x203C`; the
`0x8000` sentinel remains a status-5 rejection. The codec unit test and a
focused browser E2E mutate flag `600`, choice result `3`, and runtime option
`9`, encode `Sv08e`, reload it, and recover all values exactly.
`npm run audit:e-partition-tail` audits all ten captured files and
`npm run verify:e-partition-tail` gates the report. The terminal
Unnamed fixed blocks remain outside this claim; no direct native reader for
the preserved `+0x203C` option exists in the reconstructed call graph.

The `+0x3D10` fixed block is now identified without guessing from its bytes:
`0x449CEC` performs the NUL/length check for save-screen list insertion,
`0x44F5BE` copies the block into the save summary, and `0x41B16A` writes it on
the non-battle save branch. It therefore stores the victory/defeat condition
text. The adjacent `+0x3D0E` byte is written by EEX opcode 69 / `0x4122F1`.
Current ten-slot evidence narrows `+0x3D0F` further: it is zero in every file
and has no direct reader/writer outside `0x417A54/0x417C84` serialization, so it
is recorded as a reserved serialized byte. Unnamed fields inside the 115
`0x40`-byte records remain the substantive open piece.

`tests/unit/native-call-graph.test.ts` parses every recovered pseudocode file
and compares called `FUN_xxxxxxxx` targets with the 2,749-address runtime
coverage registry. Restricting to callees that have pseudocode, the missing
registration count is zero. This closes the main-executable side of the call
graph gap and guards against adding a caller whose target is not registered.
Third-party resource DLL internals remain outside this evidence.

The restored-save browser test also exercises the real toolbar pointer path.
Resource 186 is opened by toolbar command `105`; the earlier stale test used
command `104` (end-game) and therefore never reached the roster dialog. The
fixture now resolves command `105` through `toolbarCommandAt`, uses its native
center, and verifies the friendly/enemy roster switch. This keeps save restore
and modal input closure in one browser gate.

### Campaign scene viewport origin correction (2026-11-04)

Native campaign/story mode 2 uses the `640x400` scene surface at client origin
`0x28`, while the battle range view keeps origin `0x38`. Web previously used
`0x38` for both. The full campaign-save branch test therefore reported
`166,535` differing pixels after resizing to the native `640x440` client: the
complete MMAP background had been shifted down by 16 pixels while PMAPOBJ
actors retained their native position.

`BattleCanvas.syncNativeWindowSize()` now selects `0x28` while a campaign map
is active and `0x38` for normal battle views; the maximized battle client also
retains its final eight-row reservation. The focused native/Web `640x350`
scene crop is now `0/224,000` differing pixels, all four floating command
buttons remain exact, and the real campaign predicate branch test passes.
The same run confirms hover and battlefield scrolling still use the active
origin. Evidence: `docs/reverse-engineering/native-battle-hud-port.md`,
`tests/e2e/native-save-roster.spec.ts`, and
`tests/e2e/s00-load.spec.ts`.

### Pointer-stride and state-surface closure (2026-11-04)

`0x43D538` takes `int *param_1`. Its restored expression
`*(byte *)(param_1 + 1)` is actor byte `+0x04`; Web had interpreted it as byte
`+0x01`. The resulting mismatch with `0x435884` occupancy explained both the
selected-unit action-menu failure and the apparent pointer/cell inconsistency:
the click cell was correct, but the selected actor's own slot comparison used
the wrong record field. The five matching reads in `0x43DADA` were corrected
with it. A static-stride audit of the other recovered pointer-typed battle
functions found a second error in `0x43AD1C`: its `uint *param_1[1]`
temporary-flag route test had been read as byte `+0x01` instead of `+0x04`.
The port now uses `+0x04`; a focused unit case sets bytes `+0x01` and `+0x04`
to different values and verifies that the native special-route call sequence
is selected from `+0x04`. The remaining audited `int *param_1` dereferences
already used native offsets `+0x08`, `+0x0C`, `+0x18`, `+0x1C` and `+0x04`
where required.

Three UI lifecycle defects were closed at their owning state boundaries:

- `0x460CB1/0x460EC2/0x461157` small-map Escape was blocked by the small map's
  own `role=dialog`; the modal arbitration now excludes that window and still
  defers to any separate open dialog.
- A follow-up `0x44D427` session resets its display turn to the native first
  turn instead of retaining the preceding session's monotonic display value.
- `0x42B95E` startup still/image presentation now has a generation token and
  an active-video abort hook. Loading a save increments the generation,
  cancels the pending media, clears the startup surface and restores the
  playable client geometry; the focused save-load gate is `968x832` with no
  startup surface.

The startup `640x440` client exposed a separate pixel defect in the toolbar
header rectangles: Web filled them with `#FFFFFF`, while the captured native
client uses `#F0F0F0`. The corrected full client comparison is now
`0/281,600` pixels for `tests/fixtures/native-startup-client.png`.

Focused browser gates now cover opcode 76 manual action entry, the small-map
Escape path, toolbar item-icon waiting, turn-two follow-up state, save-load
startup release, R_01 story portrait creation/presentation/dismissal, the
native story-record actor set, manual-item completion, actual attack HP/MP
damage fields, multi-target armor awards and debug-skip draining of an already
visible dialogue. R_01 media-only waits use the explicit `skipMedia=1` host
fixture; native media playback remains enabled in normal play. The AI decision
table additionally covers pending-target equality, hidden routed/fallback
terminals, and the special byte-`+0x04` route with bytes `+0x01/+0x04`
deliberately disagreeing. The associated focused unit gate is 95/95 across
action state, items, combat, stat settlement and AI; `tsc --noEmit` passes.
Independent later-story probes also pass R_28 party-setup/sortie and viewport
resize paths, the D/E script load routed through R_36, and the seven-slot
predicate-matching campaign-save matrix (R_36/R_45/R_43/R_36/R_01/R_45/R_02).

A fresh background native slot-5 load on the isolated desktop
(`analysis/live-startup-20261104-225011`) exposed a real non-battle-load state
defect: the native `0x4B2C50` actor table contains 115 empty records
(`unitId=0xFFFF`, every remaining byte zero), and the eight `0x4B2B98`
story-actor records are all zero. Web had cleared `state.units` but left the
previous battle records in live memory, which could contaminate later EEX
faction/signal scans. `loadNativeCampaignSave()` now clears both native tables
at the load boundary. `tools/capture-native-campaign-save-web.mjs` now dumps
the same ten native memory regions before and after story resume. For slot 5,
the post-load actor table and story-actor table compare at `0/4140` and
`0/96` differing bytes against the fresh native snapshot. The same audit found
that Web kept the decoded EEX scenario object in an unrelated JS allocation;
the native object lives at `0x492F90`. The session object is now an alias of
that native region, so every address-based EEX read observes the same decoded
fields and later writes. The seven-slot campaign-save gate verifies this alias
for every loaded story file. On the slot-5 native snapshot, all decoded bytes
outside the fixed interpreter header (`+0x00..+0x37`) and script-flag table
(`+0x38..+0x2037`) are exact; the remaining 20 header bytes and 14 flag-table
bytes are EEX execution writes made during the native capture window.

The separate `0x49CF68` effect-object runtime table is now memory-backed too.
`0x426824` constructs 129 `0x40`-byte slots and `0x428EB0` writes spawned
objects directly into that range. Web previously stored these objects in
detached JS arrays. Campaign composition now initializes the native slots with
`0x42AAF0`, aliases all 0x81 slots to native memory, and resets them only on a
new map-load boundary. The follow-up slot-5 recapture found three structural
defects rather than isolated field mismatches. First, `0x4297CA` installs scene
origin `(60,25)`, but later story scene loading rebuilt the objects with a
hard-coded `(0,0)`, shifting every projected object by `480x200` pixels. The
origin now comes from the registered `0x4297CA` constants at every rebuild.
Second, the campaign loader omitted the `0x41AD06` effect-table reload from
`D+0x2DA`; it now executes that load before character and scenario restoration.
Third, opcode 49 passed a synthetic opcode-2 predicate that was always true
instead of querying `0x40B922`. In story mode the native false branch executes
`0x428B22(actor | 0x1000)` to clear the map-effect record; Web performed neither
that clear nor its fallback and left identity `0x10B5` active. The runner now
routes story mode through the registered clear path and mode 3 through the
actor-retirement path. The corrected Web capture is
`analysis/campaign-slot5-runtime-mode-audit.json`. Active
records 0-6 match the native identities, coordinates, facing, 48x64 screen
rectangle and draw order exactly. The full 0x2000-byte slot image dropped from
118 to 89 differing bytes. The remainder is classified as host resource bases
(28 bytes), unequal render-pass counts in the previous-screen cache (28 bytes),
and inactive stale slots (33 bytes). `npm run verify:campaign-slot5-objects`
rejects any difference outside those classes while requiring the exact native
active-identity sequence. These are explicit open state boundaries, not claimed
exact.

The native roster overview had the same cached-view problem as the unit-info
modal. Toolbar command 105 previously populated HP, MP and battle attributes
from `S00UnitView` mirrors. It now reads actor `+0x10/+0x14`, live identity and
position, and character/equipment-derived class, level, experience, maxima and
attributes. Unit-info attack-range lookup also uses the live class byte rather
than the cached `unit.classId`. The battle-toolbar E2E mutates the first roster actor's HP in native
memory before opening command 105 and requires the rendered roster row to use
that live value.

The battle renderer had the same stale-HP risk. Its focus selection, native
render-order membership, idle/status overlays, small-map activity flags and
unit-cell drawing now read actor `+0x10` through the shared `unitHp()` helper
instead of cached `unit.hp`. A focused E2E keeps the cached HP positive, writes
live actor HP zero, redraws and requires the unit to disappear from
`nativeBattleRenderOrder()`.

Render coordinates had the same cache split. Focus selection, terrain lookup,
idle/action drawing, small-map units, hover anchors and the native
`0x49CF68` render records now read actor `+0x06/+0x07` through shared
`unitX()`/`unitY()` helpers. A focused E2E leaves cached `unit.x/y` stale,
writes different live actor coordinates, and requires both the render-record
coordinates and projected screen position to follow the live values.

The unit-info character lookup is now keyed from live actor `+0x00` instead of
cached `unit.unitId`. The initial modal, `0x479795` refresh and roster overview
all use the shared live-unit parser, so a stale view identity cannot select a
different character record from the actor actually being displayed.

The same renderer split existed for direction and secondary visibility state.
Directional frame selection and mirroring now read actor `+0x0F`; small-map
status flags read actor `+0x1E`; and render/hover membership treats status class
other than 2, actor flag `0x80`, or actor visibility dword `+0x20 == 0` as
hidden. Cached `unit.hidden` is no longer an independent render predicate.
Focused E2Es cover both directions: cached false with live flag `0x80` hides the
unit, cached true with live `+0x20 == 1` does not hide it, and live `+0x20 == 0`
hides it again. The E2E also invokes the production EEX visibility bridge with
unit id, show and hide values, requiring immediate render-order changes through
the registered `0x413C56 -> 0x418CB0` path. Dialogue speaker fallback is tested
with a unique name written only into the live character record while cached
`unit.name` stays stale; the production dialogue bridge must resolve the correct
live actor id.

The acted gate had the same cache split. Clicking a unit, opening a selection
and `canShowActionMenu()` now read actor `+0x0D & 0x02` instead of cached
`unit.acted`; the attack execution guard uses the same predicate. An E2E keeps
cached acted false, verifies the menu is available, then writes the live acted
bit and requires menu eligibility to disappear without a view-cache update.

Render identity now reads actor `+0x00` through the same `unitId()` helper used
by unit-info projection. Native render-slot matching writes
`0x1000 | liveUnitId`, battle-text character selection and hover/world lookup
also use the live identity. An E2E leaves cached `unit.unitId` unchanged,
writes a different live actor ID and requires the native render record identity
to follow the actor table.

Unit animation/resource keys were also derived from cached `unit.art`. Drawing
now runs the registered `0x406947` movement-bank selector against the live
character record and actor `+0x05`, then applies `0x40689A` special-index
mapping. Unit_mov, Unit_spc, Unit_atk, idle/action caches and writeback all use
the same live art key. The E2E keeps `unit.art` stale, changes the live
character class until the selected movement bank changes and verifies the
renderer key follows the character table.

Attack timelines, movement frames, target-resource class labels and unit-info
level text now read character `+0x2B/+0x2C` through shared `unitClassId()` and
`unitLevel()` helpers instead of cached view fields. The E2E mutates live class
and level while leaving the cached view unchanged and verifies both presentation
inputs follow the character table.

Animation frame selection and HP/MP gauges also used cached `unit.maxHp/maxMp`.
They now recalculate maxima from live character base values and equipped item
triples through `0x40721B/0x40724A`. The E2E changes live base HP/MP while
leaving cached maxima stale and requires the renderer inputs to change.

The auxiliary presentation adapter had retained two fallbacks into that mirror.
Native `0x43D108` resolves class movement type through `0x43B470(character)`
for every actor whose status class is 2, and actor `+0x0D` bit `0x80` is not an
input to that selector. The Web context now reads movement type and the
`0x43FC48` art key from the live character/actor even when that suppression
bit is set; it no longer falls back to cached `classId/art`. A cache-poisoning
E2E leaves cached unit id, class and art all invalid while the actor table and
character record remain valid, and still requires the native `UNIT_SPC`
presentation.

The action-controller `0x43FC48` host callback had the same implicit fallback:
when no actor argument was supplied it returned cached `unit.art`. It now
selects the acting unit's live actor record. Other character-derived fallbacks
for class and level use an explicit `0xff` missing-record sentinel instead of a
cached view value, so an invalid actor cannot silently restore stale gameplay
state.

The small map had also projected affiliation from cached `unit.side`. Native
`0x44A436` reads actor `+0x05`; the host now supplies that byte directly.
Changing the cached side to the opposite faction while switching live `+0x05`
between 0 and 2 produces different native palette tokens, proving the mirror
cannot control the overlay.

Movement presentation had one remaining cache read: `animatePath()` used
`unit.x/y` as the start of each native frame. It now reads actor
`+0x06/+0x07` at entry and after every writeback callback. A local cursor gives
host-only callers their previous view-only behaviour, while production movement
always advances from the actor table. The viewport-edge and terrain-mask E2Es
now deliberately leave the mirror stale and still require the native start cell
to drive camera scrolling and layer clipping.

Scenario-party projection also had a cached role test: it skipped rows from
`unit.side === 'enemy'`. Both session callers now inject live actor `+0x04`
affiliation (`>= 0x23` is enemy), alongside the already-live actor-id resolver.
The focused unit test keeps a friendly selected row and an opposing cached
`side`; the live affiliation must still classify the latter as an ally rather
than retaining the stale view role.

The native roster-overview host action sorted `state.units` in place while
building its rows. Opening a presentation dialog therefore had an observable
side effect on the shared battle-state array. The view now sorts a copy, and a
toolbar-dispatch E2E reverses the array before opening roster command `40147`
and requires the production order to remain byte-for-byte unchanged.

The production host for `0x43D538` also returned a placeholder zero for the
native `0x43F74F` movement-budget call. That fed a zero budget into
`0x438308` even when the live actor had move points. The callback now calls
the registered `nativeMovementBudget` over the live class, actor movement
tier, status flags and equipped item triples. The action-controller E2E
sets cached `movementTier=0` and cached status bit 2 while the live actor has
movement tier `4` and clear status, then requires a nonzero recorded budget
before verifying all four action rows.

Hover, dialogue and battle-text name projection still fell back to cached
`unit.name` when the live character record contained an empty name. The native
name path does not consult the view mirror. `nativeUnitName` now returns the
live decoded name, or an empty string for an invalid/empty record. The focused
E2E resolves the live speaker name and id, then clears the live name while
leaving `unit.name='stale-cached-name'`; the result must be empty rather than
the stale cached value. The main-window unit inspector, roster overview,
next-actionable-unit label, party-setup labels and unit-info fallback now use
the same live character-name resolver. The underlying live-unit projection no
longer substitutes cached `unit.unitId` when actor `+0x00` is `0xffff`; an
invalid live identity now fails explicitly instead of silently resuming an old
character lookup.

Direct S01-S09 resume had two independent setup-table contaminations. Web
replayed opcode 68 even though imported scenarios are already post-prefix;
that cleared S38 slot 0 setup dword `+8` before opcode 76 consumed its `0x08`
class-presentation bit. The legacy SvNN E-partition restore also replaced the
captured `0x492F90` setup table, changing S07 slot 52 from unit `119` to unit
`360` and preventing most scripted shows from finding their config records.
The direct-entry path now snapshots and restores the captured setup table around
the E-partition payload restore, skips the completed opcode-68 reset, and keeps
the 70/71 setup-record rebuild required by later opcode-76 events. S07 and S38
focused differentials both close at zero. The complete strong matrix
`analysis/scenario-entry-parity-1793830271413.json` reports `57/57` scenarios
with zero actor, initial-actor, occupancy, terrain, terrain-command, EEX opcode,
dialogue, choice, actor-command and actor-placement differences.

The slot-8 runtime matrix gained a fourth confirmed fixed-seed terminal.
`analysis/live-startup-20261105-063119` sets seed `987654321`; native and Web
both end at weather `4`, RNG `3195974038`, zero-based state turn `2`, 32 active
actors, and identical actor bytes, occupancy and bounds. The result is locked by
the focused browser test and `tests/fixtures/native-slot8-fifth-seed.ts`. The
verifier also now records `command_confirmed`; a same-seed capture without the
`confirm-post-load-command` event is rejected as
`analysis/native-slot8-fifth-seed-capture-rejected.json` because native instead
entered `0x44D427 battle-session-initialize`. This prevents an unconfirmed
modal path from being misreported as an AI parity failure.

A second confirmed two-turn native capture, `analysis/live-startup-20261105-064421`,
extends the weather-4 seed through another command `109`. Native and Web both
retain 38 active actors, zero-based state turn `3`, weather `3`, and RNG
`638681367`; all actor bytes, six reinforcement coordinates, occupancy and
bounds compare equal. The default slot-8 verifier now checks both two-turn
follow-ups, not only the original weather-3 replay.

A save/load audit of those live two-turn states found that the production save
path still used a partial actor/occupancy patch. Reload therefore reset the
zero-based turn from `3` to `1` and restored stale occupancy while RNG and unit
stats survived. `session.patchNativeBattleSave` now serializes the live native
battle state, all 115 runtime actor records and the current occupancy through
the registered `0x41B16A -> 0x44F5BE` chain. Both two-turn E2Es now save and
reload in-place and require unchanged turn/state-turn/weather/RNG, actor bytes,
scenario-setup hash and occupancy. The global RNG is not serialized by
`0x44F5BE`; a fresh browser session reseeds it. A DOM save/load E2E runs two
real end-turn clicks, saves through the dialog, reloads the page, and requires
turn, weather, actor bytes, setup hash and occupancy to match while deliberately
excluding the unsaved global RNG.

The window/resize regression batch exposed a party-setup roster mismatch.
Candidate and forced-party identities can reference characters outside the live
`0x4B2C50` battlefield actor table; Web nevertheless forced
`nativeLiveUnitName(unit!)` before checking deployment and threw on undefined.
The setup panel now resolves the character-record name first and uses a live
actor name only when present. The maximized chrome, hover-coordinate resize,
action menu, strategy menu, party setup, save dialog and no-page-scroll checks
then pass together (`7 passed`).

The mode-4 slot-3 save route now closes its native S_45 player-ready boundary.
`analysis/live-startup-20261105-093827` is compared byte-for-byte against the
full 512-record character table (`0x9000`), common record (`0x2A8`), 115 actor
records (`0x73 * 0x24`) and range view (`0x54`). All four regions report zero
differences in
`mode-4 slot 3 resumes through sortie and enters the native S_45 battle`.
The closure also verifies the native party default order `0,1,4,2,...` after
the two-stage level/class sort and the full selected-party identity list.

Two additional live probes provide the causal evidence rather than copied
final values. `analysis/live-startup-20261105-112933` watches character 2
`+0x2D` and records the `0x408950` write from `0x44EE71` during the first
`0x44ED93` friendly pass. `analysis/live-startup-20261105-114024` records the
`0x45503F` request as `x=19,y=1,width=1256,height=536`; this established that
the initial center uses the maximized work client, while the restored view is
968x536 and `0x455719` copies the final camera into `+0x48/+0x4C`.

This closes the captured S_45 entry state only. Later S_45 story branches,
non-captured formation choices, and the broader `later-story-and-ai-state`
matrix remain explicit open boundaries.

## Scenario-entry overlay records and S00 season state (2026-11-06)

The S01-S57 direct-entry fixtures exposed three pseudo-terrain mismatches:
S27 retained terrain `13` where native produced `27`, S30 produced `16`
instead of `17`, and S37 produced `23` instead of `26`. The offending opcodes
were not missing: all 199 S27 opcode-88 calls reached the EEX runner. Their
host writes were rejected because the 250 five-byte records at `0x4B3D21`
were zero-initialized in Web, while native `0x44D427` clears every record to
`0xFF` before the post-map body executes. `0x456140` therefore found no free
record and returned at its slot-search boundary. `expandNativeScenarioPrefix`
now applies the same pre-body record initialization.

The complete scenario-entry fixture suite now passes `16/16`, including exact
actor, initial-actor, occupancy and terrain bytes for S27, S30 and S37. No
fixture expectation was relaxed. S27's native capture
`analysis/native-scenario-entry/S_27.json` also contains 199 decoded terrain
commands and the resulting active overlay records, providing the independent
oracle for the dynamic writes.

The same turn-return audit found that `clearNativeTurnCommandState` was
clearing battle-state `+0x11`. Native `0x44D427` preserves this byte from the
prebattle global state, and the S00 terminal fixture requires season `1`.
Return-to-player control now clears only `+0x10/+0x16/+0x17`; the focused S00
opening test passes with weather `1` and season `1`.

Mode-4 campaign loading exposed a separate bootstrap leak. Native `0x41AD06`
does not read the S battle stream on its non-battle branch, and the captured
process has battle-state `+0x11 = 0` at that boundary. Web had eagerly loaded
the complete S00 battle page before the menu load, so it carried the S00 value
`1` into S45. The campaign-load path now clears only that stale bootstrap byte;
the subsequent scenario battle constructs the remaining state through its
native control flow. The default S45 seed, `987654321`, and `123456789` all
match the captured character/common/actor/state/map-view/battle-global regions.

The S45 hover differential also confirmed why cursor state needed an explicit
input boundary. During AI turns the renderer camera moved while the browser
pointer remained physically fixed; DOM dialogs could emit `canvas
pointerleave` even though native child dialogs keep the same input owner. Web
now retains the last battlefield pointer for in-application overlay changes
and updates the native hover cell whenever the camera is synchronized. The
focused native hover, resized-client hover, and battlefield-scroll tests pass
(`3 passed`). The 20261105 default capture lacked the newly added terrain
file, so the S45 test uses the byte-identical terrain oracle from the two later
independent captures instead of skipping that comparison.

## Unit-row pending flag and hover leave (2026-11-06)

A targeted rerun of the production hover path found that `0x4404BD` painted the
192x96 row but the browser host discarded the same transaction's
`0x453E81(view, 1)` write: the registered row renderer received a bounded view
copy, and `+0x50` was never materialized back into the live `0x4B4250` record.
The next empty-cell frame therefore observed `0x453E97` as zero and skipped the
native `0x453E32` cleanup, leaving stale unit information after the pointer
left the actor.

`paintNativeBattleUnitInformation` now copies its resulting `+0x50..+0x53`
state back into the live view. The focused
`battle hover runs 0x44E1D3 and paints the native unit row` test verifies the
actor-row paint and the empty-cell `0x453E32` clear in the same pointer path.
The resized-client hover, battlefield-scroll, mode-3 slot-0/slot-3 row and
mouse press/cancel regressions remain green after the change.

## Modal client regression sweep (2026-11-06)

The existing native-client verifiers were rerun after the save/HUD changes and
kept their independent oracles: action menu is `0/9,628` differing pixels,
settings is `0/80,605`, strategy menu is `0/36,784`, and the main-menu client
pixel hash is identical (`e303a377...97aa43cc`) with zero differing pixels.
These checks compare rendered client surfaces, not the presence of matching DOM
controls. Dynamic states outside each captured fixture remain separate.

### Shop character live modifiers (2026-11-06)

`0x47A64F` resolves an active shop character through `0x477ADC` and then uses
the actor current HP/MP plus the same `0x43F4FE/0x43F595/0x43F5E3/0x43F631/
0x43F67F` state-modified combat getters as unit information. The Web shop
detail had used character/equipment base values in both branches.
`nativeShopCharacter` now selects the live actor only in runtime mode three,
uses actor HP/MP/current combat values when present, and retains the native
character base getters when the roster record is not deployed.

The focused E2E first captures the base values, then writes actor state bytes
`4/4/3/4/4` and requires the 120% attack/defense/agility/luck result with
unchanged spirit, while HP/MP remain the actor's `77/13`.

## S45 two-turn and startup palette closure (2026-11-06)

The startup publisher still is not a second AVI. `0x42BC5F` blits `LOGO.E5`
entry 12 after `0x41E050(3,2)` selected `LOGO_P.E5` entry 3. Web had decoded
the still with palette entry 0, which produced the reported rainbow channel
swap. `loadNativeBattleLogoImages` now replays the native persistent palette
sequence entry 0 -> entry 3 -> entry 0, including the 690-byte entry-3 tail
retention and the subsequent shift/lookup build. `npm run verify:third-wave`
rebuilds all 640x480 pixels and matches every visible pixel of native cold
start capture `analysis/live-startup-20261106-101205` outside the capture
host's documented 80x64 black overlay. The full startup and chapter-LOGO E2E
suite passes.

The S45 two-turn capture `analysis/live-startup-20261106-091916` is now an
exact end-to-end oracle for both player turns. Deterministic seed `987654321`
matches the complete character table, common record, 115 actor records, state,
map view and global page. Three separate causes were corrected:

- `0xA50`-relative control bytes at `0xB4248/0xB42A4` had been partially
  mirrored. A hover transaction now commits the full native `0x70`-byte
  `0x4B4250` control prefix, and the test derives its pointer cell from the
  captured record instead of hard-coding the previous capture's coordinate.
- The maximized client used a seven-pixel non-client approximation. The live
  capture and Windows `AdjustWindowRect` both require eight pixels, yielding
  the native `1258x538` range viewport.
- `S_45.EEX` opcode 78 at offsets `8870/8928` is polled while group members
  enter two rectangles. Web executed it once, so only unit IDs 422/426 were
  updated. Mode-1 presentation is idempotent (`0x459D8B` only clears flag
  `0x80` and applies `0x48E380[1]`), so Web now polls those active rectangles
  while movement proceeds and stops after the captured turn settles. Units 423
  through 425 and 427 through 429 now converge to the native `+0x0E = 1`.

The focused double-turn E2E passes after ten animation frames, and the three
slot-8 two-turn regressions remain green. This closes the captured S45 two-turn
path, not arbitrary later S45 choices or the broader
`later-story-and-ai-state` matrix.

### S45 mode-1 polling cadence (2026-11-06)

The live S45 capture `analysis/live-startup-20261106-091916` records both
`0x4146D4` opcode-78 regions at EEX cursor offsets `8870` and `8928`. After the
story advance, each region is entered 46 times over the active animation
window. Excluding the initial story-wait separation, the observed interval is
typically about 100 ms (minimum `48.5 ms`, maximum `126.1 ms` in the active
burst), rather than one poll per display frame.

Web previously replayed the region on `requestAnimationFrame` for a fixed 300
frames. That was both faster than the native story loop and unable to restart a
settled poll generation when the same rectangle was re-entered after a long
manual story wait. `scheduleDeferredModeOneAreaPolling` now performs an
immediate `0x4146D4`-equivalent pass, schedules further passes at the native
two-tick deadline, and closes a generation after two unchanged scene-state
samples. The state hash covers rectangle occupancy and actor `+6/+7/+0C/+0D/+0E`;
movement callbacks still perform the exact per-step pass. Every later story
entry begins a fresh generation even when its rectangle parameters are
identical. The focused S45 E2E captures the poll trace and requires all four
story re-entry generations; the captured character/common/115-actor/state/map
view/global regions remain byte-identical apart from the documented live
animation-phase fields.

### S45 four-turn native expansion (2026-11-06)

`observe_live_game.py` now accepts `--post-player-followup-count` and emits a
distinct prefix for every pass:

- pass 1: `post-player-followup-command-109-*`
- pass 2: `post-player-followup-2-command-109-*`
- pass 3: `post-player-followup-3-command-109-*`

Each pass records characters, common record, all 115 actor records, state, map
view, battle globals and runtime actors independently. The capture must run
with `--force-native-input-window`; enabling the separate player-action trace
disables that input window when its snapshot ends, so the trace flag is not
part of the end-turn capture command.

Capture `analysis/live-startup-20261106-141338` used save slot 3, party count
15, seed `987654321`, and three repeated command-109 follow-ups. Its initial
45-second post-player sample was intentionally treated as transient (turn `0`,
pre-settle phase `7`); the stable turn `1/2/3` samples have RNG
`3195974038/638681367/965945604`. Passes 1 and 2 independently reproduce the
earlier capture's complete character, common, actor and map-view pages
byte-for-byte; only the documented animation/weather bytes differ.

The Web E2E now accepts a turn prefix plus follow-up start/end indices. Driven
through turns 1, 2 and 3, it reports zero character, common, actor and map-view
differences and zero unsupported AI leaves on every turn. State/global
differences are limited to the continuing eight-frame `+0x05` phase and the
four-frame `+0x18` weather phase. The focused run passed in `4.2m`, bringing
the captured S45 sequence to four player turns. It still does not prove
arbitrary later story choices or unrelated scenarios, so the
`later-story-and-ai-state` boundary remains open.

### S45 six-turn expansion and combat-unit identity (2026-11-06)

The stricter collector in `analysis/live-startup-20261106-163602` separately
accepted turns 1 through 6. A Web replay exposed a real parity defect at the
fourth terminal: the ordinary hit context built battle records with actor slots
in place of character/unit ids, so enemy unit 420 was evaluated as record 89
and missed an attack that the original resolved for 39 HP. The initializer now
carries the live `unitId` separately from `slot`, and `00405889` status checks
now use the attacker character record and the full 16-bit target id as required
by its pseudocode.

The expanded comparison now reaches the seventh terminal with zero character,
common and actor differences. The final corrections were the ASCII `'1'`
character-class comparison in `0043A1F4`, unit-id marshalling for the
`00407A09` reward callback, and the `00441744` character `+0x29` retirement
counter. Capture `analysis/live-startup-20261106-194236` supplies native
attack contexts for the full replay, including the MP-shield strike
`95 -> 5`, the turn-6 counter sequence around slots 2, 88, 89, and 96, and
the turn-7 sequence through slot 98. The normal-presentation S45 E2E passes
in `10.4m` with RNG `3547226796` at turn 7.
This closes the captured six-turn path, not arbitrary later S45 choices or the
broader `later-story-and-ai-state` matrix.

### S45 eight-follow-up boundary and friendly settlement order (2026-11-06)

Capture `analysis/live-startup-20261106-224832` extends the fixed seed
`987654321` path through follow-up index 8. A slot-specific write trace at
`0x43F6CD` recorded the native slot-14 sequence `211 -> 160` from the ordinary
attack caller `0x405B02`, then `160 -> 139` from turn-damage caller
`0x44E0B4`, followed by a player-boundary value of `181`. The following turn
records `181 -> 130` from `0x405B02` and a boundary value of `172`.

The extra recovery between the turn-damage call and player control belongs to
the friendly `0x43CDDD` loop inside `0x44ED93`. Web had deferred friendly
settlement to the next ally side pass, so the same turn ended at HP `139`
instead of `181`. The prelude now runs the complete friendly transaction
`0x43C7D6/0x43C975 -> 0x44DF61(0) -> 0x43CDDD(0..0x22)` before returning
control. The ally side pass no longer repeats friendly settlement; the enemy
side keeps its independent `0x44E851 -> 0x44DF61(1) -> 0x43CDDD(0x23..0x72)`
transaction.

The focused skip-presentation replay passes in `13.4m`, and the same path with
normal presentation passes in `15.2m`, through follow-up 8 with zero character,
common-record and actor differences and zero unsupported AI leaves. The
previously failing turn-8 boundary now has HP `181`, and the final turn-9
boundary has HP `172`. The initial S45 boundary also remains byte-identical,
which rejects a blanket double-settlement change. Later story choices and AI
state combinations remain under `later-story-and-ai-state`.

The older collector run `analysis/live-startup-20261106-210156` cannot serve
as a stable oracle from follow-up 8 onward. Its turn-9 actor page records slot
14 HP `130`, while `analysis/live-startup-20261106-224832` records HP `172`
with the identical turn, weather and final RNG (`0x80e5ce7e`). The `130` value
captured only the completed attack, before the non-RNG-advancing friendly
settlement; the `172` page includes settlement. Future comparisons past this
point must use a capture whose stability gate includes the post-attack
presentation boundary, not `210156`'s actor page alone.
The reliable run used `--trace-battle-text --advance-battle-text`; without the
battle-text advance, the three equal turn/RNG/actor samples can be accepted
while a hit panel is still waiting for input, before its settlement tail.

### S45 terminal pre-confirmation closure (2026-11-07)

Capture `analysis/live-startup-20261107-010342`, seed `987654321`, now records
the twelfth follow-up before the post-battle restart dialog is confirmed. The
new collector defers the second `再玩一次吗？` confirmation, preserves the
pre-confirmation raw pages, and records the wrapper backtrace
`0x42BF8A -> 0x42C0A2 -> 0x42F699(1) -> 0x474AF0`. The terminal page is
`state=[45,3,13,40,4,2,...]`, common `+5/+7 = 0/0`, and RNG `208141672`.
The prior `analysis/live-startup-20261107-000342` sample is explicitly rejected
as a turn-state oracle because it was taken after that second confirmation.

The Web path now mirrors three native transitions that were previously missed:
EEX opcodes 14/73 write live battle-state `+0x01` through
`0x455FFD -> 0x40BE20`; scenario-end signals are tested immediately after
`0x441744` actor retirement so the remaining enemy side does not act after the
leader dies; and the `0x44EEC5` terminal tail increments `+0x02`, skips the
next `0x449F91` weather/RNG draw, stops the timer, then clears common `+7/+5`
at the `0x42C0A2` entry boundary. The RNG trace capture
`analysis/live-startup-20261107-025832` confirms no post-fatal RNG call.

The focused S45 replay through follow-up 12 passes in `16.8m`. Character,
common and all 115 actor records are byte-exact; the battle-state page differs
only in documented animation/weather phase bytes. At terminal snapshots only,
`mapView` and the trailing battle-global fields are excluded as the host-owned
`0x42C0A2` LOGO/confirmation presentation. The host implements that transaction
with `LOGO_P.E5` entry 2 and `LOGO.E5` entry 7 at `(0,40)`, followed by the
resource-340 retry prompt. Accepting performs the same-document
`0x42C858(1) -> 0x42BD60` chapter-LOGO handoff and reopens the application
menu. A focused E2E verifies zero differing GAME OVER pixels, the prompt
message/resource, acceptance cleanup, the four chapter-logo placements and menu
visibility.

The rejected-retry branch is now closed against the same static chain.
`0x42B941` calls `0x42B5F0(1)` after `0x42BF8A` returns, and
`0x42B6B2` selects `LOGO_P.E5` entry 1 for `LOGO.E5` entry 6 at `(0,40)`.
Web applies the ten-step palette fade and three `0x42C540` delay units, tears
down startup/menu UI before drawing, blocks further game input and preserves the
exit surface when the browser refuses `window.close()`. The focused E2E checks
the complete 640x400 pixel surface against a regenerated native fixture, the
terminal state boundary, the nine-second native delay and the close request.

### S00 host geometry and startup backdrop (2026-11-06)

A fresh native S00 run, `analysis/live-startup-20261106-144025`, used the
current `1280x672` work area. Once the battle window replaced the startup
dialog it occupied the outer rectangle `(144,15)-(1120,658)`, i.e.
`976x643`. This independently confirms the eight-pixel `AdjustWindowRect`
model and the resulting `970`-pixel client width; the older `968x832` Web
expectation came from the former seven-pixel approximation.

At a `974x881` browser host the Web client is therefore `970x832` with a
`976x881` visible frame. The two-pixel horizontal excess is allowed by the
native normal-window calculation because `0x47B75A` clamps the negative
centering offset to zero. The shell now uses `justify-content:safe center` so
an oversized window starts at `x=0` and scrolls horizontally instead of moving
one pixel offscreen. Vertical geometry remains hard-limited to the viewport,
with `canvas.height = viewportHeight - 49`.

The focused S00 checks now require `970x834` at the default `1280x900` host,
`970x832` at `974x881`, and a vertically contained `874x594` client at
`900x650`. The main-menu regression also now retains the completed chapter LOGO
as the native menu backdrop while resource 193 is open; clicking load releases
that startup surface. `new native port`, maximum-window geometry, new-game
checkpoint, startup-load and the toolbar/action-menu client checks all pass.

The battlefield action regressions were also audited against the same live
actor contract. Several fixtures still mutated only the Web `S00UnitView`
cache even though native `0x43FC48`, `0x403B8F` and the draw paths read
`0x4B2C50` directly. The tests now write the captured actor `unitId`, `+05`,
`+06`, `+07`, `+0C` and `+0F` values before drawing. With that correction,
action 10's full-color frame, action 2's four direction frames, the clean
new-game action crop and the complete natural-action sprite/mask matrix again
match exactly. The complete `native-battlefield-region.spec.ts` matrix passes
`15/15`. The final client-row map sample is now tied to
`canvas.height - 8`, so it follows the host height instead of assuming the old
fixed viewport.

The focused modal batch also passes against native evidence: save-list
keyboard rows are 14 pixels, item-list rows are 17 pixels, battle-text and story
dialogue panels are `0/41,472` differing pixels, party setup is exact in its
initial/enabled/two-hover states, and all five Unit Info pages are exact after
compositing their captured child surfaces.

## Mouse range and scenario presentation corrections (2026-11-07)

A real S_01 pointer capture exposed an inverted range gate. Native `0x45218F`
draws a cell when `0x453B6D` returns zero; a nonzero result excludes the 4x3
unit-information rectangle. The Web full-field and partial refresh paths had
continued on zero, so a normal unit click showed only the excluded rectangle and
hid the movement field. Both paths now preserve the live `+0x50` flag, skip only
matching exclusion cells, and leave `+0x44..+0x47` untouched. The real-pointer
trace records `actionMenuReady=false`, 48 movement cells and three attack cells.
`npm run verify:range-surface` compares all five captured slot/actor contexts at
zero differing pixels: initial slot 0, Attack target, slot 15, slot 3 and slot 4.
The HUD and complete S_01 selected surface remain byte-exact through
`npm run verify:battle-toolbar` and `verify:s01-canvas`.

The 57-scenario matrix then found S_44's four enemy actors at `+0x0E = 1`
instead of native `3`. Native `0x459D8B` records mode `2`, mode `1`, then four
single-target mode-`0` transitions; a browser-timer replay of the earlier mode-1
area ran after those single calls and overwrote them. That invented replay is
removed. Deferred areas are now re-entered only from later real movement steps.
The complete post-fix matrix
`analysis/scenario-entry-parity-1794009198956.json` reports
`scenarios=57 failures=0`, and S_44 is included in the focused fixture/E2E set.

### R_01/S_01 fixed-seed first-turn closure (2026-11-07)

`analysis/live-startup-20261107-081144` is the stable native command-109
boundary for `Sv06 + R_01`, seed `987654321`. The matching Web run finishes
with the same RNG `587509361`, and the final 512x`0x48` character table,
`0x2A8` common record and 115x`0x24` actor table are byte-exact.

Three source-contract defects were required for that result:

- The EEX character-state host now forwards `0x40C28C`'s two `0x407FE7`
  auto-equip calls. A live native oracle at class/level 9 and lower-tier flag 1
  returns equipment pairs `[3,2,0]` and `[38,2,0]`; the prior implementation
  left both at tier 1 and also mis-modelled the lower-tier rank clamp.
- The browser had gated `0x420422` with `0x4251E1`'s availability bit. Native
  uses the latter as rejection-feedback state only. Removing the second gate
  allows the planned `slot 16 -> effect 10 -> slot 35` controller transaction.
- `0x43BFAA` needs the full `0x43B73F` hit chance. The old simplified chance
  returned 100, consumed jitter on a miss, and shifted every later AI RNG and
  combat result. A focused live oracle at the pre-turn state returns chance 0,
  magnitude 0 and exactly one RNG advance; the corrected browser does the same.

The new regression `tests/e2e/r01-s01-fixed-seed-turn.spec.ts` loads the real
save, completes native party selection, advances the fixed-seed turn and
compares all three tables. `analysis/r01-s01-web-turn-native-height.json`
also matches camera origin `(0,192)` when the browser viewport reproduces the
native 538-pixel battlefield client height. The raw state diff is limited to
the `0x4B3D0D` animation phase and four-frame weather phase; the remaining
`mapView` fields are host work-area and UI timing values.

### Unit-placement verifier scope correction (2026-11-07)

The S57 transition fixture places unit 163 at cell `(20,20)`, outside the
current host viewport. Native still generates all twelve transition surfaces,
but no destination pixels exist for a host composite. The verifier previously
compared that zero-pixel background against an expected composited unit and
reported twelve false failures.

The host now reports the background as the expected composite when the target
rectangle is off-screen; surface, RGBA, actor, occupancy, placement-call and
placement-input comparisons remain unchanged. The verifier also compares only
the 12-byte actor-config prefix consumed and written by `0x4591A1`; the
remaining `0x34` bytes belong to preceding scenario commands and are not inputs
to the placement transaction replayed by this tool.

`npm run verify:native-unit-placement-web` now reports zero differences for
S33 success, S57 transition and S57 masked-transition fixtures.

### Battlefield hover versus committed selection (2026-11-07)

The native battlefield intentionally draws the white `MARK 0x1EC0` cell under
the pointer for every valid battlefield cell, including empty terrain. The
source chain is `0x454003 -> 0x4544D3 -> 0x45218F`; the independently ported
`0x4544D3` writes only view `+0x54/+0x55`, and `0x45218F` selects `0x1EC0` for
that cursor cell. This white hover marker is therefore not an actor selection
and must remain visible.

Committed selection has a separate owner. `0x44E1D3` dispatches a primary press
through `0x43DDE3`, which enters the nested `0x43D538` movement/target loop.
The Web pointer-move frame now has regression coverage for both the uncommitted
case and the harder case where one actor is already selected: moving over a
different unit may update the native hover row and NamePut state, but it cannot
replace `session.selected`, enter an action mode, replace the range layer or
open the action menu. `battle hover runs 0x44E1D3 and paints the native unit
row` verifies both ownership boundaries with the real browser pointer path.

### Native action-frame gap capture corrections (2026-11-07)

The slot-3 action probe had been stuck at `7/15` in the party-setup dialog.
Native `0x45C0EE` enables control `1` only when
`selected_count >= floor(limit * 2 / 3)`, and `0x45D85D` additionally rejects
an empty party. The observer now raises an undersized requested roster to that
native threshold and records `party-target-raised`; the reproduced `15/15`
selection enables the button and reaches the battle.

Two further probe defects were isolated:

- Forced action invocation was occurring as soon as an actor table appeared.
  A live run could therefore enter an action while story/battle-text
  presentation was still active, producing an unrelated access violation.
  The observer now requires no story choice, no pending battle text, no battle
  phase transition and three seconds of EEX, story and battle-action quiet
  before invoking a forced action.
- Screenshot capture started at the `0x45778F` entry, but action frames are
  emitted much later by `0x45137C -> 0x451913`. Capture now starts on the first
  non-`0x3EC16` action-frame event. The observer also retains the complete
  final indexed buffer passed to `0x451913`, plus the actor and character
  tables and the scene/display palettes at the invocation boundary.

The exporter now matches the final source buffer to the original animation
atlas by alpha mask and decodes it with the captured palette in native
B,R,G order. This closed two previously missing natural-color pairs:

- `unit 0 / action 5 / art 110 / frame 0`;
- `unit 88 / action 5 / art 71 / frame 8`.

The browser action matrix passes against every source-buffer fixture with zero
mask and RGB differences, including the mirrored frame-8 cases. The complete
set closed by this capture is `0:5`, `69:5`, `72:4`, `78:5`, `79:4`, `81:5`,
`85:2` and `88:5`. `npm run verify:native-action-traces` now reports
`504 traces / 26 pairs / 0 missing`, and
`npm run verify:native-action-surfaces` reports zero failures. Partial captures
and failed forced runs remain archived but are not promoted as evidence.

### R_01/S_01 fixed-seed two-turn closure (2026-11-07)

Native capture `analysis/live-startup-20261107-131927` extends the fixed seed
`987654321` through two command-109 settlements. The first boundary remains
byte-exact against `analysis/live-startup-20261107-081144`. At the second
boundary, the initial differential isolated slot 17 HP `56` native versus `55`
Web.

Pseudocode `0x42378D` passes each current target as `this` to `0x43C548`, but
passes `state[1]` as `param_2`. Inside `0x43C548`, the HP cap and proc threshold
come from `this`, while `FUN_0043F5E3` reads the power of the actor at
`param_2`. Web previously supplied the current target for both. Effect 39
therefore healed slot 17 to `58` instead of native `59`; the following
3-damage hit produced the one-byte HP mismatch. `nativeReverseEffectValue` now
accepts explicit power record/slots, and `0x42378D` supplies the selected
source record rather than the current iterated target.

The same source/target split is applied to the `0x4404BD` mode-3 information
row preview. Native and Web effect-39 row index buffers and the complete
`192x96` rendered overlay remain exact. The test records the full-client
composite separately because its native capture is `968x832` while a different
browser desktop work area can expose the documented `970x834` client.

The post-fix two-turn differential has zero differences in all character
bytes, common bytes and all 115 actor records. The state page differs only at
the animated phase bytes `+0x05/+0x18`, and camera dwords match at the captured
`1280x672` client height. The E2E reaches RNG `588577131`, zero-based turn `2`,
with no unsupported leaves. `later-story-and-ai-state` remains open for other
story/AI state combinations.

### R_01/S_01 fixed-seed three-turn correction (2026-11-08)

Native capture `analysis/live-startup-20261108-060727` extends the same seed to
the third stable command-109 boundary. The final actor differential was two
bytes on slot 17: native direction/flag `1/8`, Web `2/0`. The native trace and
pseudocode show that `0x4044E9` cases `0x0D/0x0E` call
`0x435829(defender, attacker)` for a living target with zero HP and MP damage,
and intentionally leave that facing write in actor state. Web had restored all
attack-facing values in `finally`, so the zero-damage hit from slot 43 was lost
before slot 44 used direction `2`.

The audit also corrected `0x40639A`: its category check at `0x407A09(...,0x2C)`
uses the character record at attack-context `+0x08`, derived by `0x4061FC` from
the attacker unit id at `+0x04`. Web had passed the defender unit id used by the
separate `0x28` check. The Web attack trace now retains the attack-context
diagnostic values in the capture artifact.

The post-fix third differential has zero character, common and actor-record
differences, RNG `3234693653`, and only the documented weather-phase byte `+0x18`
left on the state page. Camera dwords match. The lightweight native run is
`analysis/live-startup-20261108-064710`; its extracted slot-17 sequence is
`analysis/live-s01-third-turn-facing-trace.json`. The three-turn E2E passes in
3.2 minutes at that closure point. The current focused E2E extends to four turns
and passes in 3.8 minutes. Broader later-turn, later-scenario and story/AI-state
combinations remain under the existing open scope.

The fourth fixed-seed boundary is independently captured in
`analysis/live-startup-20261108-070816` and matched by
`analysis/r01-s01-four-turn-web.json`. Both reach RNG `129175155`; characters,
common data and all 115 actor records remain byte-exact after slot 17 retires.
The state diff is limited to animation/weather phases, and camera dwords match.
The focused E2E now exercises all four turns.

### Modal surface revalidation (2026-11-07)

The independent native visual gates were rerun after the HUD lifecycle split.
The 203x143 main menu, 432x96 story-dialogue panel, 83x116 action menu and
242x152 strategy menu are all byte/hash exact. Item-menu normal and selected
rows have `0` ink/foreground differences in every name, effect and stock cell.
The party chooser is `100%` exact across full surface, candidate, roster,
selected, detail, portrait and button regions, including enabled and both
sort-hover states. These checks validate the current registered modal
renderers; they do not close uncaptured modal states outside the checked
fixtures.

The interaction-state gates also pass: modal button press changes the native
client region `(16,8,276,21)` and glyph minimum `29 -> 157`; the save list
supports native Home/End selection over ten 14px rows and opens the preserved
resource-340 confirmation text; the item list uses seventeen 17px rows,
Home/End selection, Escape close and native activation into item-action mode.

The save-restore and slot-8 runtime gates were also rerun. Save restore
rebuilds every active roster actor exactly. The five fixed-seed slot-8
terminals (`acting`, `no-action`, `movement`, `weather-4`,
`no-movement-2`) all match map dimensions, RNG, weather, complete actor tables,
occupancy, bounds and no-overlap checks. Three independent two-turn follow-ups
also match both actor snapshots and final state, including the live save-dialog
round trip from a two-turn state. The scope remains those captured map-31
branches, not every later story or AI action.

The full S01 selected-client differential remains `0/805376` RGB pixels,
including the 54,208-pixel HUD, 743,424-pixel battlefield, right dirty field
and bottom band. Target-resource static panels and slot-3 control geometry also
remain exact; eight stable dynamic frames are zero-difference across the full
27,648-pixel panel. One native animation frame retains a documented 24x5
external background transient outside the panel-controlled mask.

An explicit-unsupported search found `nativeOrdinaryExchange`'s multi-target /
automatic-item rejection only in its unit-test helper; the production session
uses `0x4064F1` through `nativeOrdinaryAttackController` and the registered
result/writeback path. The helper's rejection is therefore not a live gameplay
boundary and is not being counted as parity coverage.

The same two-turn replay exposed a pre-battle HUD ownership error. Registration
of S_01.EEX during R_01 is not campaign battle activation; the campaign
boundary is 
ativeCampaignBattlePrepared && runtime mode 3, represented by
attleStarted=true. Direct S_NN checkpoints expose their compact toolbar
through the EEX-opening lifecycle after the story-header branch is inactive.
Focused E2E coverage proves the pre-sortie title remains on the story header and
the real S_01 battle HUD is compact with story labels cleared. IMSG names use
the S-file number directly: S_00 is Yingchuan and S_01 is Sishuiguan; the
pixel-exact S_01 toolbar fixture rejects a zero-based remap.

### S_00 battlefield-entry lifecycle (2026-11-07)

`S_00.eex` branch `0/0` offset `0x1800` opcode 39 is the actual Yingchuan
scene-entry point. Its `[3,FFFF,FFFF,FFFF,0]` arguments enter `0x413D13` case
3, call `0x40BBD0(3,0)`, select map 0 and load `HM00.E5`. The native capture
`analysis/live-startup-20261030-000504` records this transition and then keeps
the toolbar visible while the map/turn header stays blank through actor
appearances and the initial side passes.

Web previously leaked `颍川之战` during that period: branch `1/1` completed,
`openingComplete` transiently became true, and the compact-toolbar rule fired
before the initial enemy pass. The session now tracks the opcode-39 scene
commitment separately from player command. `battleEntryPending` keeps the
toolbar surface but suppresses map, turn, weather and progress children until
`battleStarted`; direct S_NN checkpoints retain their existing compact path.
The new HUD-lifecycle E2E samples the complete new-game transaction and proves
both the entry boundary and the absence of the premature Yingchuan label.
Evidence: `docs/reverse-engineering/s00-battle-entry-lifecycle-20261107.md`.

### Owner-draw color branch closure (2026-11-07)

The complete `0x40AA39` color path was compared against
`docs/native-main/pseudocode/0040aa39.c`. Tests now cover the depth-8 low
path, depth-9 palette-scaling path, indexed threshold boundary `0x0E/0x0F`,
invalid tile fallback, `0x01000000` palette channel reorder, zero palette
denominator and `0xFF` channel caps. This exposed one live semantic mismatch:
native consumes only the low 16 bits of the `0x409EEC` palette count, while Web
iterated the complete 32-bit value. The implementation now applies the native
`& 0xffff` mask, preventing out-of-domain palette traversal while preserving
the pointer-shaped return contract of `0x409EEC`.

### PMAPOBJ effect cache eviction (2026-11-07)

`0x426FF1` previously delegated a full fifteen-slot class cache to a host
`findFreeCacheSlot` helper, which could return `0xF` and make the port throw.
Native control flow instead calls `0x427040`, selecting the occupied class with
the greatest age for replacement. The port now evicts through the registered
`nativeSelectOldestClass427040`; cache ownership stays in native state.

Tests also exercise `0x426DB2` type `>= 0xCE`, all-128-object overflow, and a
cache hit that reuses the resident `0x3C000` PMAPOBJ workspace without reloading
the container. `0x428EB0` now rejects identities outside the `0x1000` object
space after its required active-table lookup, matching the initialized
`DAT_004A1100` default result instead of asking the host for a character.
Random-placement and `0x429017` fallback-coordinate branches are covered, and
the unused host `random100` adapter is removed so fallback coordinates use only
the registered native RNG state. Dead host controls `slotActive`,
`resetEffectObject` and `effectResourceSize` are also removed: object flags come
from record `+0x28`, initialization is native, and the attached workspace is
fixed at `0x3C000` bytes. The opcode-48 PMAPOBJ source-binding E2E remains
green. The final record path also clears `0x428EB0`'s fourth parameter before
initialization, and a deliberately nonzero test input proves record `+0x08`
stays zero without shifting the following arguments. The `0x428DAB` mode-1
random fallback now scans active records through `+0x28 & 0x8000` rather than
byte `+0x00`; a forced first-point collision proves it consumes the next native
RNG pair.

The startup chain `0x4267D6 -> 0x4267E5 -> 0x42AA80(0x004A1100)` was
registered but its live memory side effect was initially missing. Both the
S_00 state constructor and the shared S_01-S_57 prefix constructor now execute
`0x42AA80` against the actual `0x004A1100` record, producing word `+0` =
`0x3000` and byte `+4` = zero. Unit tests assert those bytes directly for S_00
and S_01, so generic identity lookup and `0x42AAD0` no longer depend on a
zero-filled approximation of the native startup record.

Production RNG ownership was corrected after that branch audit. Native
`0x428DAB -> 0x47FB13` advances the global `DAT_0048ECD4` stream, but campaign
and battle effect hosts each constructed a separate `NativeGameRng(0)`. The
session RNG is now passed through all binding, spawn, targeting and sequence
transactions; missing injection is an explicit host error rather than a new
seed-zero stream. A unit test pins the native advance from `0x12345678` to
`0x0B719151`, and the forced-random-placement E2E proves renderer and session
observe the same advanced state. The deterministic opcode-48 fixture now seeds
the shared stream immediately before spawning because the opening path consumes
that same native stream. The strategy controller's reversed-effect fallback was
corrected as part of the same audit; a production search now finds no
`NativeGameRng` construction outside the session owner.

The 0x429017 fallback table wiring was also corrected. Native scans four
14-byte rows at DAT_0049CF30, immediately before the 64-byte effect-object
table at 0x49CF68. Both host integrations previously passed the first four
effect-object records, reading the wrong address and stride. A shared
nativeEffectFallbackRecords(memory) reader now exposes exactly the four native
memory-backed rows. The focused unit test pins the base, stride, count and
0x49CF68 boundary; effect-spawn.test.ts, the PMAPOBJ source-binding E2E and the
opcode-48 E2E all pass after the correction.

`0x426EFE` had been registered against an unsupported fixed class-id table in
`bitmapIndexOps.ts`, while the pseudocode-defined 15-entry effect-cache lookup
was left unregistered. The registration now belongs to
`nativeFindEffectCacheType426efe`, and `check:coverage` maps `0x426EFE` to
`effectSpawn.ts` with no duplicate/substitute function. The lookup no longer
truncates its native `ushort` argument to a byte; `0x0107` remains a miss rather
than matching cache type 7.

`0x429266` now uses only the native `0x4281C7` bounds adjustment before the
`0x4295A6` footprint/effect decision. The prior early `0x42830A` call skipped
the native `0xFEFE -> 0xFEFF` blocked-cell mark; a fully blocked host now pins
that workspace byte. The `0x42869C` path step also uses the same bounds-only
call after writing a direction.

The `0x42869C` allocation-exhaustion contract now returns native
`0x0000FFFF`, not `0xFFFFFFFF`. Opcode-50 compares the result as nonzero, and a
full 32-bit direction bitmap proves path allocation is never reached.

The underlying `0x4284C5` allocator now preserves the native high word as well:
successful bits `16..31` return values such as `0x00010010` and `0x8000001F`.
The path writer continues to consume the low word, but the registered function
no longer collapses the full return contract to a bare bit index.
Uncaptured scene-controller and map-mask combinations remain open.

`0x429017` now executes its native prefix before coordinate selection:
`0x41E405` is exposed as an awaitable Canvas palette/message-pump adapter,
`0x426ABD` runs before the scan, and only then are fallback slots 4 through 7
read. The host paints each of ten fade levels, restores the full palette and
performs the three-tick hold. A unit test mutates the selected fallback record
during the fade and proves the scan observes it only after the fade completes.
All 314 shipped opcode-45 predicate sites now execute the registered handler for
gate, match and mismatch inputs; the R_02/R_36 branch matrices, duplicate and
inactive identities, out-of-order render indexes and post-body rescan are also
covered. No known opcode-45 implementation gap remains. General continuation
outside the captured story/AI terminals is tracked by the single later
story/PMAPOBJ/fixed-seed progression scope instead of a duplicate item.

### Shipped opcode-45 inventory (2026-11-07)

`tools/audit-eex-opcode45.ts` walks all branch predicates, nested conditions and
bodies across every shipped `R_NN.EEX`. The corpus has 59 R scripts and 314
opcode-45 sites, all in predicate position with one numeric argument and no
`0x8000` sentinel. Values cover `1..24` plus `32` and `193`.
`tests/unit/eex-opcode45-inventory.test.ts` pins the complete count and
histogram, then executes every site through registered `0x4119E7` for the
common-flag gate, matching row value and mismatching row value. This closes the
shipped script-shape and predicate-value inventory; native execution of the
battle/EEX continuation after each branch remains open.

### Map-overlay index stride (2026-11-07)

`0x4276F3` lays out 50 rows of 80 tile indices at a 200-word stride and
`0x427FF2` advances rows by `DAT_0049CEB0 = 200`. Two Canvas effect-selection
hosts still passed 80. The zero placeholder tile banks masked the defect in
pixels, but real tile data would be shifted from row two onward. Production
hosts and the focused renderer test now use the native 200-word stride.

### Static input-class table (2026-11-07)

The complete 256-byte `DAT_0048B9D8` table used by `0x427F04` was read from the
original PE at file offset `0x8A3D8`. Its SHA-256 is
`6f3c60ebd9dfa1329276651f650f9731700abd0bfd24946924f4936cdc9aa14e`, and the
reconstructed TypeScript table now hash-matches every byte. The previous
sample-only reconstruction had placed the special values at `0xF0/0xFE`; the
actual PE bytes require `0xE0=2` and `0xEF=1`. Hash verification exposed and
closed both wrong entries. Evidence:
`docs/reverse-engineering/native-input-class-table-20261107.md`.

### Text-control wait and scenario source reload (2026-11-07)

`0x40EDC0` control byte `ESC-W` was wired to `playControlSound(1)`, but the
native branch calls `0x42C540(1)`. `0x42C540` is the animation pacing wrapper
that expands one unit to `0x1E` calls of `0x42C646`; it is not an audio call.
The text host now executes the registered clock/message-pump path. The same
audit found two inlined setters: `0x40ECF4` and `0x40ED0A` now call the
already-registered `nativePresentationSetDword20/34` implementations.

`0x44CC85` also omitted its unconditional initial
`0x41B51E(DATA.E5, 0)` source reload and represented `0x41B606` only through an
anonymous `loadCharacter` callback. Both are now explicit host-to-native edges.

The party-setup renderer now calls the exact coordinate helpers used by
`0x45CE6D`: `0x45D3A2/0x45D3CC` for the first and final pairs and
`0x45D350/0x45D37A` for the portrait pair, all through `0x45D2BD`.

The call audit now reports zero high-coverage candidates. This is a call-edge
closure only; the broader open-work scopes remain open.

The same pass removed three more anonymous adapters at medium-band callers.
`0x43DC99` now names its `0x425627` post-action dispatcher edge explicitly;
`0x472DE0` calls the registered `0x475830` inner toolbar destructor; and
`0x47C754` names the `0x47F402` DIB color-table operation in its palette host.
`0x473E33` now runs the registered mouse refresh/action/getter/visibility
sequence directly instead of four anonymous host callbacks, and `0x40A83B`
calls registered `0x47E9F1` to populate the tile palette buffer.

`0x47B4F7` exposed a direct window-sizing error rather than only an audit
classification issue. The native function writes the clamped source
dimensions through `0x455EF1`/`0x455F18` into view `+0x24/+0x28`, then derives
`AdjustWindowRect` from those fields. Web had written the same clamps to
`+0x14/+0x18`, leaving `+0x24/+0x28` at the previous window size. The focused
test now pins `+0x24=1536`, `+0x28=912` and the resulting `1550x886` outer
window. The post-adjust convergence and surface-clip host edges are named as
`0x47EC82` and `0x47D281`, and the view reset uses registered `0x455D93`.

The text/action/AI pass also restored pure native leaves that had been copied
inline: `0x465A40` now reads command requirements through `0x409580`, formats
the selected actor name through `0x4430E0`, and performs both `0x472840` MP
reads; `0x431504` constructs narration blocks through `0x40BF56`; `0x440252`
uses the registered bounded effect-state setter `0x442669`; `0x421F04` uses
`0x425AF0` for both source flag bits; and `0x4567C1` reads camera coordinates
through `0x455DA8/0x455DCF`. The strategy target selector and attack recursion
now name their `0x436586/0x4541A9` and `0x4064F1` host edges.

Minimap rendering and viewport update now consume the registered
`0x455DA8/0x455DCF/0x455E44/0x455E6B/0x455F7C/0x455FA3` view getters instead
of raw offsets. This keeps source/render dimensions and the 6-pixel minimap
projection on the same state contract as the native window code.

`0x47BD26/0x47BD9D` now also execute their complete native side effects. The
minimize path stores view `+0x14/+0x18` into `+0x1C/+0x20` and invokes MCI
close, CD-audio pause and busy-sound silence. The restore path restores those
view fields and invokes pending-sound replay, CD-audio resume and MCI play.
The browser host pauses/resumes its HTML video and music element and drives the
existing native `NativeSoundState` through silence/replay. A focused unit test
pins the call order and view swap, and the title-bar maximize/restore E2Es
remain green.

The same pass connected remaining pure leaves and host adapters: strategy list
column installation is exposed as `0x4654E1`, effect-status application first
calls `0x420BBD`, duel forward/retreat call `0x43FC48`, unit-info move text uses
the native `0x480422` sprintf path, and EEX actor-cell tests use the
`0x435884`-named occupancy adapter.

Focused verification: `tsc`, eight text-host suites (75 tests), battle setup
(16 tests), party setup (26 tests), item-object state (41 tests), combat (10
tests), palette (14 tests), menu viewport (6 tests), owner draw plus window
surface state (42 tests), and the S00 new-game entry E2E.
The later focused pass additionally ran action menu, action stages, AI,
opening presentation, special-unit resource, strategy selection, terrain
commands, unit-info and battle-HUD suites. The browser resize/hover E2Es both
remain green.

### Phase-aware scenario actor matrix (2026-11-07)

`tools/verify-all-scenarios-web.mjs --strict-actors` previously compared the
post-opening `S_01-S_57` actor table with
`data/scenarios/native-units/S_NN.json`, which is the pre-script checkpoint
template. That produced false differences such as S_41 `+0x0E: 0 -> 2` across
80 actors. Native `0x44CC85` calls `0x459D8B` for scenario records with low flag
bits 2, and `SCENARIO_PRESENTATION_MODE[2]` is 2, so the Web value is the
native result after the root script has run.

The strict gate now reads both `initialActors` and `actors` from the matching
`analysis/native-scenario-entry/S_NN.json` oracle. It compares the former with
the Web session's initial actor table and the latter with live `0x4B2C50`
memory. `--wait-player` now fails explicitly when its deadline expires without
`battleStarted`, player phase and no transition; it no longer reports an
opening checkpoint as a player-state success. S_00 remains covered by its
separate new-game entry and actor-table evidence rather than being folded into
the S_01-S_57 oracle.

Evidence:

- `analysis/all-scenarios-web-1794061189701.json`: all 58 scenarios, zero
  failures with the post-opening actor oracle.
- `analysis/all-scenarios-web-1794061198942.json`: S_01 initial and final
  actor differences are zero.
- `analysis/all-scenarios-web-1794060931964.json`: S_41 initial and final
  actor differences are zero.
- `analysis/all-scenarios-web-1794061201727.json`: S_57 initial and final
  actor differences are zero.
- `analysis/all-scenarios-web-1794060691075.json`: S_41 `--wait-player`
  reports `playerReady=false` and fails, proving the phase is not fabricated.

### Native `0x40AA39` arbitrary-color differential (2026-11-07)

The captured white-face owner-draw templates did not prove color inputs
outside their reachable values. A suspended-process Frida probe now calls the
unmodified native `0x40AA39` with synthetic tile/DIB state and intercepts only
`0x4096A0`, `0x409EEC`, `0x47E9F1` and `0x4306AA` as typed leaves.

The differential contains 1,176 cases: every 8-bit value in each color
channel, every palette index `0x00..0xFF`, display-depth 8/9 and tile-validity
branches, indexed thresholds `0x0E/0x0F/0xFF`, zero/one/multi-entry palette
counts including a nonzero high word, zero/one/255 channel totals and 128
fixed-seed interactions. Web replays the same state through the registered
function and compares the return value, full `0x4306AA` argument tuple and
every portable remap field (dimensions, channels, transparent index and mode)
plus every DIB palette byte after the call. The process-local native source
pointer is excluded rather than compared across runtimes.

The probe found a real port defect. Native assigns each
`palette[channel] << 4` result to a C `char`, truncating it to eight bits; Web
kept the wider integer. This changed low-depth remap inputs and high-depth
palette saturation. The implementation now masks the shifted value to
`0xFF`. All 1,176 cases match after the correction:
`analysis/native-owner-draw-40aa39-web-diff.json`. The focused
`owner-draw.test.ts` suite passes with an explicit truncation regression.

### PMAP map-mask differential (2026-11-07)

`tools/probe-native-map-mask-427ff2.py` executes the unmodified native
`0x427FF2` in a suspended original process. It supplies controlled
`DAT_0049F1C0` words, `DAT_0049CEA4` tile indices,
`DAT_0049CEB0` row stride and `DAT_0049CEF0` start X, while intercepting every
renderer leaf to preserve call order and blit arguments.

The 265 cases cover all low-two-bit word classes, ignored high bits, the first
and last 50x80 cells, dense masks, row strides `1..800`, tile indices across
byte/word boundaries, and X wrapping at `0xFFF8/0xFFFF`. Web matches every
case in `analysis/native-map-mask-427ff2-web-diff.json`: both clip calls,
`0x427E77 -> 0x427C37 -> 0x427A94`, all `0x47FA40` resource offsets and every
`0x47E09B` 8x8 destination. This removes arbitrary map-mask states from the
PMAPOBJ open boundary; scene-controller states and later story invocation
remain open.

The scene-controller loop now has a focused branch matrix for the exact `0x6E`
exit mask, non-break bits `0x01/0x10`, `0x40`, multi-iteration waits and the
single `0x426BA3` entry. A synthetic call of the real `0x4299BD` commit path
was deliberately rejected as evidence because it requires a completed live
window/GDI/effect/scene state graph. The remaining scene-controller boundary
therefore requires a captured live slot or scenario, not another invented
object graph. Evidence: `tests/unit/effect-selection-loop.test.ts`.

A live hidden slot-2 load independently confirmed seven active scene objects
and the R_36 opcode-45 branch scan. An initial probe typo called this address
`0x09733` instead of the real `0x29733`; that counter was discarded. With the
corrected RVA, slot 2 enters runtime mode 2 and executes the complete live
chain `0x4298B6 -> 0x40B913 -> 0x4281B3 -> 0x428160 -> 0x427F8E -> 0x427FF2
-> 0x427A94 -> 0x429908`, followed by 21 `0x4299BD`/render iterations and
selector-zero calls. This closes the captured default slot-2 controller entry
state; selected-object controller variants remain open. Evidence:
`analysis/live-scene-controller-validation.json`.

Writing `DAT_00497FB0` directly and posting from the target process also
reached the same gate: `ClientToScreen` succeeded, three messages were posted,
but `SetCursorPos` failed and active/focus handles remained null. The next
native input poll replaced the record because the hidden desktop cannot own
cursor/focus. `0x429908` therefore requires a foreground-capable input
capture or an equivalent native activation path. Evidence:
`analysis/live-scene-controller-observation13.json`.

A final trace added the real dispatch pair `0x40B913/0x4298B6` and observed
neither call. The slot-2 process remains inside the opcode-45 story queue
until row 1 is committed, so `0x429908` is not yet reachable. The scene
controller boundary must therefore start after an actual story object
selection, not merely after save load or mouse activation. Evidence:
`analysis/live-scene-controller-observation14.json`.

A controlled live row write through native `0x410077` produced a concrete
opcode-45 branch transition: `row1=20`, common flags `0xF820`, handler result
`1`, story cursor `5015`, branch `1/1` opcode `20`. This closes one native
dynamic branch-selection sample beyond the opcode-7 party-confirm path. The
branch body then waits for presentation input, so the remaining work is the
post-dialogue scene-controller continuation. Evidence:
`analysis/live-scene-controller-observation15.json` and
`analysis/live-startup-20261107-231558`.

The live predicate matrix now covers all seven R_36 values: `20,19,6,15,1,12`
and `23`. Each matching row1 returns `1`, and the row1=`0xFFFF` baseline
returns `0`. This is predicate parity, not full branch-body parity: the row
writer reaches branch `1/1` but does not perform the `0x4180C1` active-branch
commit needed to enter bodies `1/2`-`1/7`. Evidence:
`analysis/live-r36-predicate-matrix-validation.json`.

The same probe attempted the decomposed `0x410077 -> 0x4180C1` active-branch
commit. `0x4180C1` requires native game-thread interpreter context and faults
when called from the Frida RPC thread, so the commit path was removed from the
probe. The remaining `1/2`-`1/7` work is explicitly an in-thread continuation
capture, not an unresolved predicate.

An in-thread argument rewrite successfully changed the live `0x429733` call to
`selector=1/identity=19`; native `0x4181DD` executed once and the corresponding
story predicate returned `1`. The branch body still did not enter, so selector
dispatch is captured while the body boundary remains separate. Evidence:
`analysis/live-r36-branch2args-observation.json`.

### Live selected-object R_36 branch 1/2 (2026-11-08)

The game-thread selected-object path now closes the branch-body boundary for
R_36. Slot-2 scene object index 6 has identity `0x1013` (row-1 value 19).
The probe queues that native object index before the first `0x4299BD` commit,
and the live controller executes `0x429733 -> 0x4181DD` in the game thread.
Opcode 45 then rejects values `20,6,15,1,12,23`, accepts value `19`, returns
`1`, and the EEX cursor advances to branch `1/2` body offset `5128`, where
opcode `20` executes.

The byte-exact EEX bytes independently pin the link: offset `5118` is opcode
45 with value 19, offset `5124` is the branch separator, and offset `5128` is
the first opcode-20 dialogue command. This is stronger than a predicate-only
observation because both the selected object path and the entered branch body
are required. Branch `1/1` post-dialogue continuation and branches `1/3-1/7`
remain open. Evidence:
`analysis/live-r36-selected-branch-entry-validation.json`,
`analysis/live-r36-branch2selected5-observation.json`, and
`analysis/live-startup-20261108-000540`.

The selected-object path was then extended across the complete R_36 matrix.
Controlled scene-object identities `0x1013,0x1006,0x100F,0x1001,0x100C,0x1017`
each execute `0x4181DD` once and enter branches `1/2-1/7` at body offsets
`5128,5209,5290,5359,5492,5710`. Branches `1/5` and `1/6` enter their nested
opcode-1 condition before dialogue; the remaining four enter opcode 20.
The matrix validator also checks the predicate opcode/value, separator and
body bytes in `R_36.eex`. This closes selected-object branch entry, not the
branch `1/1` post-dialogue continuation or arbitrary controller-state graph.
Evidence: `analysis/live-r36-object-branch-matrix-validation.json` and the
six checked-in observations referenced by that report.

The branch `1/1` post-dialogue boundary is now captured separately. Selected
object identity `0x1014` runs `0x4181DD` once, enters opcode 20 at cursor
`5015`, and completes the three native story-wait returns. Execution resumes
at cursor `5101`, then restarts the R_36 scan at `4884`; opcode 7 at `4897`
consumes the event latch and no second branch body is entered in that pass.
The validator requires the controller selection, all three waits, the
post-body cursor and the restart/latch events. Later EEX mutations remain
open. Evidence: `analysis/live-r36-branch1-continuation-validation.json` and
`analysis/live-startup-20261108-004831`.

The Web path is checked against the same command offsets rather than only
branch names. `tests/e2e/native-save-roster.spec.ts` records
`eexCommandTrace` around each selected-object click and requires native body
commands `5015/5128/5290/5359/5492/5710` with opcodes
`20/20/20/1/1/20`. It also requires the branch `1/1` completion command
`5101, opcode 0`, `executedBranches=[1:1]`, and no remaining dialogue. This
rejects both an extra `1/0` body and premature return to the battlefield. The
focused E2E passed in 23.3 seconds.

### Slot-9 R_02 dynamic render entry (2026-11-08)

The dynamic render-entry gap now has a second later-story native sample. A
scene-controller hook installed before slot-9 load completion observes
`R_02.EEX`, `PMAP.E5` entry 21, `MMAP.E5`/`PMPALET.E5` entry 61 and the
PMAPOBJ bank loads. The live process remains in runtime mode 2 and executes
`0x4298B6` and `0x429908` once, followed by 20 `0x4299BD` commits and 21
`0x427F8E -> 0x427FF2 -> 0x427A94` scene/effect render passes. The first ten
traced calls match the slot-2 native prefix exactly. This narrows the open
scope to other later scene scripts and arbitrary render-entry state variants.
Evidence: `analysis/live-slot9-render-entry-validation.json` and
`analysis/live-startup-20261108-010153`.

### Campaign-load story-actor phase split (2026-11-08)

Sequential campaign-save testing exposed a real phase-ordering defect. At the
`0x41AD06` load boundary the native `0x4B2B98` table is eight all-zero
`0x0C`-byte records, as checked in at
`analysis/live-startup-20261026-163614/load-slot2-snapshot-story-actors.bin`.
Web previously wrote the first dword of every record as `0xFFFF` during load,
so the tested load boundary no longer matched native state.

The `0xFFFF` sentinel is needed by `0x432AA1` when `0x4331BE` searches for a
free story-actor slot, but that happens when the saved EEX branch starts
presentation, not while `0x41AD06` restores D/E. Web now clears all 96 bytes
during load and installs the native empty-slot sentinel immediately before the
first resume of the pending branch. The seven-slot sequential-load E2E passes;
slot 3 still creates native story actors `0,76`, and the final slot-9 640x440
surface remains pixel-exact.

### R_02 segment-3 branch 1/1 (2026-11-08)

R_02's object branches occur after slot-9's long segment 0-2 presentation,
so selecting an object at load is not valid evidence. A story-cursor hook now
waits for segment 3 at offset `5587` and writes row 1 from the game thread
before `0x4119E7`. Native accepts value 1 and rejects `6,5,12,10,11`; the
interpreter then executes the byte-exact branch body at `5610`, opcode 20.
Branches 2-6 and later segment-3 mutations remain open. Evidence:
`analysis/live-r02-segment3-predicate-validation.json` and
`analysis/live-startup-20261108-012415`.

R_02 branch `2/2` is also closed. The same story-cursor hook records
`row1: 0xFFFFFFFF -> 6` at offset `5587`; the interpreter reaches predicate
`5664` and executes body `5674`, opcode 20. The collector now records the
row-writer event in the observation JSON so body entry remains tied to the
controlled native input. Branches `3-6` remain open. Evidence:
`analysis/live-r02-branch2-segment3-validation.json` and
`analysis/live-startup-20261108-013932`.

The remaining R_02 segment-3 branches are now captured with individual
isolated native processes. Controlled row1 values `5,12,10,11` reach
predicates `5869,5968,6055,6186` and execute body offsets
`5879,5978,6065,6196`. Together with branches `1/1` and `2/2`, the complete
six-branch matrix is closed. The same-process multi-attach experiment was
discarded because Frida can hang on repeated attach/detach; every checked row
uses one clean process. Evidence:
`analysis/live-r02-segment3-branch-matrix-validation.json`.

All six R_02 segment-3 bodies also return through the same post-branch queue
state. Body terminators `5647/5852/5951/6038/6169/6394` are followed by the
branch-0 scan at `5479`, opcode 7 at `5492`, and another predicate scan. This
closes the immediate post-branch mutation cycle for the captured R_02 rows;
mutations outside this cycle remain open. Evidence:
`analysis/live-r02-post-branch-validation.json`.

### Slot-9 PMAPOBJ visible-index matrix (2026-11-08)

One live slot-9 process now consumes scene object indices `0-6` in order while
story presentation is advanced. The run records seven controlled
`4299BD -> 429733 -> 4181DD` selections, 14 `429733` calls, eight `4299BD`
iterations and 22 render passes. The scene table identities are
`1000/1001/1005/100A/1006/100C/100B` for indices `0-6`. This closes the
controller path for every visible slot-9 object index; arbitrary non-visible
or externally mutated object-table states remain open. Evidence:
`analysis/live-slot9-object-index-matrix-validation.json`.

### Slot-9 real-object click gate (2026-11-08)

The no-advance slot-9 load in
`analysis/live-slot9-scene-state-no-advance.json` stops at story cursor `5521`
with seven real PMAPOBJ objects. Identity `0x1006` is at index `4`, scene
position `(60,52)`, screen origin `(376,232)`. The scene-controller tool now
supports selecting a requested identity, probing scene state, and gating a
physical click on a story offset. A posted click at `(400,264)` reaches the
native `0x4299BD -> 0x429733` controller path, but the captured pre-object
cursor records the `0x429908` cleanup. Original x86 separates `0x429993 ->
0x429733(0,0xFFFF)` from the click commit at `0x429ACB ->
0x429733(1,identity)`; the observed `0x4182A4` sample returns through
`0x429998`, so it is expected cleanup, not a failed commit branch. A forced
cursor replay with the native input point at `(400,264)` lies inside object
record 4's `(376,232)-(424,296)` rectangle. This initial diagnostic still left
the selected index at `0xFFFF`, excluding simple client-coordinate offset and
localizing the issue to the action-arming timeline. The later
real-object selector-commit capture below resolves that boundary. Evidence:
`analysis/live-slot9-real-click-identity1006-observation.json` and
`tools/observe-live-scene-controller.py`.

### Slot-3 R_45 dynamic render transition (2026-11-08)

A hook installed before slot-3 loading follows `R_45` from runtime mode 1 into
mode 2. The evidence records `MMAP.E5[93]`, `PMAP.E5[53]`, PMAPOBJ banks
`30/31/40/41/38/39/50/51`, then the exact mode-2
`0x4298B6 -> 0x429908 -> 0x4299BD` controller sequence and 24
`0x427F8E -> 0x427FF2 -> 0x427A94` render passes. This closes a second
mode-4-to-mode-2 later-story sample beyond R_02. Evidence:
`analysis/live-slot3-r45-render-entry-validation.json` and
`analysis/live-startup-20261108-021015`.

### Slot-4 R_43 dynamic render transition (2026-11-08)

A pre-load hook follows `R_43` through an intermediate mode-1 scene using
`MMAP63/PMAP23`, then into the mode-2 scene using `MMAP93/PMAP53`. The native
run loads PMAPOBJ banks `30/31/40/41/38/39/50/51`, executes one
`0x4298B6/0x429908/0x4299BD` controller pass and 21
`0x427F8E -> 0x427FF2 -> 0x427A94` render passes. Evidence:
`analysis/live-slot4-r43-render-entry-validation.json`.

### Slot-6 R_01 dynamic render transition (2026-11-08)

A pre-load hook follows `R_01` through runtime modes 0, 1 and 2. It records
the earlier `MMAP114/PMAP9` and PMAPOBJ `254/255,238/239,264/265`, then the
final `MMAP79/PMAP39` scene with PMAPOBJ `306/307`. The native mode-2 chain
executes one `0x4298B6/0x429908/0x4299BD` pass, 14 selector calls and 21
scene/effect render passes. Evidence:
`analysis/live-slot6-r01-render-entry-validation.json`.

The later 30-minute slot-6 capture
`analysis/live-startup-20261108-225817` extends that sample through all 13
R_01 opcode-39 story scenes and into S_01. The native order is offsets
`115,289,723,927,4302,4415,12094,12720,12820,16027,19250,19716,20979`.
Palette entries occur for every scene, first-use MMAPs load on demand, and each
mode-2 scene loads the PMAP key named by the raw value while MMAP/palette use
the native `+0x28` wrapped index. A fourteenth opcode 39 enters S_01 and loads
`HM01.E5`, `SPALET.E5[1]`, `LOGO.E5[4]` and `HEXZMAP.E5[1]`.

The slot-6 mode-4 Web E2E now records and asserts all 13 R_01 offset and
parameter tuples in the same order, then verifies the transition to `S_01`,
map 1 and `battleStarted=true`. `tools/verify-live-r01-long-render-chain.py`
cross-checks the native resource chain against the static EEX render-entry
audit. See `docs/reverse-engineering/r01-long-render-chain-20261108.md` and
`analysis/live-r01-long-render-chain-validation.json`.

### Slot-5 R_36 dynamic state variant (2026-11-08)

The slot-5 R_36 save begins in mode 2 with `MMAP93/PMAP53` and PMAPOBJ
`338/339`, then advances to `MMAP48/PMAP8` with PMAPOBJ `20/21,24/25`.
The same native controller chain remains active: one
`0x4298B6/0x429908/0x4299BD` pass and 24 scene/effect render passes. This is
the same story script under a different captured save state. Evidence:
`analysis/live-slot5-r36-render-entry-validation.json`.

### Hover render-index commitment (2026-11-08)

Source and disassembly review corrected the handoff between `0x429D71`,
`0x429F30` and `0x4299BD`. `DAT_00498078` receives the render-table index from
`0x42896A`; it is not the scenario unit slot. The `0x429908` loop now clears
that shared index in both the tooltip and commit views before each scan, writes
the same render index to both on a hit, and leaves the commit unconsumed on a
miss. The focused loop test uses slot 7 with render index 42 and requires the
hit to drive `0x4299BD` from error state `0` to `-1`. The overlapping-actor E2E
also requires NamePut text and the previous-index value to follow the actual
render index. Evidence: `tests/unit/effect-selection-loop.test.ts`,
`tests/e2e/s00-load.spec.ts` and `docs/reverse-engineering/native-name-tooltip-port.md`.

### Slot-8 direct battle resume boundary (2026-11-08)

Slot 8 is not an indirect story render-entry sample. Two independent native
observations around the load saw `S_31.EEX`, runtime mode 3 and map 31, while
all tracked `0x4298B6`, `0x429908`, `0x4299BD` and render calls remained zero;
the capture opened no `R_*.EEX` script. This is direct battle-state restoration,
so it is excluded from the later-story indirect-entry gap instead of being
treated as a missed probe. The checked-in verifier reproduces the zero trace,
load mode/map and `S_31` file-open. Evidence:
`analysis/live-slot8-direct-battle-resume-validation.json` and
`tools/verify-live-slot8.py`.

### Slot-9 mutated PMAPOBJ identity (2026-11-08)

A visible slot-9 object's identity is controlled-mutated from `0x100B` to
`0xFFFF`. The native controller still submits index 6 and executes
`0x4181DD` once, but the identity is masked to `0x0FFF` and every subsequent
opcode-45 result is zero. This establishes the native no-match behavior for an
out-of-domain identity instead of inventing a fallback branch. Evidence:
`analysis/live-slot9-mutated-identity-validation.json`.

### Slot-9 PMAPOBJ index boundary (2026-11-08)

A controlled sequence `0x80, 0x7F, 0` pins the native selection bound.
Index `0x80` fails the `selectedIndex < 0x80` gate and takes the
`0x4182A4` path without `0x4181DD`; index `0x7F` is the maximum accepted
index and executes `0x4181DD`; index `0` then commits normally. Evidence:
`analysis/live-slot9-index-bounds-validation.json`.

The Web `0x4299BD` unit now asserts the same boundary directly:
`selectedIndex=0x80` returns before `0x4181DD`, while `0x7F` executes once and
marks the selection consumed.

### Slot-9 inactive PMAPOBJ explicit selection (2026-11-08)

Clearing a record's active bit (`0xC001 -> 0x0001`) does not suppress an
explicit selected-index commit. With index 6 still supplied, native executes
`0x429733 -> 0x4181DD`, keeps error state zero, and uses identity `0x100B`.
This prevents Web from adding a non-native active-flags filter to this path.
Evidence: `analysis/live-slot9-inactive-object-validation.json`.

### Slot-7 R_45 dynamic state variant (2026-11-08)

A second slot-7 R_45 save follows the same mode1-to-mode2 chain as slot 3:
`MMAP93/PMAP53`, PMAPOBJ `30/31,40/41,38/39,50/51`, one
`0x4298B6/0x429908/0x4299BD` pass and 24 render passes. This confirms the
R_45 render path under another captured mode-4 state. Evidence:
`analysis/live-slot7-r45-render-entry-validation.json`.

### Slot-9 real-object selector commit (2026-11-08)

The slot-9 real-object boundary is closed. After native `0x41AC86` restored
`mode=2/configMap=21`, a posted primary click at client `(400,264)` hit real
scene record 4, identity `0x1006`, inside its native
`(376,232)-(424,296)` rectangle. `0x429D71` selected index `4` and
`0x42896A` returned render index `4`.

The selector transaction recorded both native calls:

- `0x429733(0,0xFFFF)`, the normal `0x429908` cleanup, returned from
  `0x29998`;
- `0x429733(1,6)`, the primary-click commit, returned from `0x29AD0`.

The commit entered `0x4181DD` and writer `0x410077` changed interpreter row 1
from `0xFFFFFFFF` to `6`, restoring the common flags unchanged. On the next
scan, opcode `45` at cursor `5664` received `expected=6,row1Value=6`, returned
`1`, and R_02 branch `3:2` executed branch-body opcode `20` at cursor `5674`.
This replaces the prior negative gate observation and removes the synthetic
identity-`6` limitation.

Evidence: `analysis/live-slot9-real-commit-20261108-0930.json`,
`analysis/live-startup-20261108-092401/events.jsonl`,
`analysis/live-slot9-selector-commit-validation.json` and
`tools/verify-live-slot9-selector-commit.py` (`passed: true`). The focused Web
E2E in `tests/e2e/native-save-roster.spec.ts` clicks the real Canvas object
and verifies row 1 `6`, index `4`, branch `3:2` and trace offset `5674`.

The same E2E now advances through the body terminator `0/5852` and performs the
next native input step. It verifies the ordered rescan
`2/5479,7/5492,0/5494,2/5587,45/5600,0/5606,2/5651,45/5664,0/5670,
20/5674,0/5852`. Web holds the selected-object common word, including bit
`0x20`, across that multi-branch control boundary; next input starts from
branch 0; failed predicates are traced through their terminator without running
later side effects; and branch `3:2` re-enters while row 1 remains `6`. The
real-object test passed twice. Evidence:
`analysis/live-slot9-branch2-post-body-web-validation.json` and
`analysis/live-startup-20261108-013932`. Later mutations, multi-field object
states and battle continuation after these branches remain open.

The same next-input boundary is verified for slot-2 R_36 branch `1/1`. After
the body terminator `0/5101`, Web returns to `2/4884,7/4897,0/4899`, scans to
branch 1 at `2/4992,45/5005,0/5011`, and retains row 1 `0x14` with common flags
`0x8020`. Evidence: `analysis/live-r36-post-body-web-validation.json` and
`analysis/live-startup-20261108-004831`.

The 2026-11-08 focused rerun passes the R_36 predicate matrix, selected-object
branch 1/2 entry, branch 1/1 continuation, all six selected-object R_36
branches, R_02 segment-3 predicate/body and six post-branch restarts, the
slot-9 selector commit, PMAPOBJ index matrix, index bounds, duplicate identity,
mutated identity and inactive-object cases. These
validators require the opcode-45 result and the following branch-body or
restart event, not merely object hover or row-1 mutation. The matching Web
regression batch passes `15/15` unit tests plus both slot-9 Canvas E2Es.

### Shipped EEX scene-render vocabulary (2026-11-08)

The `0x40BC37` resource-key mapping is now exhaustively checked. The parser
finds 357 opcode-39 story scene commands across 117 shipped `R_*.EEX` and
`S_*.EEX` files: 11 use mode 0, 96 use mode 1 and 250 use mode 2. Applying the
native mode-0 identity, mode-1 `+0x72` and mode-2 `+0x28` byte-wrap rules yields
54 distinct MMAP/PMPALET pairs, and every selected pair exists in the migrated
resources. Each MMAP is exactly the native `640*400 = 256000` indexed bytes,
and every PMPALET length is within the accepted `1..768` byte range.

A unit matrix covers all 256 byte scene keys for each of the three modes. This
removes unresolved resource-key selection from the dynamic indirect-render
boundary. Together with the exhaustive predecessor/target palette matrix and
central cache invalidation, this closes the render-resource/cache dimension;
later script execution is tracked by the opcode-45/PMAPOBJ continuation item
rather than duplicated as a second open scope.

Evidence: `analysis/eex-scene-render-entry-audit.json`,
`tools/audit-eex-scene-render-entries.ts` and
`tests/unit/startup-leaves.test.ts`.

The 2026-11-08 rerun regenerates the audit and again returns `357` entries,
`54` resources and `0` missing MMAP/PMPALET pairs. Live render-entry verifiers
pass for slot 9 R_02, slots 3 and 7 R_45, slot 4 R_43, slots 5 and 2 R_36 and
slot 6 R_01. Slot 8 remains a verified direct mode-3 battle restore rather than
an indirect story render entry. `tests/unit/startup-leaves.test.ts` passes
`12/12`.

The cached-palette/runtime-state batch also passes. Short PMPALET and SPALET
replacements shift the previous native palette tails and channel-rotated data
by four as required by `0x41E050`; actor status color consumes the live phase
gate and palette lookup; an
active non-unit PMAPOBJ record binds its resident source; map reload invalidates
scene-bound effect state; and slot-5 Gate overlays decode against the loaded map
palette. The focused Web E2E count is `5/5`, plus the slot-5 Gate overlay case.
The map-reload E2E also seeds stale range hatch/mask and Gate frame/index caches
and requires them to be cleared, while Weather is rebuilt as five weather
resources times four `216x50` frames from the new scene palette.
The registered `0x41E050` host adapter is now exhaustively exercised for all
`58 x 58` captured predecessor/target palette pairs, including every 738-byte
resource, and rebuilds all `58` native 4096-entry lookup tables exactly.

### Slot-9 duplicate PMAPOBJ identity (2026-11-08)

A controlled slot-9 state duplicates identity `0x1006` from effect index `4`
onto index `5`. A physical click on the later object at `(448,240)` still
resolves native index `4`: `0x429D71` passes the hovered identity to
`0x42896A`, which scans from table index zero and returns the first active
matching record.

Web had written the hovered record's own render index. The registered
`nativeSelectHoveredTerrain` now resolves the lowest active matching render
index before writing the selected slot, NamePut source and render index. The
focused native verifier and Web unit/E2E cover the duplicate identity, selector
commit and row-1 write.

A complementary capture makes index 4 inactive (`flags=0x0001`) while index 5
keeps the same identity and active flag. Clicking index 5 now selects index 5,
proving `0x42896A` skips inactive earlier records rather than selecting the
lowest index unconditionally.

Evidence: `analysis/live-slot9-duplicate-identity-20261108-0950.json`,
`analysis/live-slot9-duplicate-identity-validation.json`,
`analysis/live-slot9-inactive-duplicate-20261108-1005.json`,
`analysis/live-slot9-inactive-duplicate-validation.json`,
`tools/verify-live-slot9-duplicate-identity.py`,
`tests/unit/name-tooltip.test.ts` and
`tests/e2e/native-save-roster.spec.ts`.

### Fifth fixed-seed S_01 turn and target tie order (2026-11-08)

Native capture `analysis/live-startup-20261108-102149` reaches the fifth
command-109 boundary at `1196232886` RNG. Web was previously at
`3517227149`; slot 42 was dead instead of native `8 HP`, slot 37 had `15 HP`
instead of native `67`, and slot 15 had `57 HP` instead of native `58`.

The native `0x43BC4B` base-damage probe at the preceding player boundary
returns `78` for `slot 15 -> slot 42`, matching Web's combat actor inputs;
slot 42's `68 HP` cannot survive that action. Web target tracing then showed
slot 42 and slot 44 tied at score `79`. `0x438965` preserves the first
candidate on ties, so candidate generation order is semantically significant.

`nativeFillAiAttackRange` had used `nativeRangeCells`, which sorts cells by map
index. That changed the native shape order for slot 15 from `44,42` to `42,44`.
It now walks `nativeOrderedShapeOffsets` directly, preserving the `0x436586`
call order while retaining the full-map and origin-only special cases. The
focused AI test covers equal scores where the down candidate must beat the
lower-index left candidate.

The `0x40639A` counter branch now also calls the registered shape/occupancy/
preferred-target geometry instead of using a distance-only shortcut. After the
order correction, the five-turn Web E2E reaches the exact native RNG and has
byte-identical characters, common data and all `0x73` actors. State differs
only at the documented animation/weather phases `+0x05/+0x18`; camera dwords
match.

This closes the fifth fixed-seed S_01 boundary, not later turns or later
scenarios.

### Sixth fixed-seed S_01 turn and retirement flags (2026-11-08)

Native capture `analysis/live-startup-20261108-193657` reaches the sixth
command-109 boundary at RNG `10606773` (`0x00A1D8B5`). The Web six-turn E2E
now matches character, common and all `0x73` actor records byte-for-byte.
State differs only at animation/weather phases `+0x05/+0x18`; camera dwords
match.

The first differential was slot `42` actor `+0x0D`: native `0`, Web `8`, after
that slot reached HP zero. Native `0x44CC03` calls
`0x441744(actor,0,0)` for defeated rows. The retirement tail writes status 3,
zeroes `+0x1E`, updates the character counter, and calls
`0x43FD34(actor,0)`, which clears mirrored-presentation bit `0x08`. Web's
opcode-84 cleanup had written status 3 directly and omitted that tail.

The cleanup now enters the registered retirement-state implementation, and
the side-pass terminal sweep guarantees every status-3 actor has bit `0x08`
clear. `tests/e2e/r01-s01-fixed-seed-turn.spec.ts` advances ten turns and
passes all raw tables, state-page exclusions and camera assertions. This
extends the fixed-seed closure to turn ten; later turns and later scenarios
remain open.

Native capture `analysis/live-startup-20261108-202343` supplies the seventh
boundary at RNG `1862748578` (`0x6F0749A2`), map `1`, turn limit `20`. No
additional gameplay correction was needed after the sixth-turn fix.

Native capture `analysis/live-startup-20261108-204910` supplies the eighth
boundary at RNG `2588520780` (`0x9A49B14C`), map `1`, turn limit `20`. It also
has no differences outside the excluded animation/weather phases and required
no additional gameplay correction.

The ninth boundary in `analysis/live-startup-20261108-211342` reaches RNG
`3765667860` (`0xE0738814`). Its first differential exposed two call-order
defects. Native `0x43AD1C` runs `0x43DC99` synchronously, while the Web target
transaction is asynchronous and was previously left unawaited, allowing the
next actor to score before effect 10 committed against slot 43. The Web native
call boundary now awaits it. Native `0x441488` also leaves the effect source
facing its selected target; this side effect was previously visible only on
effect-only actions. The session host now applies that facing write after the
native target preview. The late trace is
`analysis/live-startup-20261108-215038`. The resulting ninth RNG, characters,
common data, actors and camera dwords match; only the documented phase bytes
differ.

The tenth boundary in `analysis/live-startup-20261108-225817` reaches RNG
`242288207` (`0x0E71064F`) at zero-based turn `10`, turn limit `20`, map `1`.
The ten-turn focused E2E passed in `372` seconds with byte-exact characters,
common data and all `0x73` actor records; camera dwords match and only the
documented animation/weather bytes differ. Evidence:
`analysis/r01-s01-ten-turn-validation.json`.

Native capture `analysis/live-startup-20261109-001445` extends that trajectory
through command-109 terminals at zero-based turns `11` and `12`. The RNG values
are `1145498986` (`0x4446ED6A`) and `2464548805` (`0x92E607C5`). The focused
twelve-turn E2E passed in `8.2m`: characters, common data and all `0x73` actors
match byte-for-byte at both new boundaries, the state page differs only at the
documented animation/weather bytes `+0x05/+0x18`, and camera dwords match.
Evidence: `analysis/r01-s01-twelve-turn-validation.json`. Progression beyond
the twelfth turn remains open.

Native capture `analysis/live-startup-20261109-073328` reran the same fixed
path and reproduced the initial boundary plus follow-up indexes `1..11`
byte-for-byte before extending to follow-up index `12`. The thirteenth
zero-based turn reaches RNG `2652438124` (`0x9E18FE6C`). The focused
thirteen-turn Web E2E passed in `7.9m`: characters, common data, all `0x73`
actors and camera dwords match at turns `11`, `12` and `13`; the state page
differs only at the documented animation/weather bytes `+0x05/+0x18`.
Evidence: `analysis/r01-s01-thirteen-turn-validation.json`. Progression beyond
the thirteenth turn was then extended to turn `20`.

Native RNG-call capture `analysis/live-startup-20261109-092839` extends the
same fixed-seed path from turn `14` through `17`. At turn `17`, native
`0x43C548` consumes one `200`-bound draw and does not enter the `6`-bound proc
branch. Web had incorrectly used the selected source actor for both
`0x43F5E3` power and `0x43F67F` threshold; the threshold is evaluated on
`this`, the current target. Reading source power but target threshold removes
the extra draw. The six native transitions, their caller RVAs and RNG values
are pinned in `tests/fixtures/native-r01-turn17-rng-calls.json`.

The same replay exposed the turn-limit branch of `0x44EEC5`. After the
turn-`19` AI side, incrementing `+0x02` to `+0x03` skips the next weather
selection, presents the retreat message, retires every unit-id-zero actor,
writes battle phase `3`, and executes the `0x44EBFD/0x44A421` terminal view
reset. Web previously ran the ordinary next-turn weather path and left the
camera at `Y=240`. The corrected turn `14..20` run passes in `9.1m`: RNG,
characters, common data, all `0x73` actor records, gameplay state page and
camera dwords match native at every boundary.

A focused static follow-up found the remaining zero-limit branch. Native
`0x44EEC5` compares state `+0x03` directly against the zero-based `+0x02`
turn index; therefore limit zero is immediately terminal. The Web session had
treated zero as an "unlimited" sentinel and skipped the retreat transition.
`S00Session.applyNativeTurnLimitBoundary` now uses the same direct comparison,
and `tests/unit/session-turn-limit-zero.test.ts` pins the retreat prompt,
battle phase `3`, terminal `+0x14` reset, zero camera and terminal callback.
The HUD also no longer substitutes a scenario default through `||` when the
live native limit is zero; its displayed value remains the native `0/0` state.
The retirement scan now covers all `0x23` actor slots directly instead of
iterating only cached `S00UnitView` objects. Unit-id-zero records without a
view object still execute the registered `0x441744` status/flag/character and
occupancy writes; the same test observes every native slot and the absent-view
retirement at slot `12`. The terminal-scan flag is set as soon as any
unit-id-zero slot is found, matching the pseudocode; an already-terminal
record therefore cannot incorrectly unlock the first-class-2 fallback.
The `S00Session.endTurn` entry now evaluates the same `index >= limit` gate
before `0x44ED93`: a zero limit starts neither AI side and goes directly to the
terminal tail.

The same audit found an independent opcode 66/67 state defect. Native
`0x411D63/0x411D8E` invoke `0x44C658/0x44C74D`, which may write interpreter
row 5/6 through `0x44F840/0x44F880`, then read the selected row and compare it
with one. A nonzero `DAT_004B3D09` mode byte returns from the scan without a
row write. Web previously hard-coded mode zero, discarded the writes and used
the signal return as the register result. It now reuses the registered
termination ports, preserves the live mode gate and row writes, performs the
native read-after-write comparison and initializes queue rows with the
`0x4865F0` lengths and `0xFF` payloads. Focused coverage is in
`tests/unit/scenario-predicates.test.ts` and `tests/unit/battle-turn.test.ts`.

### Campaign hover name pointer and cache side effect (2026-11-09)

`0x429D71` stores the EAX result of `0x426923` in `DAT_004A1108`. The
character branch resolves `0x40BE60(identity & 0xFFF)`, runs `0x407757` to
write character `+0x37..+0x47`, and returns the character record plus `0x37`.
The generic branch returns `0x42AAD0(0x004A1100) = 0x004A1104`.

Web previously supplied the character record base for the marker pointer and
skipped the actual formatter write. Campaign hover now invokes the registered
`0x426923` port against live character memory. The slot-2 `0x1014` E2E poisons
the native name-cache bytes before hover, then requires pointer `0x004A213F`,
a rewritten valid terminator and the same decoded formatter output. Unit
coverage pins the generic pointer `0x004A1104`. Evidence:
`analysis/native-campaign-hover-resource-pointer-validation.json` and
`tests/unit/resource-index.test.ts`.

Battle hover had separately replaced the same native pointer with boolean
`1`. It now uses the same `0x426923` helper and the S00 real-pointer E2E
requires character 0 pointer `0x004A1B9F`, while empty-cell hover clears it to
zero. IDs `>= 0x200` retain an explicit unsupported pointer boundary because
native `0x40BE60` returns null.

The battle hover path also skipped `0x429F30` whenever common word
`0x4B0772` was zero. Native `0x429908` invokes `0x429D71` and `0x429F30`
unconditionally, and `0x429F30` owns the common-word/NamePut gate. Web now
calls the refresh every hover frame. The S00 test sets the gate to zero and
requires an existing NamePut to hide, then restores it and requires the tooltip
to return.

The overlapping-actor projection-order E2E now waits for `openingComplete`
and establishes runtime mode 3 before invoking `nativeBattleRenderOrder`.
`0x427E77` is the mode-3 battle render list; calling it during the startup
mode produced an empty list and caused a false failure. The focused test now
passes with the same two native slot/order records and keeps the mode boundary
explicit.

### R_00 object-table, target-path and projection closure (2026-11-09)

A native scene-controller probe at `R_00` story offset `581` reports four
PMAPOBJ records: identity `4277` at cell `(40,45)`/screen `(272,124)`,
identity `4096` at `(40,35)/(352,84)`, identity `4253` at
`(54,65)/(224,260)` and identity `4278` at `(40,25)/(432,44)`. This supplied
the differential target for three host defects that had masked each other.

First, `0x426BD5` cleared only the browser staging table. The draw path then
materialized the preloaded S_00 units through the mode-3 render bridge and the
scene rebuild expanded the leak to 128 records. Clearing now writes the
memory-backed `0x49CF68` slots and does not draw; the bridge is restricted to
runtime mode 3. Entering `R_00` also restores the pre-story runtime mode `0`
instead of retaining the injected checkpoint's mode `3`.

Second, opcode-50 target lookup, spawn, sequence advancement and waiting used
different object tables. All mode-2 paths now use the same `0x42896A` view of
`0x49CF68`, and the transient PMAPOBJ resource is retained with the resident
campaign cache across refreshes.

Third, `0x429266` built distances with the PMAP width while the Web path-cost
adapter indexed them with the 20-cell battle width. The path writer therefore
read cost zero at the first cell and emitted no directions. Both sides now use
the PMAP row width, and status `2` waits for the registered `0x42A361` sequence
before the next EEX command. The first dialogue reaches the exact four target
cells instead of remaining at the four spawn cells; origin `(60,25)` then
produces the native screen rectangles.

Verification: `native-startup-visibility.spec.ts` pins all four
identity/cell/screen tuples and a nonzero PMAPOBJ render; the existing mode-3
render-order, path-arena, path-release and 50 ms scheduler E2Es pass; the
manifest reports `237/237`. Later `R_00` animation phases and pixel-exact
palette composition remain open.

The same native/Web client differential identified empty header paint and the
two 0x4613F3 toolbar emblems as separate presentation defects. Header
backgrounds now use the complete native child surface while text and the 1/20
numeric turn progress renderer stay suppressed during R_00. The emblem PNGs
apply the native `(247,0,255)` transparency key. Against
`live-startup-20261109-063913/window-15-2.png`, the 640x40 toolbar region drops
from 6,721 differing pixels to 11; the remaining eleven pixels are one animation
pixel of the right emblem. A follow-up `--trace-surface-calls` run records the
upper-right mount through native `0x42A2C4 -> 0x47E09B` as 48x64 blits from
caller `0x42A342`; the batch includes negative screen Y values such as
`-32..-4`. The corrected record view (RVA `0x9CF68`) proves these are not a
fifth object: identities `4277/4096/4278` travel from `x=584..448` and
`screenY=-32..36`, while `4253` moves from `y=94` to `65`. The apparent
right-side mount in `window-15-2.png` is therefore an unmatch animation phase,
not missing state. Any exact battlefield screenshot claim must first match the
movement tick/frame.

The four observed `0x42A2C4` trajectories are now pinned in
`tests/fixtures/native-r00-effect-trajectories.json` and replayed by the Web
`0x42A361` scheduler. The native draw list contains `42/31/31/20` states for
identities `4277/4096/4253/4278`; after allowing Web's valid pre-draw `y=5`
tick, every observed cell through each endpoint matches. This closes the
draw-observed cell suffix, not same-cell screen-phase timing. The observer now
records complete before/after `0x40`-byte object snapshots at `0x42A361`
entry/exit so the next R00 capture can distinguish controller ticks from
repeated camera redraws.

The completed `0x42A361` capture contains `43/32/32/21` ticks for
identities `4277/4096/4253/4278`. Web now matches every captured tick's
cell, actor state, flags, direction index and direction value through each
endpoint. This exposed two host defects: the `0x48B920` adapter used a
zero-filled table instead of the extracted 19 native 9-byte definitions, and
`0x42A4F5` requested only two bytes, truncating every table index above zero.
The runtime now uses `NATIVE_EFFECT_RESOURCE_DEFINITIONS` and the complete
`0x100` table window.

Native target capture `085755` supplies the remaining arbitration boundary:
eight `0x429159` transactions allocate/release bits `0/1/2/3`, with concurrent
starts separated by 42–46 ms and longer explicit path waits elsewhere. Exact
Web path-bit concurrency and projected screen-phase ordering remain open.

R00 opcode-50 cursor words are now tied to the binary instruction stream rather
than the unmaterialized browser scenario-object pointer. Native `0x4132D4`
reads through `0x418C00` after `0x4183F7` consumes the opcode's parameters, so
the word belongs to the following instruction. The eight R00 offsets
`179/263/295/327/385/417/449/481` read
`48/50/50/48/50/50/50/9`, producing the native status sequence
`2/1/1/2/1/1/1/2`; focused unit and R00 E2E traces now assert both the offsets
and following words.

The R00 target trace now records `0x429159` path bits and observation time.
The eight Web transactions match the native identity/status/path-bit sequence
`4277/0, 4277/0, 4096/1, 4253/2, 4277/0, 4096/1, 4278/2, 4253/3`; the two
same-object transactions correctly wait for their predecessor while
different path bits run concurrently. Wall-clock start deltas remain host and
native CPU-scheduling dependent, so they are recorded for diagnosis rather
than asserted as exact constants.

The same trace now compares `screenX`, `screenY`, path bit and path offset on
every captured tick. Native `0x42A361` runs before the `0x427A94` draw that
projects the current cell, so a newly spawned record keeps `-1/-1` through its
first sequence tick. Web previously called `refreshNativeCampaignObjects()`
from opcode-48/50 spawn and target commits, projecting those words one frame
early. Campaign composition is now deferred to the normal frame tick; all
`43/32/32/21` steps match the native full-record fixture through their
endpoints.

The first R00 active dialogue exposed the other half of `0x42D5F1` side
selection. Native starts the global pane flag at one and toggles it when the
resolved text-record handle changes, so the first defined speaker must flip to
the right-hand pane. Web previously skipped that first toggle and pinned the
panel at `x=16/horizontal=80`. After the correction the panel is at
`panelX=192/horizontal=0`; the same-state 640x440 canvas differs only in the
speaker's idle sprite and speech bubble. The complete `450x140` dialogue-panel
crop has zero differing pixels and is recorded in
`tests/fixtures/native-r00-dialogue-panel-pixels.json`.

Live `0x42D5F1` tracing at `analysis/live-startup-20261109-114804` fixed the
remaining sprite/bubble diagnosis. The first dialogue call reads unit `181`,
identity `4277`, cell `(40,45)`, screen `(272,124)`, state `4`, path sentinel
`0xFFFF`, path offset `21` and direction `0`. That corresponds to icon type
`1`, `MARK.E5 + 0x840`, at `(312,108)`. The call snapshot is checked in as
`tests/fixtures/native-r00-dialogue-effect-state.json`.

Three host defects were hidden behind that single presentation difference.
First, `0x42D5F1` owns a blocking panel loop; trace `120924` contains no
`0x429C95` prune for the complete 5.2168434 seconds between the last entry
before the first dialogue and the next scene-loop entry. Web's independent
50 ms effect timer now pauses while `dialogueView` is active, matching the
native scene loop. Second, the preceding EEX `opcode 51 (181,0,0)` executes
`0x4134C9 -> 0x428B87` and writes the live `0x49CF68` direction to zero. Web
had passed the separate save-table instance to that setter, so the live scene
record retained direction `2`. Effect dispatch now resolves the canonical
runtime table used by scene rendering. Third, Web's campaign/effect-source
composition cleared and re-spawned the live record table to make a host render
pass. Native `0x427A94` only draws and writes projected `+0x1E/+0x20`; it does
not replace gameplay records. Composition now snapshots into scratch records,
publishes only those native projection words back, and serializes refreshes.

The missing `0x42D5F1 -> 0x428A69` marker is now drawn from the original
`MARK.E5` resource with the native type/geometry mapping. The first marker is
type `1`, rectangle `(312,108,24,24)`, resource offset `0x840`. The marker crop
and the complete `450x140` dialogue panel are both pixel-identical to native
`window-45-2.png`. The full `640x440` frame is also pixel-identical after
correcting the simple-progress right border from `x=542` to native `x=543`.
The complete-frame RGBA FNV-1a is `0x43838D2E`, asserted by E2E. Evidence is pinned in
`tests/fixtures/native-r00-dialogue-effect-marker.json` and
`tests/fixtures/native-r00-dialogue-effect-pause.json`, with the full-frame
capture in `tests/fixtures/native-r00-first-dialogue-frame.json`. The focused R00 E2E
tests pass, including direction/projection parity, no effect advance while the
dialogue is open, marker RGBA hash and complete-frame hash. Exact wall-clock
start deltas for later animation phases remain open.

The same `0x42D5F1` marker branch is shared by active-record battle text.
Pseudocode `0042d5f1.c` first resolves `47FA40(0x4AEB50,0x840)` and then adds
the conditional `0x240`, selecting `0x840` for effect type `1` and `0xA80` for
every other rendered type. The active-text host previously passed its effect
type to the unrelated target-resource icon table (`0x180/0x3C0/0x600`). It now
uses the same MARK.E5 indexed draw as story dialogue. The focused E2E drives
type `1` and type `3` through the registered renderer and asserts the actual
draw records: `(140,184,24,24)/0x840` and `(84,184,24,24)/0xA80`. This closes
the resource-selector defect without treating screenshot similarity as proof;
other unexercised effect types and dynamic actors remain part of the ongoing
parity audit.

The complete R_00 first-dialogue frame exposed a separate PMAPOBJ cache
lifetime defect. Each campaign `0x428EB0` spawn was constructing a fresh
15-slot cache, so every character type selected cache slot zero. The scene
runtime consequently held one resource while all four live records referenced
it: diagnosis reported `boundResources=1` and `missingSources=3`. Native
`0x426EFE/0x426FF1/0x426C6A` share the resident class cache across successive
spawns. Web now passes the campaign runtime cache into opcode-48/50 spawns,
preserves the native `+0x10` source pointer instead of replacing it with the
object-slot index, and publishes that pointer with the other draw-owned record
fields. The same four records now bind four distinct source banks with
`missingSources=0`. The previously failing complete `640x440` first-dialogue
frame is again pixel-identical to `window-45-2.png`, with RGBA FNV-1a
`0x43838D2E`; the recovery also keeps the resident-source rebind and opcode-48
E2Es green. The same cache is now owned by the scene presentation and passed
through production binding and opcode-48 spawns, rather than reconstructed per
call. A focused E2E spawns two character classes through the real registered
entry and proves that their cache types and `+0x10` source banks remain distinct.
The R00 tick replay no longer erases `+0x10` before comparing records. It
normalizes the native process arena base, compares the selected `0x3C000` cache
slot on every captured before/after step, and retains the remaining 60 record
bytes byte-for-byte. This closes the test blind spot that had allowed all four
actors to alias source slot zero.

The complete first R_00 dialogue segment now has a native sequence fixture.
Starting from main-menu new game, Web advances through the same 27
`0x42D5F1` story panels and compares the matching live `0x49CF68` record at
each call. The route repeatedly returns to the three live identities
`4277/4096/4253`; later panels transition between direction `1/2` for
identity `4096` and direction `3` for identity `4253` without changing the
record owners before identity `4278` joins near the battle handoff. The test
compares the complete unit/effect record, active flags,
cell coordinates, signed screen projection, direction, state, path bits and
path offsets. All 27 calls currently match, and clicking through the final
prompts reaches runtime mode 3 with a non-empty native battle render order.
Evidence is
`tests/fixtures/native-r00-dialogue-effect-sequence.json` and the focused
`R00 through S00 opening calls preserve native text and effect records` E2E.

The same capture contains 51 unique `0x42D5F1` calls after duplicate
observations from the `0x42D5F1`, `0x45965D` and `0x42CB6D` hooks are collapsed.
The first 27 are R_00 story panels whose complete live `0x49CF68` records match.
The remaining 24 are S00 opening text calls; they match native unit id, resolved
identity and text in order, but are intentionally not claimed as per-call
effect-record parity because the capture reports no matching live effects for
them. In particular, Web had hard-coded the S00 handoff to branch `1/1` and
skipped the native `1/0` call. `runS00OpeningEvent` now evaluates and runs
branch `1/0` before branch `1/1`, holds the native `busy` command boundary
through that blocking dialogue, and the focused E2E verifies all 51 calls,
including the turn-two branch `1/2` text sequence.

The battle effect-source binding audit exposed a related host-state violation.
`0x428EB0` is allowed to allocate or reject a source, but it does not erase
unrelated live `0x49CF68` records. `bindNativeEffectObjectSources` now runs its
resident-source search against byte-exact scratch records, so an unsupported
identity cannot erase unrelated records. The current source slot is still
cleared through `0x42ABF0` before the failed spawn, matching `0x42A054`, while
its diagnostic entry remains observable. Successful scratch records are committed back to the live table,
including the `+0x10` PMAPOBJ source pointer, and map reload performs that pass
again in runtime mode 3. The focused S00 audit also corrected two test preconditions: the render
table is only active in runtime mode 3, and the captured `Meff` resource has
transparent frames. `opcode 48` allocation coverage now uses subtype `0`
(class 0, direction 3, frame 60, nonzero pixels), while subtype `17` remains a
valid allocation case whose class-19/direction-3 frame 79 is legitimately
transparent. The five related effect binding/allocation/RNG/opcode-50 scheduler
E2Es pass together.

### S01 battle header and toolbar pixel closure (2026-11-09)

The S01 fixture differential exposed the complementary header condition:
after `debugSelectSlot(0)`, the native S01 battle surface already contains the
map name and turn label, while the Web `hudBattlefieldActive` flag is still
false. Treating that flag as the only label gate left both headers blank.
The host now renders labels when the battlefield is active, when story labels
are explicitly owned, or when a non-campaign battle header string exists.
Campaign/story maps remain background-only until their native field becomes
active.

`npm run verify:battle-toolbar` now reports zero differences for all measured
surfaces: compact 12-button toolbar, full 8-button toolbar, map header, turn
header and the weather wrapper/client. The fixture paths and verifier are
recorded directly in the parity manifest.

### All-scenario movement matrix (2026-11-09)

`npm run verify:native-movement-matrix` now replays every captured movement-stop
set for `S_01` through `S_57` and writes
`analysis/native-movement-matrix-validation.json`. All `57/57` scenarios report
zero differing actors and zero differing cells. The verifier now exits nonzero
if any matrix row differs, and the report is included explicitly in the
versioned verification manifest.

### All story scene PMAP resource closure (2026-11-09)

The 0x413D13/0x40BC37 opcode-39 audit previously checked MMAP and PMPALET for
all 357 shipped story scene commands but did not include the PMAP resource
consumed by mode 2. `npm run audit:eex-scene-render-entries` now records the
PMAP selector from the native raw value and checks the decoded `Pmap.e5`
entry against the complete 20,016-byte resource layout.

All 250 mode-2 commands resolve one of 49 PMAP resources; every resource exists
and is exactly 20,016 bytes. The same report still covers 117 R/S EEX files,
54 MMAP/PMPALET resource indices and zero missing entries. This closes the
dynamic render-entry resource/cache scope. Later native script execution is
carried by the separate opcode-45/PMAPOBJ continuation boundary.

A cache-ownership audit of the same path found that ordinary campaign scene
changes invalidated unit-action, status-icon and progress canvases but left
palette-converted GATE and range-hatch canvases alive from the previous scene.
Web now routes every scene/display palette replacement through one invalidation
function covering all indexed display caches. A focused production-host E2E
seeds every affected map, loads a real scene and requires all eighteen caches
to be empty.
The two image-keyed RGB-to-native-index caches use replacement of their
`WeakMap` instances because `WeakMap` has no `clear` operation.

### R_00 effect-record projection state (2026-11-10)

The R_00 test now compares the complete 64-byte `0x42A361` before/after
records for all `43/32/32/21` captured ticks, excluding only the host-owned
`+0x10` resource pointer. This exposed a host-only refresh defect: every Web
frame rebuilt and re-spawned the scratch effect table, so `0x428C1E` reset the
previous projection words `+0x22/+0x24` to `0xFFFF`. The host now performs the
`0x428EB0/0x428C1E` rebuild only at the explicit object-reset boundary and uses
the `0x427A94` draw-only path for later frames. It also publishes the native
sort depth `+0x26`, current projection `+0x1E/+0x20`, and previous projection
`+0x22/+0x24` back to the live `0x49CF68` records. All pre-draw ticks and
same-cell projection transitions now match. Capture `live-startup-20261110-
023828` adds the 768-byte `0x497770` palette and 0x400-byte `0xB9548` display
table to every frame. All 43 effective frames match the Web scene palette
byte-for-byte, keep phase `0x4B3D0D == 0`, and match display indices `10..245`.
The Web idle `0x406730` clock now runs only in native battle mode 3 instead of
moving phase during startup or the R00 scene loop. The captured
Windows-reserved display entries `0..9/246..255` are now stored in
`data/mappings/native-windows-system-palette.json` and merged into the Web
display table, so all 256 entries match the captured `0xB9548` state.
The native scheduler order and 50ms cadence are verified by the focused wait
test; exact elapsed wall-clock values are host-clock observations and are not
serialized game-state contracts.

The host scene ticker also now follows the per-iteration `0x427FF2 -> 0x427A94`
draw contract. Previously a campaign refresh was skipped whenever no effect
record changed, which could leave stale projected objects across camera or
screen-phase-only transitions. Every effective `0x429908` iteration now
recomposes the campaign objects and presents the result; the focused scheduler
E2E verifies `advance -> refresh -> draw` three times across the native wait
boundary.

The effect-target diagnostic trace now also sign-extends the native `+0x1E`
and `+0x20` screen words. A controlled `(-1,-2)` record verifies that negative
native coordinates remain negative in Web traces instead of appearing as
`65535/65534`, so later native/Web differential comparisons cannot be poisoned
by an unsigned trace conversion.

### Party-setup hover tooltip (2026-11-10)

`0x45CAE9` draws a candidate name when the hovered index is beyond the required
party size, using the `0x45D3A2/0x45D3CC` candidate-grid coordinates and the
`0x47FC5A` GBK byte length for centering. Web now renders that shadowed name
inside the native party-setup client using the scene palette rather than the
map palette, compensates the generic host text sink's center-baseline
convention to preserve `0x40EBD7`'s top-origin y, and clears it through the `0x45D7AF`
mouse-leave path. The focused R_28 E2E forces a non-required candidate,
observes the tooltip state and name, leaves the candidate area, and requires
the tooltip to disappear. Closing and reopening the party-setup window also
clears any pending tooltip state before the next view is installed, preventing
a stale candidate name from appearing on reopen. Candidate redraw also clears
the prior tooltip before installing a replacement or an empty-cell hover.

### Target-resource branch correction (2026-11-10)

The earlier strategy-row wording above that attributed four item frames to the
compact branch is superseded. Native `0x450984` uses the inline 4x2 compact
path when actor `+0x05` is nonzero; that path renders only name/class/level and
the two HP/MP gauges, ignores status and item-growth arguments from the panel
while still using them for the outer nonempty call guard, and then waits four
or eight ticks. The 4x3 `0x450036` detail path alone renders the status gauge
and the four `+1..+4` item frames. Focused E2E tests and the static/slot-3/
animation fixture verifiers now check these separate branches.

### S_45 captured follow-up turns 1-12 (2026-11-10)

The slot-3 S_45 capture `analysis/live-startup-20261107-023939` exposed a
mode-1 area-poll ordering defect on its first follow-up turn. Web replayed the
deferred `0x4146D4/0x459D8B` area during each movement callback, before the
destination occupancy had been restored. The final group member, unit `429`,
therefore never matched the rectangle and retained actor `+0x0E = 0` while
native held `1`. The poll now runs once more after the real movement
completion and occupancy writeback. It is intentionally tied to movement
completion rather than the end of the whole EEX program, preserving the S_44
mode-0 result that follows its preceding mode-1 area.

With that ordering correction, captured follow-up turns `1..12` match the
native character, common, 115-actor, core-state and gameplay counters. The
turn-7 run retains only the already documented inactive `0x451DBD` hatch
cache at `+0x5B6`, which cannot contribute pixels after `0x453A40` clears the
range layer and is excluded through `NATIVE_S45_ALLOW_PRESENTATION_RESIDUE=1`.
The focused S_44 scenario-entry matrix remains `failures=0`, and the independent
`S_01` entry replay also reports zero failures after the polling-order change.
The default S45
E2E now also checks the first follow-up turn; later captured turns remain
available through `NATIVE_S45_FOLLOWUP_COUNT`, and progression beyond the
captured turn-12 endpoint remains open.

The older fixed-seed captures were also revalidated after the native
eight-pixel non-client-area correction. `live-startup-20261106-020836` still
uses the preceding `1256x536` client rectangles, so its four map-view dwords at
`+0x14/+0x18/+0x1C/+0x20` are exactly two pixels smaller than the current
`1258x538` layout. Passing `NATIVE_S45_LEGACY_CLIENT_INSET=2` normalizes only
those four rectangle dwords; camera, actors, characters, common data and state
remain strict. The second seed (`987654321`) passes with
`NATIVE_S45_FOLLOWUP_CAPTURE=none`. The third capture `025031` uses seed
`123456789`; with both its seed and the legacy inset supplied, it also passes.
`NATIVE_S45_FOLLOWUP_CAPTURE=none` is now an explicit test-input sentinel rather
than an empty environment variable that silently fell back to the default
capture.

After the polling-order change, the complete Web scenario-entry matrix was
rerun with `node tools/verify-all-scenarios-web.mjs http://127.0.0.1:5175`.
All `58/58` entries completed and reported `failures=0`; the ignored diagnostic
report is `analysis/all-scenarios-web-1794280477883.json`. This independently
checks every `S_01-S_57` actor, occupancy, terrain and show/move result against
the captured native entry oracles after the shared movement-completion change.

### Startup ownership and dialogue interaction corrections (2026-11-10)

Cold startup now owns a dedicated 640x440 surface until a native scene command
creates a campaign or battle map. The preloaded S_00 atlas is resource data, not
an owner, and is no longer composed behind startup LOGO, menu closing,
new-game script loading or the first R_00 scene transition. This removes the
battle-map flash by enforcing state ownership rather than painting a clearing
frame over the leak.

`0x42D5F1` applies distinct masks to the left-owned dialogue pane. The portrait
uses `0xFFFFFEA0`, placing it at `panelX + 8`; the continuation pointer uses
`0xFFFFFF00`, placing it at `panelX + 0x50`. The right pane uses `+0x168` and
`+0x150`. Story Canvas text and the registered battle-text port now preserve
those separate formulas.

`0x42DE12` hover rows now execute the visible `0x42E42B(param=0)` result: the
row is filled with palette `0x3A` and text is recolored to `0x12`; pointer leave
restores the normal row. The click-only `0x28` face remains separate.

Opcode 58 gauge changes now consume the registered `0x40D2A9/0x40D3AE` five
presentation values before committing common `+0x12`, instead of jumping
directly to the final loyalty value. The E2E pins `20/22/24/26/28/30` and the
final 30 write.

Battle entry now preserves the visual prefix of `0x44D427`: select
`Spalet[state[0]]`, blit `LOGO.E5` entry 4 at `(0,0x38)`, render the battle
map name through the native `+2/+1/+0` shadow passes, hold the native palette
interval, then maximize the battle window. The title masks are exported from
the exact `0x41E9B4` `CreateFontA(-64,32,700,charset 0x86,SimSun)` path for all
58 IMSG battle names; the production Canvas no longer invokes browser text
layout for this surface. The resize is committed without an intermediate draw,
so the first enlarged frame is the battlefield frame rather than a partially
filled title canvas or black header. The real new-game E2E observes the
level-name surface between completed R_00 and the S_00 battlefield and verifies
the post-entry header is not black.

The battle-entry surface also preserves ownership independently from header
activation. `0x413D13` case 3 owns the toolbar window before actor appearances,
but map/turn labels remain pending until the player-command boundary. Web now
has a separate toolbar-owner flag, so the first battlefield frame paints the
toolbar without prematurely activating the header labels. The title composition
blits `LOGO.E5` entry 4 only over the native `y=0x38..0x1C7` region and composes
the battle toolbar over the top strip. It neither fills a white band nor copies
the preceding story map into that strip. During the `battleEntryPending` half
of the transition, the live `window-75-2.png` frame has four full-width owner
edge rows `#C0/#D9/#F6/#F0` above the first toolbar button; the normal
`#A0/#FF` compact-toolbar bevel must not be painted early. Window maximization is committed
without drawing the partially filled title canvas, so the first enlarged frame
is the real battlefield.

The compact toolbar's top highlight is width-limited to its native control span;
the weather child window retains its separate native white border. This removes
the Web-only continuation of the toolbar highlight across the unused right side
while preserving the already zero-diff toolbar/weather fixtures. Direct
`scenario=N` URLs now also restore the native `640x440` title client, run the
`0x44D427` title presentation before their captured post-prefix scene events,
and maximize only after the title. The direct-entry E2E pins the title client,
the four native owner-edge rows and the final maximized state.

The map-name, turn-name and baseline surfaces are children created by
`0x475D21/0x476063`; they now require the toolbar owner before painting. A
direct-entry state with `toolbarActive=false` previously drew their white
borders and the `#696969` baseline directly over the black owner client. The
owner-boundary E2E requires the complete top `0x38` client region to remain
black while the toolbar child window is absent.

During the `battleEntryPending` interval, the second toolbar row is not blank:
the native entry frame keeps the Weather child window alive as an empty raised
client while the map-name and turn-name controls remain intentionally
unwritten. Web now paints that `216x50` client and its one-pixel native edge at
the recovered `(406,1)` owner geometry. The visible `219x53` shell region is
zero-diff against the captured entry frame, and the direct-entry E2E samples
its left, inner, client, right and bottom edge values.

Movement presentation now retains the current `0x44201B` interpolation pose as
renderer state instead of painting it only from the path loop. The native loop
suspends owner painting, redraws the moving sprite at the sampled pixel offset
and waits one 50 ms tick. Browser timer/native-callback redraws during that wait
previously repainted the actor at its last committed grid cell, which produced
a visible old-position/new-position flicker and could look like duplicate
overlap. Every `draw()` now consumes the same interpolated pose until the next
path sample or final occupancy commit. The focused E2E compares the 48x48 unit
region across a forced concurrent redraw, and the fixed-seed S00 opening E2E
checks every movement step for duplicate visible actor cells.

Attack presentation now applies the same owner-layer exclusion to both
`0x4044E9` and the `0x4218D6` attack-effect fallback. These native paths save
and restore the 64x64 actor surface before drawing the attack frame; the Web
had left the normal scene actor visible underneath, so idle and attack pixels
composited together. Attack participants are excluded from the scene pass and
the scene animation phase is frozen for the presentation while the timeline's
explicit attack/hit frames still advance. Focused E2Es hold the fallback and
full 27-step attack and require both participants to remain hidden from the
scene layer; the normal attack restores the native two phase increments only
after the final frame.

The unit-action controller also had a camera-state ordering defect. `0x45778F`
calls `0x45503F` and then calls `0x451A93/0x451AA4` to project every action
frame. The Web host previously returned the camera captured before
`0x45503F`, so the background centered on the actor while its 48x48/64x64
action frame was drawn from the old viewport origin. That displacement equals
the camera delta and can move a visible frame by multiple cells. The host now
commits `0x45503F` before those projection reads, and the same ordering is
applied to the `0x4218D6` fallback's view record. The targeted E2E centers a
15-row actor, captures every action-frame destination, and requires it to equal
the post-`0x45503F` camera projection.

The same action-6 trace exposed a missing native background transaction. Each
iteration of `0x45778F` restores the buffer captured by `0x4519E6` through
`0x451913` before drawing the next `0x45137C` frame. Web treated both buffer
calls as no-ops, so all four attack frames accumulated on the same surface,
leaving prior limbs and the idle silhouette visible under later frames. The EEX
host now captures the clean surface once and restores it before every action
frame. The focused action-6 E2E pins the native order
`capture/restore/draw` repeated through all four frames.

The first S_00 opening event exposed a second concurrency defect around the
same controller. At text offset `0x1903`, `&黄巾军1 / 去死吧！` is followed by
opcode 80 calls for unit 474 action 6 and unit 235 action 3, with native waits
between them. `0x45778F` owns the action surface and configuration byte +5 for
the whole run, but the Web EEX adapter only suspended requested scene draws.
The browser idle-clock replacement for `0x455CB2` still treated
`renderer.animating` as false, so it could advance byte +5 and repaint the
complete battlefield over the held `0x45137C` frame. The host now enters the
same busy transaction used by combat presentation and, after the first action
frame, rejects any unrelated complete-scene draw until `0x45778F` returns. The
focused action-7 E2E spans both 400 ms idle-clock boundaries and requires all
eight frames to retain the initial phase and every attempted scene repaint to
remain locked. This also restores the native `0x450984` target-resource
registration in `registerAll`, which the complete registry test exposed.

Combat presentation had the same host-clock ownership issue on a second input
path. `0x405744` computes the target hit direction before `0x4044E9`, and
`0x403D85` stores the native 4/8-pixel hit displacement in the presentation
record. The combat controller then reuses those projected screen coordinates
throughout the 27 steps. Web still accepted wheel and edge-scroll camera input
while `renderer.animating` was true, so a 4-pixel native hit displacement could
become an apparent tile-level upward jump when the camera moved between frames.
Wheel/edge camera transactions now stop at the native animation owner, and
`0x45503F` camera follows hold the same busy state while committing their
steps. A focused E2E starts a damaging attack, dispatches a wheel event and an
edge-scroll tick mid-presentation, and requires both the live camera and final
camera to remain unchanged.

The visible S_00 jumper was unit 235, `弓兵2`. Its scripted reaction at
`0x1975` is `action 3` followed by `action 4`; both are ordinary 48x48
`UNIT_SPC`/`UNIT_MOV` frames. `0x45778F` defines
`pvVar8 = screenY*0x30 + 0x38` and passes that battlefield-relative Y to every
ordinary 48x48 `0x45137C` call. The Web port had passed bare
`screenY*0x30`, omitting the 0x38 top offset. Unit 235 therefore drew at
`y=624` instead of the native `y=680`, one row plus eight pixels above its
cell, then snapped back for the surrounding idle frame. All ordinary action
1/2/3/4/8/9/11/12 frames now add 0x38; action 10 preserves its distinct 0x38
idle and 0x34 offset branch. The focused unit test checks every ordinary frame
Y, and the S00 E2E forces slot 23 through actions 3 and 4 and requires both to
equal `battlefieldTop + cellY*48 - cameraY`.

The target-resource overlap was a transient-surface ownership regression.
Before a target was attacked, the 4x2 hover/unit-information row could still be
active. `showNativeTargetResource` captured its pre-dark 0x450984 background
while that row was painted and also composed the row after the result panel,
so the old name and gauges remained baked into and above the settlement
surface. Native `0x450984` owns a fresh 4x2/4x3 transient. Web now consumes the
unit-information row before capturing the pre-dark frame, and keeps the result
panel as the final layer until the existing `0x45461C -> 0x453E32` cleanup.
The compact target-resource E2E first paints the hover row, then requires it to
be absent during every result-panel draw while preserving the 4x2 pending view
and animation cadence.

Resource 193's template dimensions came from an isolated `PrintWindow` capture
that includes a five-pixel shadow around every edge. The live startup event log
records its actual `GetWindowRect` as `209x172` around the `203x143` client,
giving a three-pixel frame and client origin `(3,26)` rather than the isolated
capture's `(8,31)`. Web now normalizes resource 193 to the live window geometry
and crops the five-pixel shadow from the inactive capture. The active client
remains RGB-exact against `window-05-0.png`; the E2E pins the 209x172 frame and
the verifier pins both the active client and shadow-free inactive window at
zero differences.

A live `PrintWindow(hwnd, hdc, 0)` capture at
`analysis/live-startup-20261112-120145/window-10-2.png` closed the remaining
active-window gap. The original caption is a light-blue vertical gradient with
black text and no close glyph for resource 193; the Web was synthesizing the
inactive gray caption and adding a close glyph even though the four-button
dialog has no system-close affordance. Resource 193 now composites the exact
live 209x172 active window and overlays only its native pressed-button state.
The captured active window is kept at `tests/fixtures/native-main-menu-window.png`
and `tools/verify-native-main-menu-client.py` now requires zero pixel
differences for the active window as well as its client and inactive form.

The battle-entry title transaction also owns the missing `SE04.WAV` cue.
`0x44D427` first reaches `0x474619 -> 0x4744D4` to stop CD audio and
`0x474652` to stop the shared sound channel, then calls `0x4746CA(...,4)`.
Because mode zero uses the native loop flags, the cue remains active while the
LOGO.E5-4 level-name surface is displayed and is stopped by the closing
`0x474652`. The Web title transition now applies that same stop/start/stop
order. The direct-scenario E2E samples the title while the native sound state
still has current id `4`. Its duration includes the ten-frame `0x41E405`
palette reveal, the three-tick `0x41E405` tail and the subsequent
`0x403340(...,0x1E) -> 0x42C4E0` thirty-tick hold, approximately 2.1 seconds
at the native 50 ms tick. The E2E rejects both the previous 0.5-second stop and
any duration beyond three seconds.

The live S00 control trace
`analysis/live-startup-20261029-014850/events.jsonl` also exposed an ordering
error between the opening EEX branches and the first AI passes. At
`S_00.eex` offset `0x1e23`, branch `1/0` and slot 210's loyalist line run
before the friendly side loop; only then do NPC slots 18/19/20 move. Branch
`1/1` materializes Liu Bei, Guan Yu and Zhang Fei afterward, followed by the
hostile pass. Web had run the friendly pass before branch `1/0`, which shifted
the line, NPC movement and principal-party appearance relative to each other.
`runS00OpeningEvent` now preserves the native order
`branch 0 -> branch 1/0 -> ally pass -> branch 1/1 -> enemy pass`. The focused
E2E records both side-loop and `runOpeningEvent` call positions and rejects
the old interleave. It additionally pins the final S00 music selection to the
native mapped track `8` and verifies that the victory-condition text and first
displayed player turn are committed before player control returns.

The S00 checkpoint replay had a second presentation shortcut: opcode 83
normally enters `0x441744 -> 0x4419B6`, but the replay branch wrote only the
terminal status and occupancy. That removed the three scripted opening vanish
presentations on slots 23, 24 and 20 even though the final actor state remained
correct. The checkpoint now suppresses only already-applied map/setup commands;
unit retirement always runs the native vanish timeline. The opening E2E records
`playUnitRemoval` at `{23:0}`, `{24:0}` and `{20:0}`. A separate normal-entry
test uses no `skipStory` flag, advances only the message pump, and requires
every `animatePath` call to execute one callback per direction with a nonzero
duration before reaching player control.

The toolbar end-turn path exposed a command-state regression. Native
`0x449CAE` publishes state `+0x01 = 6` specifically for the asynchronous side
loop, but a later terminal guard in `endTurn()` rejected every nonzero value,
including `6`. Clicking the visible End Turn button therefore refreshed the
view and returned without running either side. The guard now accepts only the
live player value `0` and the end-turn value `6`; terminal value `3` and other
states remain rejected. The campaign-facing turn label is initialized once at
new-game entry and no longer reset by the follow-up S00 session rebuild. The
button-path E2E, allied-AI victory and Cao Cao defeat branches now pass through
the actual command path rather than calling `endTurn()` directly.

The phase/turn overlay had two remaining host mistakes. `0x41E9B4` centers
text against the complete `GetClientRect` passed by `0x44AC28`; the Canvas was
adding the 56-pixel battlefield top a second time, placing every phase and turn
label 56 pixels too low. It also advanced each 48-pixel column from
`requestAnimationFrame`; that direction was correct because `0x47EAC4` is a
non-blocking peek/dispatch and the original wipe is fast. The slow 50ms-per-
column experiment was rejected. The text issue also included the palette:
`0x47D239` selects 0x2A/0x24/0x12 from the B/R/G battle map palette, not the
scene palette. Main text is `#F0F0F0`, with blue and purple-blue offset passes.
Focused tests pin `y=(clientTop+clientBottom-height)/2`, the exact palette RGB
and the fast frame-driven reveal.

The S00 pre-player top bar had the wrong toolbar owner. Native controls in
`analysis/live-startup-20261029-014850/events.jsonl` switch at `S_00 @ 0x1800`
to the compact ToolbarWindow32 before player control: at t=82.4s the live
toolbar rectangle is `[3,46,643,102]` (56-pixel toolbar) and the Weather child
occupies `[410,50,626,100]`, while map/turn labels remain blank. The Web had
kept the full 40-pixel story toolbar throughout `battleEntryPending` and only
switched after `battleStarted`. The HUD owner now selects compact as soon as
`nativeBattleSceneEntered` is true, while text visibility remains suppressed
until the player-command boundary. R_00 still uses the full story toolbar.
The focused E2E pins `compactToolbar=true` and `storyHeaderLabels=false` in
every pending S00 sample.
