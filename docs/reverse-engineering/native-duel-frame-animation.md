# Native duel frame animation

`0x448524` is registered as `nativeDispatchDuelFrame448524`. It preserves the
native side-record selection at controller `+0x04`/`+0x30` and dispatches the
sixteen branch addresses in exact switch order:

| Value | Address | Native behavior |
| ---: | --- | --- |
| `0` | `0x443CE6` | class frame at `+0x4800` |
| `1` | `0x444CCF` | toggle facing `1/3`, play class frame |
| `2` | `0x444A7C` | four `0x18`-pixel approach frames |
| `3` | `0x444939` | four `8`-pixel approach frames |
| `4` | `0x444DAD` | four direction-dependent retreat frames |
| `5` | `0x443DFF` | UNIT_SPC frame at `0x39C00` |
| `6` | `0x443F51` | UNIT_SPC frame at `0x38A00` |
| `7` | `0x4440F1` | UNIT_SPC frame at `0x39300` |
| `8` | `0x4442EA` | doubled UNIT_ATK frame |
| `9` | `0x444496` | four doubled UNIT_ATK frames |
| `10` | `0x4446D1` | two passes over four doubled frames |
| `11` | `0x444243` | class frame at `+0x5100` |
| `12` | `0x444BBF` | six alternating class frames |
| `13` | `0x443D8D` | cleared transparent frame |
| `14` | `0x444EEA` | movement, attack, retreat and doubled-frame timeline |
| `15` | `0x445943` | alternating class-frame display |

Every branch receives the selected side first. The selected side record is
`controller + (side != 0 ? 0x30 : 0x04)` and the opposite record is the other
0x2C block. The default switch case returns without side effects.

`0x449480` is registered as `nativeFadeDuelTerrainFrame449480`. When controller
dword zero is nonzero, it writes side byte `+0x0C`, terrain-expands the selected
`0x30x0x30` class frame to `0x60x0x60`, applies brightness values `15..0`
through `0x4303C0`, and waits one tick after each of the sixteen frames. It then
waits five ticks, optionally calls `0x448524`, and always finishes through
`0x4431AF`.

The long `0x444EEA` timeline preserves these exact frame counts:

- `17 + 1 + 9 + 1 + 9 + 1 + 8 + 1 + 4` SPC frames;
- waits of `4`, `4`, `0x28`, `0x14`, `0x28`, `8` and `0x28` at the native
  positions;
- a three-frame class-surface write to offsets `+0x4800`, `+0x5100`;
- `20 + 18` doubled UNIT_ATK frames.

`0x445943` preserves four six-frame passes, then two more six-frame passes,
with timing `4/8` in each row and `0xA` after each pass.

Resource decoding, indexed frame conversion, layer composition, audio, timer
pumping and message dispatch remain explicit host adapters. Side selection,
orientation writes, coordinate updates, frame offsets, loops, waits and call
order remain native.

## Verification

`tests/unit/duel-frame-animation.test.ts` covers:

- all sixteen dispatcher values and the default;
- both side-record addresses;
- facing toggles and movement endpoints;
- all native frame and wait counts for branches `14` and `15`;
- transparent-frame clearing;
- the `0x449480` terrain fade, follow-up dispatch and text call.
