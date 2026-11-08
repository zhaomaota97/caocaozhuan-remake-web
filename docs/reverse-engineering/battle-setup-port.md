# Native battle setup progress

## Ported functions

| Address | Status | Evidence | Behavior |
|---|---|---|---|
| `0x4089CB` | ported | `docs/native-main/pseudocode/004089cb.c` | Accumulates one class-growth statistic, including the 15-level preceding-class blocks, rank adjustment and signed result truncation. |
| `0x442890` | ported | `docs/native-main/pseudocode/00442890.c` | Applies the class selector, level and all seven raw character growth fields. Runtime mode above unit `0xAD` is preserved. |
| `0x44CC85` | partial | `docs/native-main/pseudocode/0044cc85.c` | Expands scenario records to battle slots `0`, `15` and `35`, preserving load, progression, equipment, HP/MP, presentation and counter order. |
| `0x459D8B` | ported | `docs/native-main/pseudocode/00459d8b.c` | Resolves the living actor, checks character availability, clears flag `0x80`, writes the mode from `0x48E380`, then mirrors or moves by unit ID. |
| `0x435900` | ported | `docs/native-main/pseudocode/00435900.c` | Writes the normalized slot into the occupancy region at `+0xC80`. |
| `0x43F040` | ported | `docs/native-main/pseudocode/0043f040.c` | Searches current/cardinal positions for up to four steps, then falls back to the closest compatible map cell. |
| `0x442B03` | ported | `docs/native-main/pseudocode/00442b03.c` | Preserves status-1 placement, status-2 old-cell clear, final coordinate/occupancy writes and cell refresh order. |
| `0x43FBD0` | partial | `docs/native-main/pseudocode/0043fbd0.c` | Stores render modes below four and preserves the invalid-class name/message branch. |
| `0x44274C` | partial | `docs/native-main/pseudocode/0044274c.c` | Writes unit ID, render mode, facing, placement, maximum resources and initial action bytes in native order. |
| `0x43FD34` | ported | `docs/native-main/pseudocode/0043fd34.c` | Refreshes the two class layers and updates actor flag `0x08` through the native mask helpers. |
| `0x435829` | ported | `docs/native-main/pseudocode/00435829.c` | Resolves `0x4351DA` facing, writes the ordinary distinct-slot source direction, then forces class presentation through `0x43FD34`. |
| `0x4350C0` | ported | `docs/native-main/pseudocode/004350c0.c` | Unpacks the low two coordinate bytes and forwards them with both flags to `0x442B03`. |
| `0x4351C0` | ported | `docs/native-main/pseudocode/004351c0.c` | Resolves actor cell terrain through `0x435991`, then evaluates the `0x435182` relation class. |
| `0x442AE4` | ported | `docs/native-main/pseudocode/00442ae4.c` | Writes the `0xFF` occupancy sentinel at the actor coordinate. |
| `0x442ABB` | ported | `docs/native-main/pseudocode/00442abb.c` | Restores actor byte `+0x04` into occupancy, then calls `0x43FCC9` cell refresh. |
| `0x43FE2C` | ported | `docs/native-main/pseudocode/0043fe2c.c` | Selects and loads the UNIT_MOV bank, clears/restores presentation bit `0x08`, and refreshes class layers. |

`0x41DF70` was corrected to return the character class byte produced by
`0x406610`; the previous translation discarded the value.

`0x40721B/0x40724A` now support the original character-record form: equipment
attribute totals are accumulated by `0x407C0E`, then `0x47FA89` returns the
capped sum. The character record is not modified; Ghidra presents the callers
as void because it did not infer the EAX return value.

`0x44CC85` now calls `0x4429F9` for all three equipment slots and
`0x43F6CD/0x43F70E` for resource clamping directly. Item definitions are
passed as data; no equipment decision remains in the host.

## Remaining call boundaries

`0x44CC85` remains partial because character loading still crosses the
DATA/resource host boundary. The invalid-class message inside `0x43FBD0` is
likewise a presentation sink.

The current host interface names these operations individually so their call
order and arguments remain visible. It does not make slot, class, equipment or
counter decisions in the host.

## Validation

`tests/unit/battle-setup.test.ts` covers:

- the corrected `0x41DF70` return value;
- class-growth blocks at levels 20 and 30 for attributes 0 and 5;
- raw class, level, stat, max-HP and max-MP writes;
- non-mutating max-HP/max-MP calculations for `0x40721B/0x40724A`;
- runtime-mode branches above unit `0xAD`;
- `0x435829` distinct/same/`0xFF` facing branches and class-presentation side effects;
- `0x4350C0` packed-coordinate forwarding, old occupancy clear, new occupancy write and refresh order;
- `0x4351C0` terrain relation and `0x442AE4/0x442ABB` animation occupancy clear/restore;
- scenario flag grouping into `0`, `15` and `35`, including the native
  initialization and presentation call order.

The complete unit suite passes, including the 22,896 level-growth fixtures and
all captured S_01-S_57 scenario snapshots.

## Scenario-load integration

`src/native/state/scenario.ts` now loads every `S_01-S_57` scene by executing
`0x44CC85` over `data/scenarios/native-prefixes`. Character source records come
from `characters.csv`; item, class-growth and terrain-movement tables come from
the migrated native data. Runtime actor and character memory is no longer
initialized from the already-expanded `actorHex/unitHex` fixture.

`tests/unit/scenario-expansion.test.ts` executes all 58 `S_00-S_57` prefixes
and compares slot, unit ID, coordinates, class, level, HP, MP, all three
equipment slots, and every occupancy cell against the captured native-unit
fixtures. The runtime loader now takes actor coordinates, facing, flags and
occupancy directly from native memory instead of overlaying them from the
fixture.

The actor table is initialized with all 115 `0x442613` slot resets before
`0x44CC85`, matching the original `0x44D427` call order. The post-expansion
flag clear (`0x80` at actor `+0x0D`, `0x1E` at `+0x1E`) and the primary-slot
action-mode default are also applied before the scene state is exposed.
Live actors then pass through native `0x43FE2C` UNIT_MOV restoration.

Runtime unit views now derive combat attributes from character stat bytes,
actor state bytes and the native equipment accumulator; movement from class
base-move data; and animation IDs through `0x406947` plus `0x43FC48`. These
fields are no longer copied from the final scenario fixture.

## Campaign battle-entry parity closure (2026-11-05)

The S_45 slot-3 route now compares every byte of the 512 character records,
the 0x2A8-byte common record, all 115 `0x24`-byte actor records and the
`0x54`-byte `0x4B4250` range view against
`analysis/live-startup-20261105-093827`.

The following non-obvious native dependencies were found by differential
analysis rather than assigning captured final values:

- `0x442890` reads the presentation selector through `0x409560(0x4B0770)`.
  The Web host had supplied `0x4AC63C`, which selected the wrong class-growth
  branch for generated units above `0xAD`.
- `0x44D427` copies the selected map byte into common `+5`; campaign setup now
  does this during `0x44CC85` expansion.
- `0x407757` owns the complete `+0x37..+0x47` name cache. Hover/object hit
  scans format temporary records, and battle finalization clears and rebuilds
  the complete cache region. Only available characters plus living actors
  below the native `0xAE` character limit are cached.
- The player-side `0x44ED93` prelude runs `0x44DF61(0)` and `0x43CDDD` over
  slots `0..0x22` before `0x44E0D9`. Omitting this pass lost the first
  equipment-experience write. A native field watch shows character 2
  `+0x2D` changing from 56 to 60 through
  `0x43D090 -> 0x408950`, reached from `0x44EE71`.
- `0x45C119` first sorts the party index array with `DAT_0048E3B4` (the
  executable value is selector 2, level), then applies `0x45F7D0` with
  `DAT_0048E3A8` (selector 1, weapon/class order). Running only the default
  sorter left equal-class candidates in the wrong order, producing
  `0,1,2,4,...` instead of the native `0,1,4,2,...`.
- Initial camera centering is based on the maximized work client width
  (`1256` on the 1280-pixel capture desktop), not the restored battle viewport.
  The final `0x45503F` center is then evaluated against the 968x536 view and
  copied by `0x455719` to `+0x48/+0x4C`. A native probe records the center
  request as `x=19,y=1,width=1256,height=536`.
- The range overlay flag `+0x50` is armed only while `0x453E81` has an active
  battlefield overlay. The host previously armed it on every draw, leaving a
  spurious final-state byte.

`mode-4 slot 3 resumes through sortie and enters the native S_45 battle`
passes with `differenceCount: 0` for all four captured regions. This closes
the captured S_45 player-ready boundary; it does not close later story, AI
state combinations or other battle captures outside the checked-in evidence.
