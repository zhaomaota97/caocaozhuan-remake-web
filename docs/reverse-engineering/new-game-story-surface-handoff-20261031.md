# New-game story-to-battle surface handoff

## Symptom

The `newGame=1&skipStory=1` path reached the complete `S_00.EEX` battle state,
but the renderer still displayed the preceding `R_00`/story `640x400` scene
surface at `(0,40)`. Because the maximized native viewport is `968x832` for
S00, the rest of the battlefield was black even though actors and the map had
already loaded. The screenshot `analysis/s00-web-current.png` records this
failure.

## Native evidence

`0x413D13` handles scene mode `3` by passing the map byte to `0x40BBD0` and
writing `DAT_004B3D08`. `0x40BC37` is the separate scene-background selector
used by story modes `0`..`2`. A mode-3 battlefield entry must therefore replace
the transient story surface with the battle map resources.

The native player-selected capture is
`analysis/live-startup-20261030-215024/native-player-selected.png`. It contains
the full battlefield rather than the story surface, including the same S00
actor arrangement used by the Web checkpoint.

## Web defect

`S00Session.preapplyS00PostCheckpoint` imports the captured actor/map state and
then executes branch `0/0`. Its mode-3/value-0 shortcut correctly avoids
replacing the imported game records, but it returned before running the
renderer half of the scene switch. The checkpoint restored `state.mapId`,
dimensions and terrain while leaving `renderer.campaignMap` from the preceding
story scene.

The shortcut now calls `reloadNativeMap()` and `refresh()` before returning.
This clears `campaignMap`, story objects and the old palette, loads S00 map `0`,
and preserves the already-restored actor records.

## Verification

`tests/e2e/s00-load.spec.ts` test
`new-game checkpoint clears the R_00 story surface before S00 battle` starts
from `newGame=1&skipStory=1`, waits for `openingComplete`, and verifies:

- `campaignMap === false` and the real battle map is present;
- `mapId === 0`;
- a pixel outside the former `640x400` story rectangle is no longer black;
- both `R_00.EEX` and `S_00.EEX` complete with no unsupported opcodes;
- no page errors occur.

The post-fix frame is `analysis/s00-web-after-map-fix.png`.

## Remaining boundary

The focused Web path suppresses story presentation. The existing native
capture includes the live dialogue/fire presentation from the same broader
sequence, so fire-effect timing and the complete story-to-battle transition
remain separate evidence items.
