# Native GDI and DIB wrappers

The following low-level UI functions are registered with their original
addresses:

| Address | Behavior |
| --- | --- |
| `0x47F961` | clear global GDI state and return zero |
| `0x47FB05` | assign global GDI state |
| `0x47F402` | `SetDIBColorTable` |
| `0x47F3CC` | `CreateDIBSection` and bits-pointer output |
| `0x47F3E6` | `GetObjectA(..., 0x18, ...)` dword at bitmap offset `20` |
| `0x47F41B` | `BitBlt` with `SRCCOPY (0x00CC0020)` |
| `0x47FEB5` | invoke callback for positive count values |
| `0x47F33E` | screen-compatible DC with stretch mode `3` |
| `0x47F9B6` | unlock/free global bitmap storage or release section storage |
| `0x47F56C` | install a 256-entry black `PC_NOCOLLAPSE` palette |
| `0x47F36E` | probe `GETBITSPIXEL` and initialize DIB format fields |
| `0x47F975` | one-shot GlobalAlloc/GlobalLock DIB backing storage |
| `0x47F9E2` | reduce a size modulo `0x4000` and warm allocator slots |
| `0x47F304` | first-exit guard, window destruction and process exit |

Canvas/DIB resources and Win32 entry points remain host sinks. Function
argument order, SRCCOPY flags, callback count, unlock-before-free order and
final storage-kind clear are preserved.

`0x472E70` closes an MFC dialog with result zero. `0x472FF0` resets the
`0x4613F3` progress-text record to zero values with text flags `0x26`.
`0x4758B0` is the corresponding dialog close path with result two.
