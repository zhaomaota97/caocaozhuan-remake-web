# Native `0x45A0CE` range flash

`0x45A0CE` is the six-phase checkerboard flash used by EEX opcode `91` and by
the victory-condition wrapper `0x449CEC`.

## Control flow

1. Enter when `DAT_004B3D10` is set or the parameter is non-zero.
2. Clamp the four rectangle bytes to `DAT_004B422C - 1` and
   `DAT_004B422D - 1`.
3. Compute the inclusive rectangle center and translate `DAT_004B4250` toward
   it through `0x45503F -> 0x454CEF`.
4. Run the loop three times:
   - `0x451C2A(surface, 0x28)` installs the palette-40 checker pattern;
   - `0x45218F` redraws the clamped rectangle;
   - `0x403340(timer, 10)` sets a ten-tick deadline and `0x42C4E0` pumps until
     it expires;
   - `0x451CD8` hides the pattern;
   - `0x45218F`, another ten-tick wait, and another pump complete the pair.

`0x47EB97` is `GetTickCount() / 50`, so each phase is 500 ms; the complete
sequence is 3,000 ms. The shared port stores this state in `StoryRuntime`, and
the Canvas host only reads the current phase and draws the native `0x28`
checker hatch over the clamped world rectangle.

## Evidence

- `docs/native-main/pseudocode/0045a0ce.c`
- `docs/native-main/pseudocode/00451c2a.c`
- `docs/native-main/pseudocode/00451cd8.c`
- `docs/native-main/pseudocode/0045218f.c`
- `docs/native-main/pseudocode/0045503f.c`
- `docs/native-main/pseudocode/00454cef.c`
- `docs/native-main/pseudocode/00403340.c`
- `docs/native-main/pseudocode/0042c45f.c`
- `docs/native-main/pseudocode/0047eb97.c`
- `docs/native-main/pseudocode/00416cbb.c`
- `docs/native-main/pseudocode/00449cec.c`

The focused Web check is `web-native/tests/range_flash_browser.mjs`. It verifies
the complete `visible/hidden/visible/hidden/visible/hidden` sequence, the exact
500 ms boundaries, and non-zero native-hatch pixel changes.
