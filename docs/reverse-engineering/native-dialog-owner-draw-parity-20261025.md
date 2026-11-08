# Native dialog owner-draw parity (2026-10-25)

The static resource captures are useful for geometry, but they do not show the
control face used by the running game. A hidden resource instance renders
themed Windows push buttons before the game installs its owner-draw path.
Live resource-340 evidence shows the actual save confirmation using the
custom `0x4719B4 -> 0x4710C8` surface instead.

## Native evidence

- `analysis/live-startup-20261025-091102/native-confirm-7.png` is the live
  default state.
- The adjacent `native-confirm-focused.png`, `native-confirm-hover.png`,
  `native-confirm-pressed.png` and `native-confirm-disabled.png` are captured
  from the same native modal.
- The 48x48 system-face brush at `DAT_004AEB50 + 0x1ABC0` was dumped through
  `0x47FA40`; its evidence event is in the same directory. The exact 2,304
  indices are stored in `data/mappings/native-system-face-pattern.json`.
- Live background pixels correlate index 22 with `#f0`, while indices 20 and
  21 resolve to `#ff` for the captured face. Hover does not change the face.
  Pressed moves the content by one pixel and uses the darker bevel.
- Disabled keeps the same owner-draw surface and only changes the control text
  to the native disabled color.
- `native-live-ui-states-20261025/settings.png` captures resource `KANKYOU`
  after opening `WM_COMMAND(107)`. Its checkboxes and radio buttons are also
  the classic 13x13 owner-drawn controls, not the blue standalone theme
  samples.

The motivating pseudocode is `0x4719B4` (state geometry and DrawText), `0x4710C8`
(pattern-surface request), `0x40A83B` (48x48 tile), `0x40AA39` (face-color
palette conversion), and `0x40AD27` (modulo/bitblt tiling).

## Web correction

The Canvas host previously preferred the standalone themed button images for
every dialog push button. That produced rounded Windows-theme faces where the
live native game uses a white patterned face and square bevel. Dialog client
backgrounds were similarly solid `#f0f0f0`.

The host now:

1. decodes the captured native brush bytes;
2. tiles them with the native 48-pixel modulo phase;
3. draws dialog client faces and command-button faces through that brush;
4. keeps the live hover behavior (no face change), the one-pixel pressed
   content displacement, and disabled text color.
5. renders checkbox/radio controls through the classic branch instead of the
   unused standalone theme images.

The background phase is also rooted in the top-level window rather than the
dialog-local origin. `0x4710C8` converts the child client origin into the root
client space and passes it to `0x40AD27`; `0x40AD27` then reduces that point
modulo 48. Canvas now derives the same anchor from its active drawing
transform. The S01 unit-info regression samples the empty client background at
its global `(x % 48, y % 48)` pattern coordinate, so nested dialogs and their
child buttons no longer restart the shared 48x48 brush at local `(0,0)`.

`tests/unit/native-system-face-pattern.test.ts` checks the 2,304-byte brush
hash and shade table. The save/load browser regression retains
`test-results/s00-save-confirm.png` as the corresponding runtime capture.

The themed assets remain valid native evidence for controls that do not pass
through the owner-draw procedure; they are no longer treated as the universal
button renderer.

## Additional live control states

The same dialog run now captures KANKYOU's checkbox and radio states. Focus
and hover are byte-identical to normal. Pressing the control changes only the
13x13 interior from `#ffffff` to `#f0f0f0`; disabled changes the glyph and
label to `#a0a0a0`. The Canvas input path paints on pointer-down, commits on a
same-control release and cancels on an outside release.

The dialogue-pattern `ComboLBox` is a separate `92x62` native window directly
below its `92x20` combo. It has a one-pixel border and five 12-pixel rows. The
hovered row uses `#0078d4`; the current value is not persistently highlighted
inside the open list. The previous Canvas renderer used 16-pixel rows, a
76-pixel list and a permanent navy selected row.

Resource 338's save ListView uses the owner-draw `#a03020` row face with white
text. Hover temporarily takes precedence over the retained selection; the
pressed and disabled captures do not introduce another face color. Canvas now
tracks the invisible DOM row targets and restores the retained selection when
the pointer leaves the list.

The four resource-297 floating command windows use a 50x50 outer window,
one-pixel `#646464` outer border, one-pixel `#f0f0f0`/white top-left bevel,
`#e3e3e3` inner shadow, `#a0a0a0` right/bottom shadow and the 48x48 resource
bitmap at `(+2,+2)`. This ordering matches the native slot-9 frame with zero
pixels differing across all four windows.

## 0x40AA39 branch closure (2026-11-07)

The complete color-application branch was checked against
`0040aa39.c` after the captured white-face paths were already exact. The
native function has two mutually exclusive output paths:

- depth below 9 or tile `+0x18 == 0` delegates a 48x48 remap to `0x4306AA`
  only when indexed entry `0x12` is greater than `0x0E`;
- depth 9 or above scales every valid DIB palette entry in place using the
  palette-wide RGB sum at info `+0x80..+0x82` as the denominator.

The request-color flag `0x01000000` indexes `DAT_00497770` and expands each
palette byte by four bits. The resulting remap arguments are
`palette[+1]<<4`, `palette[+2]<<4`, `palette[0]<<4`, not the raw RGB order.
The high-depth path writes B/G/R into DIB bytes `+0,+1,+2`, caps each channel
at `0xFF`, and terminates when the palette-wide sum is zero.

One real semantic gap was found: native `0x40AA39` consumes
`0x409EEC(...) & 0xffff`, while Web looped over the complete 32-bit value.
`nativeApplyTileColor40aa39` now masks the count to the low word. Tests cover
depth 8/9 boundaries, indexed threshold `0x0E/0x0F`, invalid tile fallback,
palette-flag channel order, zero palette total, channel capping, and a count
above `0xFFFF`. Evidence: `tests/unit/owner-draw.test.ts`.

## Native arbitrary-color differential (2026-11-07)

`tools/probe-native-owner-draw-40aa39.py` now executes the unmodified native
`0x40AA39` in a suspended original process with a synthetic tile object and
DIB info buffer. The display-depth, palette-count, indexed-row and low-depth
remap leaves are intercepted so the probe compares this function's control
flow rather than unrelated GDI state.

The matrix contains 1,176 cases: every value `0x00..0xFF` in each color
channel, every palette index `0x00..0xFF`, depth 8/9 boundaries, valid/invalid
tiles, indexed thresholds `0x0E/0x0F/0xFF`, zero/one/multi-entry palettes,
count values including a nonzero high word, channel capping, and 128
fixed-seed interaction cases. `tools/verify-native-owner-draw-40aa39.ts`
replays the same state through the registered Web function and compares the
return value, all portable `0x4306AA` remap arguments (dimensions, channel
order, transparent index and mode) and every in-place DIB palette byte. The
native `source` field is a process-local pointer and is explicitly excluded.

This exposed a real bug outside the captured white-face templates. The native
pseudocode stores `palette[channel] << 4` in a C `char`; the Web port retained
the full integer. Low-depth remap therefore received values such as
`3904/4016/3792` where native passed `64/176/208`, and high-depth palette
writes could saturate at `0xFF`. The port now masks each shifted palette byte
to 8 bits. Native and Web match in all 1,176 cases:
`analysis/native-owner-draw-40aa39-web-diff.json`.
