# Native window subclass registry

The shared controller registry used by self-drawn controls is now ported:

| Address | Behavior |
| --- | --- |
| `0x462650` | find a controller by walking the global linked list |
| `0x46254D` | insert controller nodes, reject duplicate windows, append at tail |
| `0x462696` | unlink the matching node, clear its next field, then release it |
| `0x46280A` | lazily create/initialize the registry, install WndProc `0x462934`, and bind the controller |
| `0x462934` | find the controller, dispatch the message, then remove on `WM_DESTROY` |
| `0x4628BE` | remove the registry entry and restore the saved WndProc |
| `0x463636` | controller attachment wrapper over `0x46280A` |
| `0x4629DF` | call the saved WndProc with the controller's stored HWND |
| `0x462904` | look up the controller for a window and return zero on failure |
| `0x462987` | WM_ERASEBKGND slot `+8` with virtual `+4` fallback |
| `0x462F3D` | detach on WM_DESTROY, then dispatch virtual slot `+4` |
| `0x464A44` | query child at `(0,0)` and bind embedded controller `+0x40` |
| `0x46364F` | destroy the embedded window, then clear controller dwords `+0x0C/+0x10` |
| `0x46403F` | send `LVM_UPDATE (0x102A)` to the embedded control |

The global allocation and `SetWindowLongA` are host boundaries. The native
order is preserved: WndProc replacement occurs before registry insertion;
message dispatch occurs before destruction cleanup; detach restores the old
procedure only when a nonzero saved procedure exists.

The window teardown helper destroys its stored window before clearing both
embedded fields. The list refresh helper addresses the control at `+0x10` and
passes zero `wParam`/`lParam` with `LVM_UPDATE`. Hosts provide only Win32
window destruction and message delivery.

`0x462AF9` detaches the child stored at `+0x0C`: it hides with command `0`,
sets the parent to null, then clears the controller dword. `0x46305A` maps a
zero argument to hide (`0`) and every nonzero argument to `SW_SHOW (5)`.

`0x468E1A` compares `GetDlgItemInt` text and conversion success with the
requested value before falling back to `SetDlgItemInt`. `0x46CBC9` decrements
the shared image-list reference count, destroys the list exactly at zero, and
then runs the `0x464FEF` list reset.

`0x468E67` compares the 64-byte window text by length and bytes before
`SetWindowTextA`. `0x469E77` hides the popup, refreshes mode `0x10`, redraws
the current surface frame, sets ink `(0,0x1F,0)`, refreshes mode `0`, then
restores the stored parent.

`0x469A5E` converts controls `0x58E` and `0x58F` into parent coordinates,
invalidates both regions without erase, then calls `UpdateWindow` once.

Tests cover insertion/duplicate rejection, head/interior removal, linked-list
order, lazy registry creation, WndProc address
`0x462934`, stored-procedure forwarding, destroy notification/order,
idempotent detach and the embedded list refresh message.

## Popup-owner display transaction

The toolbar-owner display chain is now represented through its native
controllers rather than scene-level substitutes:

| Address | Behavior |
| --- | --- |
| `0x462B2C` | zero hides and restores an acquired list bitmap; nonzero shows at depth zero or snapshots the client region |
| `0x462BDE` | capture client rectangle, initialize the list tile, send the bitmap through `WM_SETIMAGE (0x172)`, hide the child, restore surface zero and release the temporary buffer |
| `0x462E1A` | positive-depth post-dismiss snapshot using `0x40995F`, `WM_SETIMAGE`, child hide and surface-zero restoration |
| `0x462CF4` | query `WM_GETIMAGE (0x173)`, show/resize the child, refresh its image and clean the tile |
| `0x462D7C` | suspend a list panel only when its child is visible at depth zero, then increment depth |
| `0x462DC9` | decrement depth, restore the list at zero and clamp negative depth |
| `0x46308D` | acquire the image control at depth zero using GetDC, `0x409B08`, invalidation and UpdateWindow |
| `0x463111` | release image depth, prepare the tile with `0x40A51C` at zero and clamp negative depth |
| `0x463183` | image-list draw through `0x40A1C2`, or the three native BitBlt operations in `0x550009/0x8800C6/0x550009` order |
| `0x475EFA`, `0x475F45` | suspend/resume the three list panels at `+0x18/+0x4C/+0x80` and two image controls at `+0xB4/+0xE0`, including owner locking order |
| `0x46359E` | create the toolbar only when absent, bind its controller, clear `+0x0C` and store the button table/count |
| `0x462A32` | create the two-pixel-larger static list window, bind it, reparent/move the child and apply the initial `0x462B2C` visibility |
| `0x462F79` | load the image resource, derive native dimensions, create/bind the image window, prepare its bitmap and apply `0x46305A` visibility |
| `0x475D21`, `0x476203` | initialize the toolbar owner and its five fixed-position child controls, then store and return the native initialization result |
| `0x476870` | redraw the first legacy text buffer through `0x47650F` |

`tests/unit/window-messages.test.ts` and
`tests/unit/legacy-text-renderer.test.ts` assert the depth counters, control
order, constants, Win32 call order and negative-depth clamps. GDI handles,
window handles, resource pointers and temporary allocation storage remain host
boundaries.
