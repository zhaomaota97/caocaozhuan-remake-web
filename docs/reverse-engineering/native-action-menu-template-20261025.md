# Native action-menu Resource 279 state capture (2026-10-25)

## Probe

`tools/capture-native-action-menu-template.py` spawns the original game,
bypasses only the unavailable Indeo media overlay, subclasses the game's GUI
window for one posted message, and creates dialog resource `279` on that GUI
thread. The dialog procedure forwards `WM_DRAWITEM` to the original
`0x45BD05` painter. This avoids both the missing IV50 decoder and creating a
Win32 dialog from Frida's RPC thread, which deadlocks this process.

The probe runs in background mode by default. Frida suppresses `ShowWindow`
for game windows, denies `SetForegroundWindow`/`BringWindowToTop`, and creates
the probe dialog at `(-30000,-30000)` with `SWP_NOACTIVATE`. It never moves the
system cursor or synthesizes mouse input; pressed state uses `BM_SETSTATE` and
all pixels are read with `PrintWindow`. Before capture, every game-owned
top-level window is checked and `visibleGameWindows` must be empty in
`manifest.json`.

The probe loads the real `CmdIcon.dll` image list through `0x40B701` and
records all four image-list entries. The captured dialog has client size
`83x116`, controls at:

| Control | Local rectangle |
| ---: | --- |
| `0x507` attack | `(0,2)-(83,23)` |
| `0x508` strategy | `(0,23)-(83,44)` |
| `0x509` item | `(0,44)-(83,65)` |
| `0x50B` wait | `(0,69)-(83,90)` |
| `2` cancel | `(0,95)-(83,116)` |

The raw states are under
`native-live-ui-states-20261025/action-menu-template/`. `manifest.json`
contains the live control rectangles and ImageList metadata.

## Direct-paint state oracle

For control `0x508`, the 21x83 button crop has these exact native color
counts:

| State | `#f0f0f0` | `#000000` | `#ffffff` | `#696969` | `#a0a0a0` | `#e3e3e3` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| normal | 1223 | 120 | 101 | 103 | 99 | 97 |
| hover | 1223 | 120 | 101 | 103 | 99 | 97 |
| pressed | 1223 | 120 | 103 | 101 | 97 | 99 |

`normal` and `hover` are pixel-identical for this non-themed push button.
Pressing swaps the two-line raised bevel to the recessed bevel without
darkening the face. The disabled capture changes the label to the native
disabled highlight/shadow colors; the face remains `#f0f0f0`.

## Web corrections

The direct memory-DC probe isolates the icon, label and DrawState arithmetic,
but it does not preserve the live dialog's system-face brush state. Comparing
that solid fallback with the actual 83x116 GUI-thread client capture therefore
produced a false conclusion. The live client is a continuous 48x48 system-face
pattern across the dialog and all five controls, not solid `#f0f0f0`.

`0x4719B4` calls `0x4710C8` with `COLOR_BTNFACE` before its control-kind
branches. `0x4710C8` walks to the top-level dialog and computes the pattern
origin in that dialog's client coordinates. Web now paints the complete client
and every control from the captured `DAT_004B6058` bytes with the same local
brush origin. The live resource-279 button frame has a one-pixel white top and
left edge, `#a0a0a0` on the inner bottom/right edge, and `#696969` on the outer
bottom/right edge. Focus is drawn only for the control that owns focus instead
of being forced onto Cancel.

With Attack enabled, Strategy enabled, Item disabled and Wait enabled, the Web
Canvas client matches `analysis/live-startup-20261028-192532/native-action-menu-opened.png`
at `0/9,628` RGB pixels. The earlier two-pixel DrawState fringe below the
disabled Item icon is closed by the captured white disabled icon background.
The brush background, all geometry, labels, icon pixels and Cancel output are
exact. `npm run verify:action-menu-client` re-runs the controlled-state
comparison and pins the native capture hash.

The labels previously used the 16-pixel game-map fallback font. Resource `279`
declares the same 9-point (`12px`) dialog font as other modal controls. A
second probe call paints the real `0x45BD05` function into a 32-bit memory
bitmap, bypassing `PrintWindow` repainting. This proves that all four buttons
draw the same icon at both horizontal ends and records the exact enabled and
DrawState-disabled output.

`tools/export-native-action-menu-glyphs.py` stores each 12x12 enabled/disabled
label cell. The four icon controls come from direct memory-DC paint; the two
Cancel cells come from the inactive live client because direct resource paint
adds its first-row focus dots. Direct paint and the live capture match for all
remaining Cancel rows. Web assembles the cells into the native 24x12 label at
local `(28,4)`, using black for enabled and `#a0a0a0` for disabled. Native
enabled black-pixel counts are `[83,120,115,91]`; Cancel has 99 black pixels.

`tools/export-native-action-menu-icons.py` exports separate left/right
DrawState-disabled 16x16 crops. Enabled icons continue to use the original
`CmdIcon.dll` bitmaps. S00 hashes only the source bitmap's opaque pixels at
each icon position; all eight enabled/disabled left/right hashes match the
native direct-paint output.

`tests/e2e/s00-load.spec.ts` now asserts the solid face, `#e3e3e3` raised
highlight and `#696969`/`#a0a0a0` pressed bevel through Canvas pixels.

## Icon composition closure

The earlier missing icons were a capture-host artifact rather than native
behavior. `PrintWindow` invokes the button painter with an HDC but repaints or
discards the icon overlay while reading back the window. Calling the same
native painter directly on a `CreateBitmap`/memory DC shows both icons and the
label. The E2E now pins the opaque icon pixels and label pixels for the mixed
enabled/disabled state, closing the Resource 279 icon and label boundary.
