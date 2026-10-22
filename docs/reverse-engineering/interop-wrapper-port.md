# Native interoperability wrappers

This batch preserves seven small wrappers whose target state or target
function is already ported:

| Address | Behavior |
| --- | --- |
| `0x40B900` | write the runtime-mode byte at `0x4AC63C` |
| `0x40BFA4` | copy battle message index `0xFA + index` for indexes below `0x3B` |
| `0x40C00D` | copy strategy message index `0x28A + index` for indexes below `0x1A` |
| `0x40FB78` | update interpreter `+8 = 0`, `+0C = [+20] + [calculated row]` |
| `0x40FD9B` | return two indexed bytes as little-endian word |
| `0x426BB6` | read one word through resource view `0x4AEB38` |
| `0x419301` | close the resource handle before deleting the named file |
| `0x41DD50` | initialize object field `+0x19` through `0x45F710` and return the same object |
| `0x41DF70` | resolve character record by object first dword and call `0x406610` |
| `0x4430E0` | resolve character record and run name formatter `0x407757` |
| `0x40BC1A` | read actor resource indexes below `0x73` |
| `0x41E6E2` | read through the fixed `0x4AC538` container convention |
| `0x43F917` | character class/equipment attack target-shape selection |
| `0x449ECA` | progress current `+2 + 1` and maximum `+3` write |
| `0x451A07` | identity initialize fields `+0x44/+0x46/+0x54/+0x1B86` |
| `0x43F935` | conditionally clear character status byte `+0x2A` |
| `0x40B17F` | destroy a nonzero ImageList handle through the host |
| `0x40B5FF` | destroy fixed ImageList object `0x492E0C` |
| `0x40B5C2` | `40B5D1 -> 40B5ED` teardown sequence |
| `0x40B583` | `40B592 -> 40B5A1` teardown sequence |

`tests/unit/wrapper-functions.test.ts` checks threshold rejection, message
offsets, interpreter pointer arithmetic, little-endian ordering and the
close-before-delete call order.
