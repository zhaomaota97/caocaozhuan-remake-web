# Native window subclass registry

The shared controller registry used by self-drawn controls is now ported:

| Address | Behavior |
| --- | --- |
| `0x462650` | find a controller by walking the global linked list |
| `0x46280A` | lazily create/initialize the registry, install WndProc `0x462934`, and bind the controller |
| `0x462934` | find the controller, dispatch the message, then remove on `WM_DESTROY` |
| `0x4628BE` | remove the registry entry and restore the saved WndProc |

The global allocation and `SetWindowLongA` are host boundaries. The native
order is preserved: WndProc replacement occurs before registry insertion;
message dispatch occurs before destruction cleanup; detach restores the old
procedure only when a nonzero saved procedure exists.

Tests cover linked-list order, lazy registry creation, WndProc address
`0x462934`, destroy notification order and idempotent detach.
