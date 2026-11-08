# Native MCall animation rendering

## S00 phoenix call chain

The S00 turn-two branch `segment 1 / branch 2` contains two opcode-107
instructions for the fire-phoenix sequence:

```text
offset 8896: x=10, y=8, dispatch=105, focus=0
offset 9191: x=10, y=8, dispatch=109, focus=1
```

Native `0x41405B` treats dispatch values at or above `100` as MCall resource
selection. `105` selects `Mcall05.e5` through `0x4217FF`, which formats the
native filename and starts `0x402F7F`. The later value `109` is the special
`0x6D` replay branch and calls `0x421879`; that projects the target cell,
pumps the loaded resource through `0x403014`, sets the native timer to four
ticks, and waits through `0x42C4E0`.

`Mcall05.e5` contains 30 `300x300` frames with a 100-tick interval. Each
timeline row has an image, optional palette and mask, strength, blend mode,
and an offset from the projected cell centre. The rows move the phoenix from
an upper-right approach across the cell and then upward into the recall pose.

## Web correction

The previous browser implementation loaded `public/assets/effects/Mcall05.gif`
and redrew that full 480x480 scene preview at the cell centre for 30 browser
frames. The preview already contained a captured battlefield background, so
the result looked like a large image flashing in the centre rather than a
phoenix effect.

The renderer now reads the native `Mcall05.e5` bytes and the checked-in
`data/mappings/mcall-layouts.json` timeline. It decodes each indexed source
frame, applies `0x4300C8` masked blending or `0x42FD5A` constant blending,
uses the row's strength and x/y offset, clips to the native battlefield
viewport, and waits one 100-tick native interval per frame. The 480x480 GIF
previews are no longer runtime assets.

The constant-blend branch previously passed `sampleOpacity=0` to Web
`0x42FD5A`. This was not harmless for the final MCall05 frames: frames `20..29`
use constant mode with `opacity=16` and `strength=16`. Native `0x43030E`
forwards that strength, so the frames blend; with sample strength zero, Web
`0x42FD5A` took the full-opacity destination shortcut and made the ten frames
invisible. The host now forwards `event.strength` and the focused E2E checks
image `20` at `opacity=16/strength=16/mode=0` changes more than 100 pixels.
The focused run writes the visible constant frame to
`test-results/s00-mcall05-constant-after.png`; it is a bright upward phoenix
shape instead of the previous unchanged-background frame.

The replay wrapper also preserves `0x421879`'s post-playback wait. After
`0x403014` returns, native `0x403340/0x42C4E0` waits four ticks; the Web
presentation previously ended immediately after the thirtieth frame. The
renderer now records and executes thirty two-tick frame waits followed by the
four-tick tail, exposed through `nativeMcallPresentationState()` for focused
verification.

The browser battle is stored as RGB, so `drawMcallFrame` converts each captured
background color back to an index through the active native `DAT_00497770`
palette and `0x42FCC6` lookup. Masked and constant blending then run wholly in
native palette-index space and the result is expanded through that same palette.
The earlier direct four-bit RGB index cube was removed because it is only an
approximation of indexed native compositing and does not reproduce native
lookup quantization.

This reconstruction is exact when the captured RGB color came from an
addressable native palette entry. The browser still does not retain a full
indexed battlefield framebuffer, so composite colors not represented by the
current palette remain a host boundary. Closing that final boundary requires
sharing the indexed scene surface through the frame, rather than recovering
indices from Canvas RGB after composition.

The shipped `battle-XX.png` files are true 8-bit indexed PNGs. The host now
decodes their scanlines through `src/host/indexedPng.ts` and retains the exact
960x960 index surface alongside the Canvas image. During MCall compositing, any
pixel whose displayed RGB still equals the untouched indexed map pixel uses
that original map index directly. Units, markers, terrain overlays and other
composited pixels fall back to palette-color recovery. The MCall frame trace
records `mapIndexPixels` and `recoveredPixels`, and the focused E2E requires
both tested frames to consume native map indices.

Normal battle units are now also composed into the MCall destination surface
from the original `Unit_mov` index frames. The host walks the native render
order, applies `nativeActorIdleFrame`, acted darkening, status color and the
standard terrain-block mask, then writes the resulting index directly into the
composite. The trace separately records `unitIndexPixels`; the focused E2E
requires nonzero unit-index coverage for both tested MCall frames. The special
terrain path also composes `blocked` and `overlay` rows in native order; a
separate E2E places a unit on terrain `13` and requires nonzero indexed output.
Unit status icons are composed from their original 16x16 `Mark.e5` offsets;
the same E2E enables the native `+0x1E & 0x0E` icon mask and requires nonzero
icon-index pixels. Non-unit PMAPOBJ records also reuse the native indexed
surface produced by `nativeEffectRecordSurface`; the live opcode-48/50 tests
verify nonzero effect-index pixels after bringing the effect cell into the
camera viewport. Battle markers and the native hover cursor are composed from
their exact `Mark.e5` offsets before units, matching `drawBattleMarkers` and
`drawBattlefieldHoverCursor` order; the terrain/icon E2E also requires nonzero
marker-index pixels. Reach and movement hatches are now composed by applying
the native `nativeRangeHatchMask` and writing the selected palette index before
markers and units; the same E2E requires nonzero range-index pixels.

Gate E5 appearance frames and animated terrain replacement icons/fire frames
are composed before range overlays. Gate frames use their nine original 48x48
index tiles; replacement RGBA images are converted once through the active
native palette and cached as indexed tiles. The focused E2E requires nonzero
gate and replacement-index pixels. Story actors and text drawn above the
battlefield: story actor images are converted once through the native palette
and composed after units/effects; the focused E2E requires nonzero
`storyPixels`. Story text remains the final RGB-recovery boundary, although
its `0x4327EF` origin, 632-pixel width, 24-pixel row advance and palette color
`0x12` are now separately pinned. Glyphs are still presented through Canvas
text rather than the shared indexed surface.

For the focused S00 frames `10` and `20`, the recorded traces now report
`recoveredPixels = 0`: every pixel in the clipped phoenix region is sourced
from the indexed map or unit layer. The corresponding counts are
`84566 map + 5434 unit` for frame 10 and `83653 map + 6347 unit` for frame 20.

`tests/unit/indexed-png.test.ts` decodes `battle-00.png` and matches the
Python/Pillow index and palette SHA-256 fixtures:

- indices: `8532ad181ddbb17e3f99be80a45e5708fa8a7c66caee23f0ec15ebc24186501a`
- palette: `aa55ae0dad0d2012871be368d4bfcc6d3115eacbf106ed0d6f012b06772a71d1`

## Verification

`tests/e2e/s00-load.spec.ts` verifies the actual turn-two replay call
(`Mcall05`, cell `10,8`, focus enabled), then instruments the complete runtime
branch rather than a manually drawn representative frame. It observes all 30
draw calls in image order `0..29`, requires every call to use the full native
`Mcall05.e5` resource at `300x300`, and requires 30 distinct
image/offset/strength tuples. The request log must contain no legacy
`assets/effects/McallNN.gif` request during the branch.
Focused MCall playback also checks all `30` frame intervals equal `2` ticks and
the final `0x421879` tail wait equals `4` ticks.

The native side is independently recorded by
`tools/probe-native-mcall-replay.py`. It executes the original
`0x421879 -> 0x403014 -> 0x402A2E/0x402CB5` loop in a suspended hidden process,
initializes only the fixed animation object's frame count/interval/control
fields, and replaces resource parsing, drawing, timer, message pump and sound
sinks. The checked-in `native-mcall-replay.json` records frame loads `0..29`,
30 draw calls with `first` only on frame zero, one sound call `id=100`, waits
`2 x 30` followed by `4`, and one final `0x47E09B` sink. Two consecutive runs
produce the same report.

Reproduce: `python tools/probe-native-mcall-replay.py`.

`tools/probe-native-mcall-frame.py` separately executes native
`0x43030E -> 0x42FD5A` for real `Mcall05.e5` image `20`, real
`Spalet.e5` entry `31`, and a deterministic background. The checked-in
`native-mcall-frame.json` records indexed output hash `769563989` and the
native-palette RGB hash `330149157`. `tests/unit/palette.test.ts` replays the
same source, background, opacity `16`, strength `16`, palette and native lookup
through Web `0x42FD5A` and matches the indexed output hash exactly.

Reproduce: `python tools/probe-native-mcall-frame.py`.

The full turn-two E2E now captures the composed Canvas after Mcall05 image `10`
and image `20` execute inside the real dialogue/side-transaction flow:

- `test-results/s00-turn-two-mcall05-frame-10.png`
- `test-results/s00-turn-two-mcall05-frame-20.png`

These frames confirm that the constant-mode tail is visible after the native
indexed blend and are retained as transition evidence. They are not a
pixel-exact native/Web oracle because the corresponding native run and Web run
are not yet captured in one synchronized state.

The earlier broad check for any `/assets/effects/` request was rejected as a
false positive: the battlefield's native fire-overlay phases also live under
that directory. The gate now targets only the obsolete MCall GIF path.
