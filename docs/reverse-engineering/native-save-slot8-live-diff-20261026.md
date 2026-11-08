# Native save slot 8 live differential (2026-10-26)

## Reproduction

```text
python docs/reverse-engineering/tool-sources/observe_live_game.py \
  --background --load-slot 8 --confirm-load --complete-load-rpc \
  --trace-party-table --seconds 60
```

The durable trace is `analysis/live-startup-20261026-122607`. The UI displays
slot 9 for the zero-based internal slot 8.

The observer answered the native confirmation, read the complete 22,236-byte
`SV08D.E5S` and related E/S partitions, observed `0x41AD06` return `1`, and
entered the original battlefield. It then invoked the existing native snapshot
RPC.

## Native oracle

`load-slot8-snapshot-actors.bin` is byte-identical to the 115 x 26-byte actor
stream at `SV08S.E5S+0x515`:

```text
SHA-256 f0ad29f84906f61356145729110d3e06f7441f749c0b71d42a505aaffa8241aa
```

The loaded actor stream contains 32 status-2 actors and 8 status-1 actors.
Every active actor's coordinate is unique; there are no duplicate active map
cells. The 640-byte occupancy image also matches the native save stream.

The native state prefix begins with map byte `31`. `0x44F384` stores this byte
at the battle-state object's `+0`, not at `+8`.

The S-partition header stores the displayed turn at `S[2]`; the existing
`nativeDecodeSaveHeader()` mapping already uses that byte. The Web battle
session previously kept the pre-load turn because `loadNativeBattleSave()` did
not synchronize it.

The existing slot-1 native capture at
`analysis/live-startup-20261025-215224` provides the cross-size oracle. Its
actor snapshot matches `Sv01s.e5s+0x515` byte-for-byte (SHA-256
`c6582bd22ff768d0b9b01e4f59b3d19a44b561da1867290fcd4e2c557f1ad360`) and
its 1120-byte terrain image matches native map `41`, whose dimensions are
`40x28`.

## Web differential and fix

The Web loader restored the correct records, active coordinates, HP/MP and the
native occupancy bytes. It nevertheless left the presentation state on S00:
map ID `0`, dimensions `20x32`, S00 terrain, S00 battle/minimap images, map
palette, scene palette and acted-art profile. `nativeReadBattleStateStream`
wrote native memory but the loader did not rebuild the view/map state.

`loadNativeBattleSave()` now copies `memory[0x4B3D08]` back to `state.mapId`
immediately after the native state stream decode, resolves dimensions and
terrain from the captured native terrain index, resets overlays/markers and
slices occupancy using the restored dimensions. It also restores
`currentTurn` from `S[2]`. `BattleCanvas.reloadNativeMap`
then reloads the map palette, battle/minimap images, scene palette/lookup,
weather frames, the ordinary movement image and raw `Unit_mov` resource for
every restored actor art, and the acted-art bank, then centers on a present
actor. Before this fix, map changes inherited only the S00 unit-art cache.

## Verification

- `tests/e2e/native-save-roster.spec.ts`: slot 8 compares every active
  slot/unit/HP/MP/coordinate tuple against raw `Sv08s.e5s`, compares the full
  occupancy image, verifies 40 records with 8 hidden actors, no duplicate map
  cells, map ID `31`, `20x32` native terrain and the `battle-31` asset reload.
- The full slot-8 AI-turn test starts the Web scene as scenario `31`, matching
  the native `Sv08d` route to `S_31.EEX`. Starting it as scenario `0` corrupts
  the oracle by running the S00 `0x44D427` reset and writing turn back to `0`.
- The same suite checks slot 1 map ID `41`, `40x28` native terrain, occupancy
  and the `battle-41` asset reload without regressing the 95-record roster
  reconstruction.
- The all-slot pass pins turns `2,1,1,9,1,1,1,5,2,2` from raw `S[2]` and
  verifies `S00Session.currentTurn` after every load.
- An all-slot pass loads `Sv00` through `Sv09` sequentially. It verifies every
  active actor tuple against the raw S actor stream, raw occupancy, native
  dimensions/terrain, the map-specific battle image, and the presence of both
  the movement PNG and raw `Unit_mov` resource for every active art. Across the ten saves,
  map IDs are `0,41,10,43,21,42,45,5,31,25`; dimensions include `20x20`,
  `40x28`, `24x20`, `32x40`, `20x40`, `24x24`, `40x24` and `20x32`; active-unit
  counts are `22,51,22,31,55,44,75,24,32,31`; and no slot contains an
  active-coordinate collision.

## Remaining boundary

This closes the immediate post-load state for all ten checked-in save slots.
It does not prove the full actor-state matrix after AI movement or turn
progression. Those still require their own native/post-turn snapshots.

The observer can now load slot 8, post native end-turn command `109`, detect
the 结束所有部队的命令吗？ confirmation and answer Yes. Frida's post-turn
script was destroyed, so the observer now samples the 115-entry native actor
table directly from process memory every second.

`analysis/live-startup-20261026-125709` contains 51 samples from seconds
30..80. All samples have one identical actor fingerprint: 32 active actors,
unchanged positions, HP, MP and flags, and zero coordinate collisions. The
original advances the turn banner to turn `3` without unit movement for this
saved state.

The Web slot-8 turn test executes the full `endTurn()` path and now compares
every active `(slot, unitId, HP/MP, x, y, flags)` tuple against this native
fixture. It also verifies occupancy, map bounds, turn `3`, player phase and
zero duplicate coordinates. This closes the numeric native/Web slot-8
turn-transition differential.

For slot 0, `analysis/live-startup-20261026-184054` now provides a fixed-seed
native terminal actor table, but the Web differential still differs. See
`native-slot0-turn-diff-20261026.md`; that case remains explicitly open.
