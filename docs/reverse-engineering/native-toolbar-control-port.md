# Native toolbar control helpers

The toolbar/control layer now ports the high-frequency `0x46xxxx` helpers:

| Address | Behavior |
| --- | --- |
| `0x463F9C` | issue `TB_GETSTATE` through the native `CCmdUI` packet and return the result dword |
| `0x463D83` | issue `TB_CHANGEBITMAP` with the recovered eight-dword packet |
| `0x463CFB` | release the old command-dword array and copy the replacement |
| `0x463E67` | increment the capture counter and release capture from the toolbar window |
| `0x463E95` | decrement command references and invoke the virtual release callback only at zero |
| `0x463F36` | nested `LockWindowUpdate` entry |
| `0x463F67` | nested `LockWindowUpdate` exit and final unlock |

Message IDs, packet fields, masks, counter thresholds and call order are fixed
in `src/native/functions/toolbarControl.ts`. The host supplies only the actual
window message sink, allocation release, capture APIs and update-lock sink.

Tests assert the exact state/bitmap packets, command-array replacement,
capture identity check, zero-reference callback and nested lock counts.
