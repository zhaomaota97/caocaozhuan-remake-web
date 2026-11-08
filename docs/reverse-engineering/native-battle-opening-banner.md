# Native battlefield opening banner

`0x44BAC2` is registered as `nativePresentBattleOpening44bac2`. Its captured
GBK text at `0x48E1C8` is `b'\xbf\xaa\xca\xbc\xd7\xf7\xd5\xbd'`.

## Native order

The window width and height are divided by the native 48-pixel cell size. The
function initializes the `0x451CEA` alternating overlay mask at palette index
`0x1F`, then draws viewport columns from both edges toward the center. Odd
widths receive the center column after the paired loop.

The banner size is `0x30` for widths below 720 pixels and `0x40` for wider
maps. The shared client rectangle is advanced by two pixels for the `0x18`
text pass, then by one more pixel for the `0x15` pass, so the final bitmap
starts at `(3,3)` relative to the client. The third pass selects draw value
`4` with parameter `0x12` before rasterizing the same text.

After ending the presentation frame, the function waits `0x14` native ticks,
writes view byte `+0x6D` to `0xFF`, draws each remaining row from left to right,
and finally redraws the complete cell viewport through `0x453B13`.

## Dependency correction

`0x453B48` now forwards its four explicit `(x,y,width,height)` arguments.
The previous partial port ignored them and reused stale view fields. The
pending-view wrapper `0x453E32` now reads the native rectangle bytes at
`+0x44..+0x47` before calling it.

`tests/unit/battle-opening-banner.test.ts` verifies column order, all three
text passes, buffer state, wait/restore ordering and final viewport draw.
