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

`tests/unit/wrapper-functions.test.ts` checks threshold rejection, message
offsets, interpreter pointer arithmetic, little-endian ordering and the
close-before-delete call order.
