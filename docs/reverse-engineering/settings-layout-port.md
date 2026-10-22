# Native settings window layout helpers

The supported settings-window shell and invalidation helpers are ported in
`src/native/functions/settingsLayout.ts`.

| Address | Behavior |
| --- | --- |
| `0x45D275` | send `WM_COMMAND(1)` to the action/settings child window |
| `0x45D299` | send `WM_COMMAND(2)` to the action/settings child window |
| `0x45D5A2` | invalidate controls `0x560` and `0x564..0x56A`, then update the dialog |
| `0x45F680` | clear command images and optionally release the manager |
| `0x45F0E0` | hide/reset surfaces `7/8/0x10`, restore parents and reflow the map view |
| `0x41B8AF/CF` | read and set the native checkbox check state |
| `0x41B8EF` | apply a checkbox state to a common-record flag mask |
| `0x41BADD` | complete `KANKYOU` dialog-procedure dispatch |
| `0x41BF43` | launch the native environment-settings modal |

`0x45D5A2` keeps the exact control order and uses `0x461B6A` to convert each
child client rectangle into parent coordinates before invalidation.

`0x45F0E0` computes:

```text
x = 0
y = 0x28
width  = ((gridWidth + 0x2F) / 0x30) * 0x30
height = ((gridHeight + 7) / 0x30) * 0x30 + 0x28
```

Win32 send/invalidate/update, surface reset and parent-window operations remain
host sinks.

`0x41BADD` initializes the controls through `0x41BDB1`, commits them through
`0x41B92D`, restores the selected logo mode around owner-draw callbacks, and
handles combo selection notification 9 for control `0x5D0`. The original
`0x47252B` and `0x47257E` helpers are reused for temporary-surface and HUD
refreshes.
