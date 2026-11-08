# S00 saved marker and battle-object rendering

This note corrects the earlier interpretation that slot 0's 27 records were
persistent `mapatr` terrain overlays. The records are the 250-entry native
battle-object table. A fresh S00 battle state has all 250 entries set to
`0xFF`; the 27 active slot-0 entries all have appearance type zero.

## Native loading path

`0x44C188` calls `0x44C1CB` to load the terrain grid, clears every byte of the
`0x640` marker layer at `DAT_004AEB38 + 8000` to `0xFF`, and then calls
`0x456DE6`. Each five-byte record restored by `0x44F384` is interpreted as:

| Byte | Meaning |
| --- | --- |
| 0 | map x |
| 1 | map y |
| 2 | terrain value written to map layer `+0x640` |
| 3 | field preserved by the record |
| 4 | appearance type |

For type `0..3`, `0x456DE6` writes the appearance into the marker layer and
does not create a terrain overlay. For type `4..0xFE`, it reads the
`appearance * 2 - 8` resource from `GATE.E5` and copies the clipped 3x3
`0x900`-byte tile surfaces into the map before writing the terrain value. Type
`0xFF` is inactive. `0x45218F` draws marker-layer cells through `0x452744`;
kind zero selects the animated `MARK.E5` `0x8BC0 + (phase & 3) * 0x900` frames.

## Web port

The Web loader now follows that split. Low-type records populate
`state.markers`; higher-type records populate `state.terrainOverlay` with their
appearance and are rendered by decoding the same `GATE.E5` resource and
drawing the nine 48x48 tiles. All active records write their terrain byte.
The four `0x900` marker frames remain on the captured 400 ms host phase clock.
The terrain replacement 26 fire image is not a screenshot crop: Web extracts
the exact four indexed frames from the migrated
`MARK.E5 0x8BC0 + (phase & 3) * 0x900` marker atlas. This preserves the native
resource pixels and the scene-palette conversion while retaining the captured
phase cadence.

The previous hard-coded 27-marker table was the slot-0 save fixture, not the
fresh S00 state. It has been removed from `loadS00State()`. The deterministic
new-game snapshot has 250 `0xFF` object records, so both `state.markers` and
`state.terrainOverlay` are empty during the opening and the resulting player
turn. Loading `Sv00s.e5s` restores exactly the 27 type-zero markers and leaves
`terrainOverlay` empty.

## Evidence

- `docs/native-main/pseudocode/0044c188.c`
- `docs/native-main/pseudocode/0041c2d0.c`
- `docs/native-main/pseudocode/0041fc89.c`
- `docs/native-main/pseudocode/00418cd0.c`
- `docs/native-main/pseudocode/00456de6.c`
- `docs/native-main/pseudocode/00452744.c`
- fresh runtime snapshots in `analysis/live-startup-20261029-033039`
- native saved scene `analysis/native-slot0-fire-overlay-20261027.png`
- E2Es `S00 skip-story entry preserves the deterministic native opening AI
  prefix` and `slot 0 save restores native markers and terrain bytes`
