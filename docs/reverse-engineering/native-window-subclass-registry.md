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
