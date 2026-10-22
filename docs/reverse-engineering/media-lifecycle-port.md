# Native media and cursor lifecycle

The original video path uses one fixed MCI device at `DAT_00497AE0`:

| Address | Behavior |
| --- | --- |
| `0x41F690` | device is open when the ID is not `0xFFFFFFFF` |
| `0x41F072` | send the fixed `avivideo` open query |
| `0x41F05F` | wrapper around `0x41F072` |
| `0x41F7FE` | wrapper around `0x41F072` |
| `0x41EF70` | nested wrapper around `0x41F05F` |
| `0x41F76B` | close the open device with command `0x809` |

The browser port supplies the MCI implementation, while the device sentinel,
close gate, message and flags remain native.

`0x425FA8` destroys the fixed 24-entry cursor table in ascending index order.
`0x425BAF`, `0x425BA0`, and `0x41EFAF` are the recovered nested wrappers.
The host owns the actual cursor handles; count and order stay native.

`tests/unit/media-lifecycle.test.ts` verifies both call sequences. The adjacent
character element constructor `0x42B4B0 -> 0x42AAB0` writes word `0xFFFF` and
byte `+0x08 = 0`.
