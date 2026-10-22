# Native battle window messages

## Command dispatch

`0x474C59` is the main battle command dispatcher. The recovered order is:

| Command | Native branch |
| ---: | --- |
| `0x65` | Save flow `0x41A466` |
| `0x66` | Load flow `0x41A3F9` |
| `0x68` | Post `WM_CLOSE` to the battle window |
| `0x69` | Native roster `0x47AF8A` |
| `0x6A` | Victory conditions `0x449CEC` |
| `0x6B` | Environment settings `0x41BF43` |
| `0x6C` | Small map `0x449D96` |
| `0x6D` | End turn `0x449CAE` |
| `0x6E` | Next unexecuted unit `0x449CD2` |
| `0x9C89` | Version-information dialog resource `0x15C` (`348`) |
| `0x9CD3` | Item overview `0x46838C` |
| `0x9CD6` | Terrain overview `0x46EE76` |
| `0x9CD7` | Treasure catalog `0x471080` |

The browser previously omitted command `0x9C89`. It now routes through
`nativeDispatchBattleCommand` and opens the original resource-348 template at
its native `315x146` window size and `299x107` client size. Resource 348 is a
static dialog: it contains the group-icon-137 image, centered version and
copyright strings, and a single `65x21` confirmation button. It must not use
the generic empty-list panel that the other information dialogs require.

Command `0x6A` follows `0x449CEC`: it is ignored unless runtime mode is 3 and
the scenario index is below `0x3A`. Presentation is suspended, the scenario
text is used when nonempty and its `lstrlenA` GBK length does not exceed
`0xF9`, otherwise the bytes at `0x48E144` (`现在无法显示`) replace it.
`0x474B59 -> 0x474B78` then opens resource `0x153` (`339`) with the title at
`0x48E138` (`胜利条件`) and restores presentation after the nested presentation
depth drains and the scenario camera is centered. Resource `345` is not used
by this path.

## Main window procedure

`0x474E57` preserves these branches in order:

- `WM_SIZE` calls `0x47BF83` and then the legacy window procedure.
- `WM_MOUSEACTIVATE` returns 2 when the runtime is active and pointer Y is
  greater than 56.
- `WM_ERASEBKGND` returns zero.
- `WM_WINDOWPOSCHANGED` calls `0x41F84F`.
- `WM_GETMINMAXINFO` calls `0x47BDE5` and returns zero.
- `WM_NCLBUTTONDBLCLK` suppresses caption activation when the maximize-box
  style is absent.
- `TTN_GETDISPINFOA` (`WM_NOTIFY`, code `-0x208`) supplies the toolbar command
  tooltip string.
- `WM_COMMAND` enters `0x474C59` and returns its result.
- `WM_SYSCOMMAND` handles minimize, maximize and restore; minimizing hides the
  small map and restore re-shows it only when that branch hid it.
- `WM_EXITMENULOOP`, pointer messages `0x200..0x206`, `WM_PRINT`, `0x3B9` and
  `0x401` dispatch to their native targets before the legacy fallback.

The command dispatcher is wired into the browser toolbar and APPMENU. The main
window procedure itself remains a typed native translation while HWND
creation, Win32 message-pump delivery and the legacy `0x47EF5F` processing
stay host adapters.

## Pointer state

`0x4260B2` stores the target window, current cursor position and packed client
coordinates for every mouse message. The left and right previous/current
values retain these writes:

- left press `0x201`: current `1`
- left release `0x202`: current `3`
- left double-click `0x203`: current `5`
- right press `0x204`: current `2`
- right release `0x205`: current `4`
- right double-click `0x206`: current `6`
- any other message: right current `0`

Unit and browser tests cover command routing, the version dialog, the main
message branch order and pointer state writeback. Win32 tooltip window
creation and control-specific hit testing remain explicit host boundaries.
