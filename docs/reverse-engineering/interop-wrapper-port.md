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

## DLL ImageList loading

`0x40B19E` owns the resource enumeration while bitmap decoding and Windows
ImageList calls remain host operations. Size modes `0` and `1` map to 16 and
32 pixels. For size modes below 2 the resource ID is
`sizeMode + 100 + index * 2`; other modes use `index + 100`.

| Address | DLL | Count | Mask | Size/start |
| --- | --- | ---: | ---: | --- |
| `0x40B5D1` | `MgcIcon.dll` | `0x1F` | 0 | 0 / 0 |
| `0x40B61D` | `MgcIcon.dll` | `0x1F` | 1 | 1 / 1 |
| `0x40B669` | `ItemIcon.dll` | `0x69` | 1 | 0 / 1 |
| `0x40B6B5` | `ItemIcon.dll` | `0x69` | 1 | 1 / 1 |
| `0x40B701` | `CmdIcon.dll` | `4` | 1 | `0x10` / `0x10` |

`0x40B153/40B338` preserve the LoadLibrary, indexed load, FreeLibrary order and
write the resulting handle back to the fixed record.

## Palette lifecycle

`0x40B3AC` destroys any existing handle, builds all 256 `LOGPALETTE` entries,
and creates a new palette. An 8-bit display uses red ramp `index/0/0` with
`PC_RESERVED`; other displays convert the native BGR nibble palette with each
channel shifted left four bits. `0x40B518` deletes and clears a nonzero handle.
`0x40B540` lazily creates the palette, then calls `SelectPalette` before
`RealizePalette`.

`tests/unit/wrapper-functions.test.ts` checks threshold rejection, message
offsets, interpreter pointer arithmetic, little-endian ordering and the
close-before-delete call order.
