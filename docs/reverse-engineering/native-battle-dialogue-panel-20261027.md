# Native battle dialogue panel parity

## Defect found

The Web dialogue presentation was a `640x80` bottom bar with a flat
`#f0f0f0` field. The original `0x42D5F1` active-character branch is a
`432x96` textured panel with:

- an alternating left/right pane selected by the active text record;
- a vertical actuator-relative top/bottom placement;
- the `0x18DC0` 48x48 MARK.E5 panel tile;
- a `320x64` speech surface;
- a blue character name at panel `+16,+14`;
- a selected `FACE.E5` portrait at panel `+360,+8` (64x80);
- the panel border colors selected by `0x473202`.

The previous host implementation did not execute or preserve any of this
geometry. A live capture at
`analysis/live-startup-20261027-120546/window-65-2.png` shows the actual
`(192,328,432,96)` lower-right panel in a `640x440` client.

## Recovered inputs

- `0x42D5F1` computes the active panel as `0x1B0 x 0x60`.
- The lower panel begins at `clientHeight - 0x70`; the top panel begins at
  `0x38`.
- The right pane begins at `clientWidth - 0x1C0`; the left pane begins at
  `0x10`.
- `0x41E6A3` supplies the text surface, while `0x41E8E1` blits the 64x80
  portrait selected by `0x4075A7`.
- `0x4735BB -> 0x473202` supplies the textured panel and its three bottom/right
  shadow passes.
- Panel tile indices `108`, `129`, and `130` resolve to captured RGB values
  `(224,208,176)`, `(208,208,160)`, and `(176,176,128)` in this scene.

The speaker name to character-record mapping is exported from the original
512-record table to
`data/mappings/native-character-name-index.json`. Numeric EEX speakers remain
authoritative; named speakers resolve through this captured table before any
runtime actor-name fallback.

## Web closure

`BattleCanvas.showNativeDialogueLine()` now carries the optional native
speaker id, resolves the captured character index, toggles the pane on record
change, and draws the resource-backed panel, portrait, name, text and tail.
The pre-existing transparent HTML dialogue node remains only as the browser
input/accessibility surface for advancing and choosing.

Baseline images:

- native full frame:
  `analysis/live-startup-20261027-120546/window-65-2.png`;
- native crop:
  `test-results/native-dialogue-crop-2x.png`;
- Web same-size crop:
  `test-results/native-story-slot2-web-640x440.png`.

The `0x42DE12` choice branch is now also drawn through Canvas as the centered
`432x96` panel with `288x18` rows at `0x14` spacing. Its transparent HTML hit
buttons are positioned from the same logical rectangles and return the native
1-based choice result. The focused E2E checks both the visual panel and every
row hit rectangle. States outside the captured S00 dialogue remain tracked in
the parity closure ledger rather than being inferred from this single frame.

Subsequent whole-panel verification corrected two remaining assumptions. The
speaker name also uses the 16px game-font state rather than the 12px dialog
atlas, and the body cell origin is `panelX+horizontal+0x20`. For the captured
`许子将 / 请留步！` frame, the complete `432x96` panel now has zero differing RGB
pixels, including the 240-pixel blue name, 331-pixel black body, texture,
portrait and edges. `npm run verify:story-dialogue-panel` enforces the full
surface hash.

## Resource-level correction (2026-10-28)

The active-speaker layout had used the correct outer geometry but still drew a
hand-authored rounded bubble. Pixel comparison against the live 432x96 frame
showed that `0x41E6A3` supplies a solid `0x12` rectangle and the two 16x64
resources at `MARK.E5:0x19AC0/0x19EC0` are the rounded end caps. The 16x16
tail is `0x199C0` for the left pane and `0x198C0` for the right pane.

Canvas now uses those exact indexed bytes for both `0x42CB6D` combat phrases
and the active `0x42D5F1` story panel. The recovered colors are
`0x80=(240,240,192)`, `0x83=(144,144,96)`, `0x85=(112,96,64)` and
`0x87=(80,64,32)`. The focused story E2E now requires the `0x80` top edge,
`0x83` first bottom edge, 17,000 or more `0x12` white pixels, black body text
and the blue `#0000f0` character name. It also records the native layout in
`nativeDialogueState()` so later scenario variants can be compared by geometry.

The no-character branch was still a separate `640x80` bottom bar even though
its native path is part of the same `0x42D5F1` function. It now uses the
pseudocode layout directly:

- centered `0x150x0x90` panel;
- origin `((clientWidth >> 1) - 0xA0, ((clientHeight - 0x5A) >> 1) - 0x10)`;
- text at `+0x18`, first row `+0x14`, row advance `0x1E`;
- at most four rows and color triple `4/0xAC/0`.

The focused E2E forces a no-speaker message and requires `336x144` geometry,
`activeCharacter=false`, and the same `0x80/0x83` native panel edges.

The choice branch previously used the ordinary beige dialogue tile even though
`0x42DE12` calls `0x4735BB(..., selected=1)`. It now uses
`MARK.E5:0x1ABC0` and the selected-edge sequence `0x13/0x18/0x1A/0x1C`,
resolving to `(224,224,224)`, `(144,144,144)`, `(112,112,112)` and
`(80,80,80)` under the scene palette. The white text surface, `0x198C0` tail,
`0x19AC0` left cap and `0x19EC0` right cap now use the exact
`0x120x0x40`/`0x10x0x40` positions from the pseudocode. The choice E2E samples
the selected face, text surface, top edge, all three bottom edges and the
normal `0x42E42B(param=0)` text recolor. The text prefix is rendered through
the native `0x1F` pen captured below. The
click-only path fills the row with `0x28` and changes the text to `0x12`. The
HTML hit layer now calls that press
state before hiding, waits the native two-tick interval and only then resolves
the 1-based choice. E2E synchronously observes the pressed `0x28` row during
that interval and then receives result `2`.

The free-text `0xAC` and normal choice `0x1F` colors must be expanded from the
unpacked scene palette R/G/B nibbles. `mapPalette` retains the native B/R/G
byte order used by indexed surfaces and must not be used directly for text
RGBA. A live S00 capture showed that `0x42DE12` sets the normal row pen through
`0x40EC84(0x1F)`; the previous Web `0x3A` pen was a port error. The pressed-row
`0x28` transformation remains covered separately by the two-tick selection
state. Focused tests derive expected CSS colors from `scenePalette`
(`nibble * 0x10`) and verify normal choice and free-text pixels.

The fifteen-step `0x42FD5A` portrait dissolve now executes in Canvas. The
source is the indexed 64x80 FACE resource; the destination is reconstructed
from the freshly drawn selected `0x1ABC0` panel; the source and background are
converted through the native B/R/G palette ordering and passed to the
registered `nativeBlendIndexedPixels` implementation. Stages run `15 -> 1` on
50 ms native ticks, and choice input remains paused until stage `1` completes.
The choice E2E observes the unpressed fade state and device-pixel hash at stage
`15`, waits for stage `1`, requires a different portrait hash and only then
accepts the two-tick pressed state. `nativeDialogueState()` records the full
executed sequence, and the E2E requires exactly `[15,14,...,1]` rather than
only checking the endpoints.

The native mix function itself now has a fifteen-frame differential oracle.
`tools/verify_portrait_dissolve_native.py` loads FACE 185, uses Spalet 54 as the
source palette (`param_8`) and Pmpalet 0 as the destination/global palette,
builds the real lookup through `0x42FCC6`, and calls native `0x42FD5A` for
stages `15..1`. `tests/unit/native-portrait-dissolve.test.ts` matches every
5120-byte indexed output byte-for-byte.

`0x42FD5A` supports a separate source palette in `param_8`, while destination
colors use global `DAT_00497770`. The actual `0x42DE12` caller passes
`param_8=null`, so both sides fall back to that global palette. Web now keeps
the raw native BGR palette and native lookup separately from the channel-rotated
palette used by Canvas fill colors. MCALL blending likewise distinguishes event
source palette from the direct destination palette.

The complete composed panel has now been captured at all fifteen stages on
`2026-10-29` in
`analysis/live-startup-20261029-201028`. The capture records the real GBK
choice text from `choice-panel-enter`, character index `0`, the full `0x48`-byte
character record and the `0x2A8`-byte common record. Exact stage frames are
named `choice-surface-stage-15-flipped.png` through
`choice-surface-stage-01-flipped.png`.
`tools/verify_choice_panel_native.py` validates the event order, GBK text,
panel crop, stage hashes, the pre-portrait panel background and the pressed-row
frame. The current capture produces 15 sequential stages and 15 visually
distinct surface crops.

`0x42FD5A` receives its stage as a byte in argument six. The low byte must be
used; reading the complete stack dword exposes unspecified high bytes on some
calls. A frame is only complete after the immediately following `0x47E09B`
presentation, so the observer captures on that function's leave hook rather
than on `0x42FD5A` itself.

The stage itself is captured synchronously from the native indexed DIB, not
from a delayed window screenshot. At `0x47E09B` leave, the observer reads the
active layer, the bitmap pointer from `0x4BA21C`, the stride and height arrays
at `0x4B9220/0x4B9AE0`, and the `0x4B9548` RGBQUAD table. The game surface is
`1552x928` with the active `640x440` image stored bottom-up in the first 640
columns. The flipped surface is the canonical oracle; the `432x96` panel is at
surface `(104,156)`. Window PNGs remain diagnostic only because the host
message thread can observe a later draw.

The complete-frame comparison exposed a Web data defect: the selected-panel
texture colors `0x14/0x15/0x16` were recorded as white/white/light gray rather
than the native `208/192/176` grayscale triplet. The native DIB palette table
confirms these values. They are now asset-local captured colors; the unrelated
unselected panel and pointer indices retain their own captured RGB entries.
The native scene transition loads `PMPALET.E5[70]` before this choice. Web now
keeps that resource's raw channels in `nativeScenePalette`, builds its native
lookup, and uses that pair for `0x42FD5A`; the separate RGB-oriented
`scenePalette` remains for Canvas colors. With the same runtime palette input,
all fifteen aligned `432x96` panels match byte-for-byte at 100%. A page still
on the `skipStory` battle palette matches 94.2-99.5%, which isolates the
remaining error to palette-state selection rather than blend code.

The native 15-stage loop does not draw the white text surface or choices. Those
are drawn after the portrait dissolve. The Web now keeps
`dialogueChoiceInputReady=false` during stages `15..1`, draws only the selected
background and portrait, then sets input ready and draws the complete text
surface. The focused E2E checks that all fifteen transition frames hide the
text surface before accepting the completed panel.

The pressed-row frame in the same capture shows that native
`0x42E42B(param=1)` fills the complete `0x120x0x12` row with palette `0x28`
and renders its text through palette `0x12`. Web now paints that full-row
background and white text instead of only changing the glyph color.

The Web side is reproducible with:

```text
node tools/capture_choice_panel_web.mjs analysis/live-startup-20261029-201028 \
  --out analysis/web-choice-panel-201028-nativepal --native-palette
python tools/verify_choice_panel_native.py \
  analysis/live-startup-20261029-201028 \
  --web-dir analysis/web-choice-panel-201028-nativepal
```

The Web capture loads the native character/common records from the observer,
uses the same GBK choice text, renders all fifteen stages to a Canvas, and
writes `capture.json` plus stage PNGs.

The cropped native stages and palette resources are checked into
`tests/fixtures/native-choice-panel/`. The focused E2E first checks the
`skipStory` state at no less than 94% exact pixels, then loads
`loadNativeCampaignMap(70,70)`, verifies that the generated native palette and
lookup equal the captured values, and requires all fifteen stages to match
their fixtures at exactly 100%.

The ordinary `newGame=1` route is separately verified without that direct map
override. R00 starts from clean captured character/common tables, writes the
native scenario gauge to common `+0x12`, maps scene mode 2/key 30 through
`0x40BC37` to resource 70, and reaches the same choice. The E2E checks the
actual character bytes, common bytes, PMPALET 70 and lookup before requiring
all fifteen stages to match at 100%. It then continues through `S_00.EEX` and
checks the native player/NPC actor, terrain and occupancy fixtures.

`observe_live_game.py --capture-choice-dissolve` installs only the natural
`0x42FD5A` observation path. Global function replacement is gated behind the
separate `--invoke-choice-panel` flag because replacing the message pump before
the game reaches battle state causes a native busy loop. The observer records
the native stage/width/height, captures the indexed DIB synchronously at
presentation, records the input character state, and also writes a diagnostic
GDI `PrintWindow` image. The path is inactive unless the flag is supplied.
