# Item animation pixel blend

The native item loop invokes `0x42FD5A` for parameters 0..15, invert=1,
strength=0 and current palette. A new suspended-process capture executes
the original function with source indexes 0..255 and synthetic backgrounds.
Native lookup builder `0x42FCC6` remains live using Spalet entry 31. The
captured lookup and 4,096 output pixels are bundled in
`native-item-blend-frames.json`; destination guard bytes remain intact.

Web `nativeItemBlendPixel` independently matches every output. Source index
zero preserves background. Other pixels blend four-bit palette channels
with background weight frame*16 and source weight 256-frame*16, truncate,
then quantize through the native lookup. Frame zero still quantizes source;
this is not equivalent to browser alpha fading arbitrary RGBA images.

This proves the item-specific pixel loop, not full draw ordering, scene
palette setup or animation timing. Static `0x41C762` first draws the item at
native client `Y + 16` with wait 5, then at the actor origin with wait 10, then
uses the 16-frame target loop with wait 1 per frame. Exact visible timing
still requires native scheduler correlation, rather than assuming easing.

The browser renderer now consumes those stages directly. It decompresses the
selected 32x32 `ITEM.E5` resource through the registered E5 reader, expands it
with the current native scene palette, captures the target 32x32 framebuffer,
and runs each frame through `nativeBlendIndexedPixels` (`0x42FD5A`). The
canonical call direction is `source = ITEM.E5 indices` and
`destination = target framebuffer readback`, matching `0x41C762`'s
`param_3 = 0x900` and `param_4 = 0x7200` arguments; reversing those buffers
fades the scene into the item instead of fading the item over the scene. The normal
item click path awaits this presentation before applying HP/stock state and
dispatches sound `0x29` after the native five-tick raised-position wait. The
E2E `manual item animation uses ITEM.E5 and native blend stages` verifies the
raised/source/target stage order, all 16 blend frames, the source/destination
orientation by input hashes, the real click path and the post-animation state
result. The earlier Web host had these two parameters reversed; the fixed
trajectory is retained in the browser presentation state as source, target and
output hashes so a later regression is distinguishable from a rendering-only
change.

The native presentation is now executed end to end in a hidden suspended
process by `tools/probe-native-item-animation.py`. The probe decodes real
`ITEM.E5` resource `87` and real `Spalet.e5` entry `31`, installs that palette
at `DAT_00497770`, and executes native `0x42FCC6` to build the 4096-entry lookup.
It keeps the original `0x41C762` body and real `0x42FD5A` calls, while replacing
only resource delivery, camera conversion, draw/readback sinks,
timer/message pumping and sound delivery. It records 18 draw calls, 16 target
readbacks, waits
`5,10,1x16`, sound `0x29`, and source/destination/output hashes for every blend
frame. The checked-in `native-item-animation.json` reports
`sourceHash = 314725707` for real ITEM resource `87` and
`destinationHash = 99997125` for the target readback across all 16 frames, with
`lookupHash = 391489688` from native `0x42FCC6`, and zero probe failures. This
closes the native call direction, buffer-role, real-item and real-palette
boundaries that the Web host previously missed.

The Web item host now also consumes `nativeScenePalette` and
`nativePaletteLookup` rather than the rotated display palette. This matches the
null palette pointer at `0x42FD5A`: the native function falls back directly to
the raw `DAT_00497770` B/R/G table and its rebuilt lookup.

The same trace exposes the first two native sinks at `(64,88)` and `(64,72)`.
Native client Y grows downward, so the first stage is origin `Y + 16`, not
`Y - 16`. The Web host had mirrored this offset; it now follows the native
sink order and the E2E asserts `firstY - originY = 16`.

`tests/unit/palette.test.ts` replays the probe's real ITEM and palette bytes,
rebuilds the lookup with the Web `0x42FCC6` port, and runs all 16 frames through
Web `0x42FD5A`. The lookup hash and every Web output hash equal the native
values, so call direction, real palette, lookup, opacity and invert arguments
are byte-exact for this trace.

The remaining pixel boundary is a same-run native/Web capture using a real
target scene: the source resource and palette are now real, while the Web
destination buffer is still reconstructed from Canvas colors.

Reproduce: `python tools/capture_item_blend_native.py` in reverse workspace.
Full presentation call trace: `python tools/probe-native-item-animation.py`.

Spalet 31 contains 738 source bytes; this probe explicitly pads its remaining
30 palette bytes with zero before installing the controlled 768-byte native
palette. Thus tail-index results prove the helper under that supplied palette,
not the game's actual palette initialization for those indexes. The earlier
short-buffer capture was discarded and rerun with the explicit padding.
