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
| `0x462765` | base controller constructor fields |
| `0x463322` | derived-control constructor: base fields, `+0x0C/+0x10` clear, vtable `0x486F10` |
| `0x46279F` | base controller destructor and global registry release |
| `0x463C83` | self-drawn static-control destructor |
| `0x475830` | toolbar-control inner destructor |
| `0x475790` | toolbar-control destructor entry |
| `0x4640CD` | proportional tab-width fitting |
| `0x461B6A` | child client rectangle translated into parent coordinates |
| `0x4623A6` | center window on parent/work area with clipping |
| `0x464D2B` | selected command index and owner notification |
| `0x464D62` | owner-draw text color and shadow selection |

Message IDs, packet fields, masks, counter thresholds and call order are fixed
in `src/native/functions/toolbarControl.ts`. The host supplies only the actual
window message sink, allocation release, capture APIs and update-lock sink.

Tests assert the exact state/bitmap packets, command-array replacement,
capture identity check, zero-reference callback and nested lock counts.

The destructor chain preserves vtable replacement, extra-buffer release,
extension destruction, subclass detach and global registry release in that
order. The last controller decrements the global count to zero, releases the
registry and clears the global pointer. `0x475790` and `0x475830` remain thin
native wrappers around `0x463C83`; their addresses and call levels are retained
rather than collapsed in host code.

Tab fitting follows `0x4640CD`. Initial `TCM_GETITEMRECT` values and logical
item widths are sampled once. If they differ from the client width, the tab
control is hidden, width messages are sent from the last item down to zero
using `MulDiv`, accumulated remainder is assigned to item zero, client width
is read again, and the control is finally shown. The second client-width read
is retained even though normal Common Controls sizing converges in one pass.

Window placement helpers preserve the native point/rect mutation order:
`ClientToScreen`, `ScreenToClient`, `GetClientRect`, then offset all four
rectangle edges. Centering uses the visible/non-iconic reference window or
`SPI_GETWORKAREA`, samples the work area again before clamping, and posts the
final `SWP_NOZORDER|SWP_NOSIZE` position.

Owner-draw text keeps the native special-mode branch and only applies the
`0x1000013` shadow to command `0x1000015`; otherwise non-white text receives a
white shadow. Selection changes notify the owner with the original argument,
including the disable case that stores `-1`.
