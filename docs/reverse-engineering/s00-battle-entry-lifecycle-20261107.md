# S_00 battlefield-entry lifecycle (2026-11-07)

## Native boundary

The new-game script queue completing `R_00` and selecting `S_00.EEX` is not
the battlefield-entry point. The first battlefield transition is branch `0/0`
at `S_00.eex` offset `0x1800` (`6144`), opcode `39`:

```text
[3, FFFF, FFFF, FFFF, 0]
```

`0x413D13` takes case 3 and calls `0x40BBD0(3, 0)`. That writes runtime mode 3,
sets map/runtime byte `DAT_004B3D08` to zero and marks the scene-change latch.
The native capture then opens `HM00.E5`; map 0 is the 20x20 Yingchuan map.
Evidence:

- `docs/native-main/pseudocode/00413d13.c`
- `docs/native-main/pseudocode/0040bbd0.c`
- `analysis/live-startup-20261030-000504/events.jsonl`, opcode-39 event at
  approximately 75 seconds followed by `HM00.E5` file/resource entry
- `docs/reverse-engineering/scenario-resource-links.json`, `S_00` offset 6144,
  map 0, `Hm00.e5`, 20x20

`S_00` branch `1/1` then places units 32, 3 and 33 with opcode 76 at offsets
`0x1ECD`, `0x1EDD` and `0x1EED`. Actor placement and the initial friendly and
hostile passes occur after scene entry; neither is the scene-entry boundary.
Player command begins only when the `0x44ED93 -> 0x44E0D9/0x44E851` path
returns control, represented in the Web session by `battleStarted=true`.

## Native presentation phases

The native display has three distinct phases:

1. Before `S_00 @ 0x1800`, the campaign/story surface and its progress header
   remain active.
2. After opcode 39, the toolbar window remains present, but the battle
   map-name, turn, weather and progress children remain blank through setup,
   actor appearances and the initial side passes.
3. After the native side loop returns player command, the compact battle
   toolbar exposes the map name and turn label.

## Web defect and correction

The port executed branch `1/1` with `runOpeningEvent`, which assigns
`openingComplete=result.completed` and triggers `onChange`. The old HUD rule
treated that transient completion as a player-ready compact-toolbar boundary.
It therefore displayed `颍川之战` during the first enemy pass. The following
line immediately restored `openingComplete=false`, so the label appeared and
then disappeared without a native state transition.

`tests/unit/eex-opcode-corpus.test.ts` pins S_00 branch 0/0 opcode 39 at
offset `0x1800` with parameters `[3, FFFF, FFFF, FFFF, 0]`.

The session now records the opcode-39 scene commitment separately as
`nativeBattleSceneEntered`. Until `battleStarted` becomes true, the host keeps
the toolbar surface but suppresses the battle map/turn header and progress
children. Direct `S_NN` checkpoints remain on their existing compact-toolbar
path because they resume after opcode 39 rather than replaying the new-game
entry transaction.

## Regression evidence

`tests/e2e/native-s00-new-game-entry.spec.ts` samples the live HUD lifecycle
through the full new-game transaction. It requires battlefield entry to report
map 0, suppresses active battle labels while entry is pending, rejects any
`颍川之战` label before entry, and clears the pending flag at player command.

It also requires the executed opcode-39 trace and the native scene-change
side effect `DAT_004ABF9C & 2` before accepting battlefield entry.

Focused checks:

- `npx tsc --noEmit`
- `npx playwright test tests/e2e/native-s00-new-game-entry.spec.ts --workers=1 -g 'S00 scene entry keeps battle labels pending until player command'`
- `npx vitest run tests/unit/eex-opcode-corpus.test.ts`
- `npx playwright test tests/e2e/r01-s01-campaign-resume.spec.ts --workers=1`
- the S01 direct-checkpoint toolbar test in `tests/e2e/s00-load.spec.ts`
