# Startup window and main-menu surface

## Native window lifecycle

The live startup capture `analysis/live-startup-20261017-005637` records a
`640x440` client while the chapter LOGO and main-menu command dialog are shown.
After entering the battle, later captures in the same run are `968x832`. The
scenario-size E2E also verifies that different maps change the Canvas backing
resolution without CSS scaling.

The native `0x47B75A/0x47BAC7/0x47BDE5` path remains the source for normal and
maximized battle geometry. Browser host resizing must therefore update the
logical Canvas surface, generated HUD/modal geometry and input transforms; it
must not resize only the CSS presentation of a fixed game image.

## Main-menu regression

Web previously applied the maximized battle-window geometry while the startup
LOGO was active. The `640x400` chapter LOGO was drawn at native `(0,40)`, leaving
the previously initialized battle scene visible to its right and below. The
startup main menu then appeared as an overlay on a mixed title/battle scene.

The startup presentation now selects the native `640x440` base client until the
final LOGO state ends. Its top strip is rebuilt as the native shell:

- system-face background;
- native toolbar buttons without campaign indicators;
- empty map-name, turn-name and progress controls using the native control
  rectangles and bevel colors;
- the final chapter LOGO and three emblem blits;
- dialog layers, including resource-193 main menu, above the startup surface.

Battle HUD text and floating child commands are suppressed while the startup
surface owns the client. The untrimmed `640x440` client is now RGB-exact against
`tests/fixtures/native-startup-client.png`: `0` differing pixels out of
`281600`. The menu-over-logo state is captured in
`analysis/web-startup-main-menu-20261103.png`.

### Native startup palette transitions (2026-11-09)

The battle-startup host previously recorded `0x41E222`, `0x41E405` and
`0x41E5C2` in the call trace but returned zero from the browser dispatch.
Static LOGO surfaces therefore appeared immediately, remained at full palette
for the configured delay, and changed without the native fade-out.

The startup transaction now emits explicit presentation requests for the
immediate clear, ten-level fade-in, three-tick full-palette hold and staged
fade-out. Each still surface retains its native indexed pixels and the raw
4-bit LOGO palette, so `nativeShadePalette41e405` runs before the native channel
rotation and `*0x10` display expansion. Applying `0x41E405` to an already
expanded RGB palette would use the wrong input units even though every level
index looked correct. The browser therefore regenerates every level with the
native palette range and integer scaling instead of applying CSS opacity or
double-scaling an expanded image. The
focused startup E2E pins the request order and executed level history:
`clear[0]`, `in[0..9]`, `out[10..0]`, `clear[0]`, `in[0..9]`, with the final
palette level restored to `10` before the main menu becomes visible. The same
test inspects a non-black level-5 palette entry and independently recomputes
`floor(raw4bit * 50 / 100) * 0x10` after channel rotation, preventing a future
regression back to expanded-RGB shading.

The startup host now also preserves the `0x41E5DB/0x41E5F6` owner draw-depth
pair. Those calls bracket native surface composition, so the Canvas `draw()`
method refuses intermediate paints while the depth is nonzero. This matters in
the browser because idle/effect timers can fire during a synchronous native
transaction and otherwise expose a half-composed frame. The production startup
E2E requires the observation depth to become nonzero and return to zero after
the transaction.

The four resource-193 commands follow standard native push-button input
semantics rather than dispatching on browser pointer-down. Pointer-down records
the pressed control and paints its native pressed frame; only a release inside
the same control sends the dialog's `WM_COMMAND/BN_CLICKED` equivalent. Moving
outside before release clears the press without executing a command. The main
menu E2E verifies hover, pressed, inside-release and drag-out-cancel states.

`0x41BF67` selects CD track `0x12` before entering this dialog loop. The
production startup path now invokes that same `0x4745FE` selection, and the
browser audio host retains the requested track across an initial autoplay-policy
rejection so the next user gesture resumes it. Button completion also enters
the shared `0x465392` UI-sound path with sound id zero; the effect is preloaded,
so the first click reaches the native one-shot dispatcher synchronously.

Command `1027` owns the transition out of the startup transaction. It now
releases both the resource-193 dialog and the completed chapter-LOGO surface
before the `R_00` opening scene begins, preventing the startup image from
remaining as a backdrop. The simulated Windows title bar is browser chrome and
is explicitly non-selectable and non-draggable; its control hover behavior
remains unchanged. A caption double click still follows the native
`WM_NCLBUTTONDBLCLK` maximize/restore activation because the native style has
`WS_MAXIMIZEBOX`.

## Verification

- `native startup video and chapter LOGO preserve native sequence and pixels`
  checks the native media order, `640x440` startup client and zero-pixel full
  startup surface.
- `clean startup reveals only after the native startup surface paints` keeps
  the document hidden through module evaluation, delays the first DOM reveal
  until the startup renderer has painted its first native frame, verifies the
  512x384 `PRESS.AVI` decode at native `(64,28)`, and checks that its Opus track
  is present and unmuted.
- `third-wave static frame retains the native Logo.e5 pixels and colors`
  compares the complete 640x480 `LOGO.E5` entry 12 surface against the fixture
  exported by `tools/export-native-third-wave.py` and requires zero differing
  RGB pixels. The fixture applies the native persistent palette sequence
  `LOGO_P.E5` entry 0 -> entry 3 -> entry 0; using entry 0 for the publisher
  still produced the characteristic rainbow channel swap. The visible 640x400
  region also matches native cold-start capture
  `analysis/live-startup-20261106-101205` except for its capture-host black
  overlay.
- `post-battle GAME OVER uses native LOGO entry 7 and retry prompt` verifies
  the 0x42C0A2 LOGO_P entry-2 palette, the 640x400 surface at `(0,40)`, and the
  resource-340 retry dialog. `retry acceptance clears GAME OVER and presents
  the chapter logo frame` verifies the same-document 0x42BD60 handoff, all four
  logo placements and return to the application menu. `rejected retry presents
  the native KOEI exit surface before teardown` verifies the
  `0x42B5F0(1) -> 0x42B6B2` LOGO entry-6 palette/surface, terminal teardown and
  close request. Regenerate the GAME OVER oracle with
  `python tools/export-native-game-over.py`; regenerate the exit oracle with
  `python tools/export-native-game-over.py --entry 6 --palette-entry 1
  --output analysis/logo6-decoded.png`.
- `mute query hard-mutes startup video and blocks gesture unmute` verifies that
  the host-level `mute=1` override marks the decoded video element muted before
  playback and does not restore its audio track on the first browser gesture.
- `startup LOGO ignores clicks because its native pacing gate is zero` verifies
  that the five-second Logo clip cannot be skipped by a canvas click.
- `new game command starts the native R_00 queue in the current document`
  drives resource-193 command `1027` through the real pointer path and requires
  an unchanged URL, no main-frame navigation, a hidden main menu and an active
  `R_00` transaction. It also requires the chapter-LOGO surface to be released,
  the UI-sound dispatcher to receive id zero, and sound zero to be prepared.
- `clean startup reveals only after the native startup surface paints` requires
  startup track `0x12` to be actively playing after the menu appears and checks
  that the simulated title bar, APPMENU bar and small-map caption cannot be
  selected or text-dragged. The test performs real mouse drags across all three
  native chrome surfaces while retaining the title-bar and small-map button
  hover behavior.
- `native client size follows each scenario without CSS scaling` checks that
  Canvas width/height and CSS width/height follow different map dimensions.
- `save dialog controls stay aligned after viewport resize` checks that HTML
  hit layers follow regenerated Canvas geometry after resize.

## Browser boot visibility

The clean URL previously exposed the static diagnostic shell before the module
graph finished loading. A 100 ms startup capture,
`analysis/web-startup-2026-11-05T07-27-02-847Z`, showed the visible `S_00`
heading, scenario selectors, loading status and battle command buttons during
the first 0.5 seconds. The same capture then showed a partially initialized
native window before the first startup media frame.

`index.html` now establishes a native-black boot guard before the stylesheet or
application module is evaluated. `BattleCanvas` reports the first successfully
painted startup video, LOGO still or fallback render, and only then removes the
boot guard. The captured post-fix sequence
`analysis/web-startup-2026-11-05T07-31-08-205Z` has no debug DOM visible in any
pre-startup frame; the shell appears only when the native startup surface is
ready.

The startup decoder origin was previously calculated while the shared renderer
still held the 968x592 battle viewport. It remained fixed after the startup
client returned to 640x440, shifting `Press.webm` to `(228,104)`. Video origins
are now calculated at paint time against the current startup client, restoring
native `(64,28)` for the 512x384 Press clip and `(160,100)` for the 320x240 Logo
clip. Browser autoplay now attempts the native unmuted path first and only falls
back to muted playback when the browser rejects audible autoplay.

The migrated Opus tracks were present for both startup clips. Decode matrices
for matching Press/Logo AVI and WebM frames differ only by lossy-transcode noise
(mean absolute RGB channel error below 1.4/255); the Koei logo's initial gray
fade is present in the source AVI and is not a Web palette defect.

The `mute=1` query is a browser-host accessibility override rather than a
native game setting. It is applied to startup AVI/WebM playback as well as the
Web Audio host, so it cannot leak the `PRESS.AVI` or `LOGO.AVI` soundtrack.
Without that query, the native unmuted path is still attempted first and the
muted fallback is used only when browser autoplay policy rejects audible play.

AVI input ownership now follows `0x41F4BD`/`0x41EFBE`. Only clips entering the
native `0x42C646(pacing)` path are interruptible, and only a click inside the
centered AVI child-window rectangle can stop the clip. Clicks outside that
rectangle leave playback running. The third media argument is the native
`resumeRequest`; it is not a stop flag. In particular the startup Logo call
`[0,0,1,0,0]` has a zero pacing argument and remains non-skippable.

## Third-wave static frame and process continuity

The visual sequence is not three videos. The native `0x42B95E` presentation
trace is `PRESS.AVI`, static `LOGO.E5` entry 12 (第三波), a 3000 ms delay,
`LOGO.AVI`, then the static chapter LOGO and emblems. Entry 12 has no audio
track. Its green/yellow/red/blue horizontal bands are part of the original
indexed image sourced from `LOGO_P.E5`; they are not VP9 chroma artifacts and
must not be removed by the host.

Startup AVI completion also no longer paints the underlying battle surface
before the next static LOGO is committed. The native trace has no intermediate
frame between those requests, so the startup path retains the final decoded AVI
frame until the following still is ready.

Resource-193 command `1027` remains inside the existing native process. It
initializes character sources, installs the fresh checkpoint mode, loads
`R_00.EEX` and then `S_00.EEX`, and runs the native new-game opening. Reloading
the document or adding a `newGame=1` URL parameter is not part of the original
control flow.

The chapter-LOGO pixel fixture waits for the completed startup transaction to
open the application menu before hiding that menu and sampling the retained
LOGO surface underneath. Waiting only for the LOGO still allowed the later
asynchronous menu-open step to race the capture and produce a false failure.
After this ordering fix the chapter-LOGO test passes five consecutive runs.

## Resource-297 startup leakage

The effect-object initialization path invokes registered `0x419D22` while the
application is still at runtime mode zero. The browser adapter interpreted
that call as permission to realize all four resource-297 child windows and
forced them visible, so `出兵/装备/买进/卖出` were painted over the startup
main-menu surface. They also remained visible in the initial `R_00` scene.

The four-dialog adapter now distinguishes handle initialization from campaign
presentation. `initialize()` creates the native dialog handles but leaves the
browser child windows hidden; only `showAt()` realizes them for the campaign
EEX path that owns resource 297. The Canvas draw path also rejects startup,
main-menu and active battlefield states.

`startup and initial R00 keep campaign commands hidden` starts from the clean
URL and verifies runtime mode `0`, a visible startup/main menu and four hidden
command windows. After control `1027`, the initial `R_00` dialogue must retain
all four windows hidden at runtime mode `2`.

## R_00 surface and input isolation

The preloaded S_00 checkpoint was also leaking its battle actor table into the
opening story. Campaign/story frames now draw PMAPOBJ scene objects without the
mode-3 battle-unit render list. Mouse hover, left-press dispatch and wheel
camera scrolling are disabled whenever a dialogue is present; wheel input is
also ignored during startup, main menu, full-screen phase transitions, game
over/exit, and modal surfaces.

R_00 uses the native mode-2 scene projection with effect origin `(60,25)`.
`0x4272C5` subtracts `originY*8`, so the native probe at story offset `581`
reports screen positions `(272,124)`, `(352,84)`, `(224,260)` and `(432,44)`
for identities `4277/4096/4253/4278`. Using origin Y zero retained those
logical cells but shifted every sprite down by 200 pixels.

Opcode-20 speaker display now reads the formatted character-name bytes at
character `+0x37`, written by `0x42D5F1 -> 0x407757`; no token suffix is
stripped or guessed. The first external speaker keeps the initial left-side
pane, and subsequent speaker changes toggle the pane as before.

The startup main-menu environment command now invokes the native settings
opening function directly. It no longer hides the menu and then depends on a
DOM button click to reopen resource 298.

Resource 298 closes back into the same resource-193 menu transaction for both
the native confirm/apply and cancel paths. The focused startup E2E clicks the
native settings control, verifies that the menu is hidden while settings is
visible, then dismisses settings and requires the menu to be visible again.

## R_00 effect-object table isolation

The native `0x49CF68` object table is memory-backed and belongs to runtime
mode 2 during `R_00`; it is not the mode-3 battle-unit render list. A previous
host adapter called its browser `draw()` helper from `clearNativeEffectObjects`,
which immediately re-materialized the preloaded S_00 units through the custom
`nativeBattleRenderOrder` bridge. The subsequent scene rebuild expanded that
leak to all 128 object slots. The native `0x426BD5` function only performs the
three reset calls per slot (`0x42ABF0`, `0x42AF50(record,0)` and
`0x4728A0(record,0)`); it neither draws nor rebuilds units.

The clear path writes the memory-backed table directly and does not redraw.
The battle render bridge is explicitly limited to runtime mode 3, so startup
and mode-2 story frames cannot synthesize unit slots. `R_00` now rebuilds only
its own PMAP object records instead of the preloaded battlefield's 128-slot
leak. The focused tests verify the `0x426BD5` table clears, the first `R_00`
dialogue has an empty `0x49CF68` battle render order, and a mode-3 render-order
test still consumes live actors.

Opcode 50 now resolves the same memory-backed table through `0x42896A`, uses
the PMAP row width for both distance construction and `0x42836E` cost lookup,
and waits on the native 50 ms `0x42A361` sequence before executing the next
story command. The first dialogue now reaches the four native target cells and
renders 1,409 object pixels instead of remaining at the four spawn cells.

The empty story header now preserves its native surface paint without exposing
map/turn text. `0x47622D/0x47631D` paint the map and turn background patterns
separately from their text passes, and `0x47EF5F` blits the complete 176-pixel
turn surface even though `0x47631D` rewrites its first 128 pixels. The Web host
now pre-paints the full child surfaces and skips the numeric turn renderer
while the battlefield is inactive. The two `0x4613F3` toolbar emblems apply the
native `(247,0,255)` transparency key instead of painting the key color.
Against native capture `live-startup-20261109-063913/window-15-2.png`, the
same-state 640x40 toolbar region is reduced to 11 differing pixels, all at one
animation pixel of the right emblem.

The four moving records now also have a captured `0x42A2C4` draw trajectory.
The fixture `tests/fixtures/native-r00-effect-trajectories.json` contains
identities `4277/4096/4253/4278` with `42/31/31/20` observed states from
`analysis/live-startup-20261109-072508`. Web records the same moving-object
state around `0x42A361`; after allowing the valid `y=5` pre-draw tick, every
native observed `(x,y)` cell through the endpoint matches exactly.

That draw hook cannot distinguish same-cell camera redraws from controller
ticks by itself. The observer now records complete `0x40`-byte before/after
snapshots at native `0x42A361` entry/exit. Capture `084259` contains
`43/32/32/21` frame ticks for the four identities. Web now matches each tick's
cell, flags, state, direction index and direction value through the endpoint.

`0x429908` schedules its wait at the start of an iteration and blocks at the
end. If dialogue inside that iteration releases after the deadline, the next
iteration begins immediately; it does not wait for a fresh browser interval.
The Canvas host now requests the `0x429908` tick directly when
`hideNativeDialogue` resumes the scene loop. The focused startup E2E patches
`tickNativeEffectSequences`, releases a real R00 dialogue, and requires exactly
one tick request in that same event-loop turn while still requiring zero
effect advances during the dialogue itself.

The same first-iteration rule applies after save restoration replaces all 128
`0x49CF68` records. `reloadNativeEffectTable` resets the last-tick baseline;
it now requests the first `0x429908` iteration immediately instead of waiting
for the next browser interval. A focused E2E spies the scheduler and requires
one synchronous request from the reload boundary, and the save-restore roster
E2E remains green.

Initial startup has the same dependency in a different order: the effect table
is installed before the session connects global RNG `0x48ECD4`. The first safe
point for an effect iteration is that first `setNativeGameRng` connection.
Web now requests exactly one initial iteration there and does not repeat it on
later RNG replacements. A separate scheduler-state E2E calls the setter twice
and requires one request.

External wake requests are coalesced, not dropped: dialogue release, save-table
rebind or initial RNG connection can arrive while another `0x429908` tick is
still awaiting its inner scene work. The host now records a pending request and
starts one follow-up iteration when the active promise completes. A single
scheduler task remains in flight, and the focused E2E holds a tick open,
submits two wake requests, releases the first tick and requires exactly one
follow-up call.

The tick differential found two host defects. The `0x48B920` direction-table
adapter had used an all-zero table instead of the 19 extracted 9-byte native
definitions, and `0x42A4F5` exposed only two bytes of the selected definition,
so indices beyond the first still read zero. The runtime now uses
`NATIVE_EFFECT_RESOURCE_DEFINITIONS` and exposes the complete `0x100` table
window.

The native `0x429159` target capture `085755` records eight arbitration steps.
The first paths use bits `0/1/2`, and a concurrent later target uses bit `3`;
transaction gaps include `42/46 ms` for concurrent starts and longer explicit
path waits. Web's target/path-bit arbitration and same-cell projected screen
fields are not yet claimed exact.

Remaining R00 boundary: per-tick cells and direction-table results are
verified; dialogue-release does not add a second interval. Path-bit
concurrency and wall-clock starts outside the dialogue boundary, projected
screen-phase ordering within one cell and pixel-exact palette composition
remain open.

