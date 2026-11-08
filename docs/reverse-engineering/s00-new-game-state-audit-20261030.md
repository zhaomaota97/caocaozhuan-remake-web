# S00 new-game state audit (2026-10-30)

This audit continues the direct native port from the checked-in S00 snapshots.
It records only differences that were reproduced against original functions or
live native writes; a green aggregate suite is not treated as completion.

## Valid deployment boundary

The earlier `new-game-player-ready` probe fired for the first frame in which
slots 15..17 reached status 2 and command-state 0. That can happen while
`S_00.EEX` branch `1/1` is still between opcode 76 and its final three opcode
50 placements. The resulting player-final snapshot was therefore not an
opening oracle.

`observe_live_game.py` now waits for the actual native deployment cells:

```text
slot 15 / unit 32 -> (11, 5)
slot 16 / unit  3 -> (10, 5)
slot 17 / unit 33 -> (12, 5)
```

`capture_s00_entry_state.mjs` uses the same boundary and captures Web after the
third `moveActor` completes. `--new-game-final-snapshot-delay` keeps the final
full-state snapshot independent from the story-click duration.

## Native state corrections

| Area | Native evidence | Web correction |
| --- | --- | --- |
| Default choice result | `0x411DB9`, `0x42DE12`, `0x4184EB` | `0x42DE12` receives a one-based default row and returns a zero-based selection; `0x411DB9` writes `selection + 1`. The non-blocking path preserves defaults `1..3` and maps invalid/absent values to row 1. The raw value is still passed unchanged to the panel renderer. |
| Scenario gauge | `0x4149F7`, `0x40D2A9`, S00 checkpoint | The S00 checkpoint was restoring the pre-R_00 common record wholesale and erasing R_00's gauge write. Web now preserves common `+0x12` reached by R_00. The verified new-game value is `60`. |
| Party forced/excluded lists | `0x415D92`, `0x41856A` | Opcode 74 writes five tag-`0x38` and five tag-`0x39` dwords before filtering. Web previously passed the arrays to selection without writing `0x4B09F0`/`0x4B0A04`; the captured terminal value is `[FF FF 00 00]` per dword, not four `FF` bytes. |
| Unused actor order | `0x442613`, `0x44DA7A` | Native resets actor `+0x0B` to `FF` for unused rows. Web now scans all 115 actor records when building native AI order input instead of only spawned view units, so slots 49..114 remain `FF` after the enemy pass. |
| Hidden deployment rows | `0x44D427` | Status-one rows retain status 1 and receive coordinates `FF/FF`; rows below slot `0x23` with actor byte `+0x05 == 0` receive bounded effect state 7. Status-three retired rows keep their last coordinates. |
| Movement-budget actor index | `0x43AD1C`, `0x438178` | Ghidra's `(byte)param_1[1]` denotes actor `+0x04`, not actor byte `+0x01`. The old port passed the high byte of the unit id, which only worked accidentally while slot 0 remained geographically valid. |
| Movement table input | `0x43F84D`, `0x4AE4E0` | The AI fallback expansion now uses the native movement table rather than a zero-filled buffer. |
| Character-name cache | `0x407757`, `0x42CB6D`, `0x42D5F1`, `0x4430E0` | Canvas text-panel host calls now execute `0x407757` instead of returning a placeholder. Dialogue speaker tokens are resolved to their GBK source record, and attack status paths format the attacker record. |
| Attack reward gate | `0x4061FC`, `0x43FF54`, `0x406710`, `0x40397D`, `0x403A85` | Context `+0x600` is actor `+0x05 == 0`, not a friendly-slot flag. Web now separates `attackRewardEnabled` from friendly current-unit selection and runs the native weapon/armor award controllers with real item classification and multipliers. This removes the 16 spurious enemy equipment-XP bytes. |
| Temporary attack facing | `0x435829 -> 0x4351DA`, attack hit presentation | Target facing during a hit animation is temporary. Web now restores defender and additional-target directions in `finally` after presentation instead of persisting the facing on the retired slot-20 actor. |

## Name-cache evidence

`analysis/live-startup-20261030-000504` traces every `0x407757` call through
the complete initial NPC pass. Native formatted records are
`[0,3,32,33,146,147,157,181,182,210,211,234,235,334,474,475,476,477,478,479]`.
Web resolves dialogue source names and formats every acting AI unit, producing
the same cache set.

The deployment-boundary Web capture is byte-exact against this native snapshot
in all three raw regions:

```text
512 x 0x48 character records: 0 differences
115 x 0x24 actor records:     0 differences
0x2A8 common record:          0 differences
```

This includes config gauge `60`, both party lists, all 115 actor order bytes,
the 20 formatted display-name records, hidden deployment coordinates and the
implicit Cao Cao 117/33 HP/MP pair.
The same zero-difference comparison passes against the production `dist`
server (`analysis/s00-entry-state-production-verification.json`), not only the
Vite development server.

The current final-state rerun is
`analysis/s00-entry-state-temporary-facing-verification.json`: character,
common and actor tables all report zero differences. The full focused E2E file
passes both the deterministic NPC-prefix case and the complete R_00 -> S00
final-state case.

## Reproduction

```text
node tools/capture_s00_entry_state.mjs --out analysis/s00-entry-state-current.json
node tools/verify_s00_entry_state.mjs --web analysis/s00-entry-state-current.json
npx playwright test tests/e2e/native-s00-new-game-entry.spec.ts --workers=1
```

The earlier deployment snapshot is retained as a diagnostic because its polling
boundary observes part of the NPC phase. The zero-difference snapshot is a
time-specific player-boundary oracle, not the final state of the first turn.

## Time boundary

`analysis/live-startup-20261030-000504` is not a final player-turn oracle. The
later trace `analysis/live-startup-20261030-040519` shows S00 continuing after
the initial player boundary: slot 16 moves from `(10,5)` to `(8,5)` and slot
15 moves from `(11,5)` to `(9,6)` while additional story/battle input is
processed. Therefore later story scripts and turn phases require their own
time-matched native endpoints; zero differences at `000504` must not be
extended to those states.

## Action-menu right-button propagation

The latest hover/menu regression exposed a host-only event leak. A right press
on the action menu correctly hid the menu, but `pointerup` and `contextmenu`
were then delivered to the battlefield canvas and ran a second cancel action.
Web now consumes the complete right-button sequence after the menu handles
`pointerdown`, while retaining `contextmenu` as a keyboard/assistive fallback.
`native mouse input separates hover, left press and right cancel` verifies one
selection clean-up and exactly one native cancel sound.
