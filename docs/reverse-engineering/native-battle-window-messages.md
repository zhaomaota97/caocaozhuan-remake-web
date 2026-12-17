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
the byte at `DAT_004B3D08` is below `0x3A`. The operand is one byte, not the
state-prefix dword: S00's `00 00 00 14` therefore compares as zero. Presentation is suspended, the scenario
text is used when nonempty and its `lstrlenA` GBK length does not exceed
`0xF9`, otherwise the bytes at `0x48E144` (`现在无法显示`) replace it.
`0x474B59 -> 0x474B78` then opens resource `0x153` (`339`) with the title at
`0x48E138` (`胜利条件`) and restores presentation after the nested presentation
depth drains and the scenario camera is centered. Resource `345` is not used
by this path.

The browser now preserves the surrounding `0x449CEC` transaction rather than
only opening the resource template. `0x449DE6(0)` is represented by a
presentation-suspension state and main-window mode zero: the story clock stops
advancing, battlefield animation cannot move on behind the modal, and the
caption's maximize/minimize controls are rendered disabled while the close
button remains available. Confirming resource `339` drains the event-driven
modal boundary, invokes the `0x45A0CE(0)` camera-rectangle condition, restores
the story scene mode and then resumes the clock. The command is also ignored
when `DAT_004B3D08 >= 0x3A`, as in the native branch.

EEX opcode `0x5B` (`91`) previously remained the unsupported opcode after the
first battle scene was entered. Its shared-core path now follows `0x416CBB`:
four coordinates are stored as bytes, `0xFFFF` mode normalizes to zero, mode
zero marks the live rectangle (`0x004B3D10`) and immediately executes the
centering half of `0x45A0CE`; a non-zero mode clears the live flag. The native
six-phase rectangle flash painting remains an explicit boundary because the
host-owned `drawRange` and wait sinks have not yet been assigned exact browser
surfaces.

The remaining visible toolbar commands now enter their native wrappers:

- `0x449D96` only opens the small map in runtime mode 3. On its first branch
  it calls `0x44A88A`, shows the popup and calls `0x44A88A` again; when already
  visible it brings the popup to the top. It does not toggle the popup closed.
- `0x449CAE` writes command byte `6` and refreshes the pending battle view.
- `0x449CD2` writes command byte `7`; the following native frame performs the
  unexecuted-unit search.

The browser hosts the actual turn engine and unit focus after those state
writes. The small-map close button owns dismissal, matching the native
separate popup window rather than the toolbar command.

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

The Web pointer path now runs the same `0x474E57(WM_MOUSEACTIVATE)` gate before
dispatching child pointer input. When the window is inactive, runtime mode is
three and client Y is greater than `0x38`, it restores the active/cursor state
but suppresses that pointer-down as `MA_ACTIVATEANCHOR`; the next click reaches
the battlefield normally. A click at or above Y `0x38`, such as the native
toolbar band, is not consumed by this branch.

`WM_SYSCOMMAND/SC_MINIMIZE` now carries the small-map state as well. If the map
is visible, Web records the native suppression flag and hides the actual map
model before collapsing the stage. `SC_RESTORE` reopens it only when that flag
is set; a map hidden by the user remains hidden across minimize/restore.

`WM_EXITMENULOOP` now invokes the registered
`0x449C9F -> 0x44A2FC` weather-frame step only when the APPMENU loop actually
closes. Switching between menu roots keeps the loop open and does not advance
the frame. A focused E2E pins frame `1 -> 2` on outside close, no change during
root hover switching, and `2 -> 3` on the next real close.

The browser now preserves the caption double-click branch as well. The native
battle style is `0x023F0000`, which includes `WS_MAXIMIZEBOX`; a double click
on the title caption therefore follows `DefWindowProc` and toggles maximize and
restore. Web routes it through the same registered `0x47BC6B` and `0x47BD9D`
host boundaries used by the control buttons. The underlying client changes
from the captured native `970x832` maximized geometry to `640x440` and back.
The system-menu icon is hit-tested as `HTSYSMENU`: double-clicking it dispatches
the native close command `104` and does not toggle maximization.
Chrome text selection remains blocked through `user-select:none`,
`selectstart` and `dragstart` without cancelling pointer-down, because cancelling
that default prevents Chrome from synthesizing `dblclick`.
The non-selection boundary covers the complete `.native-window-frame`, including
dynamically inserted captions and controls; hover and button press states remain
available. A focused E2E drags across the caption and menu text and requires an
empty browser Selection.

The browser now preserves the caption double-click branch as well. The native
battle style is `0x023F0000`, which includes `WS_MAXIMIZEBOX`; a double click
on the title caption therefore follows `DefWindowProc` and toggles maximize and
restore. Web routes it through the same registered `0x47BC6B` and `0x47BD9D`
host boundaries used by the control buttons. The underlying client changes
from the captured native `970x832` maximized geometry to `640x440` and back.
Chrome text selection remains blocked through `user-select:none`,
`selectstart` and `dragstart` without cancelling pointer-down, because cancelling
that default prevents Chrome from synthesizing `dblclick`.

The startup-menu procedure `0x41C069` is also ported. Its `WM_COMMAND` cases
write `DAT_0049773C = 0/1/2/3` for controls `0x403/0x404/0x422/0x423`, in that
order, and end the dialog with result 1. Owner-draw, background, frame,
temporary-surface and redraw messages dispatch through the already captured
`0x47128B/0x47158B/0x471981/0x471FDE/0x47252B/0x47257E` functions. Only
window creation and painting remain host sinks.

Its list-control leaves are also ported: `0x41C3C0` sends the list-count query,
`0x41C430` sends the indexed list message, `0x41C460` decides whether the
selected entry or the global override enables confirmation, and `0x41C4B0`
ends the dialog with `-1`. Window handles remain the `+0x10` and `+0x04`
record fields rather than browser-side constants.

The same startup object hierarchy now preserves `0x41C260 -> 40E3A0 +
41C3F0` construction and `0x41C290 -> 475830(+0x0C)` destruction.
`0x41C3F0` calls the shared `0x463BAD` static-control constructor, publishes
vtable `0x486668`, and copies `+0x28/+0x30` into `+0x2C/+0x34`.

Save/load row activation `0x41AC86` now executes the native virtual gate at
vtable offset `+0x20`, refreshes the shared sound state through `0x465392`,
selects `0x41AD06` or `0x41B16A` from record `+0x26C`, and only calls
`EndDialog` with the selected slot when that mode-specific operation succeeds.

Startup load/save entries `0x41A347/41A466` now construct the `0x41C260`
object on a 0x27C-byte stack record, reject an already-active menu through
`0x41C390`, open resource 337 or 338 through `0x46EFDC`, accept only returned
slots `0..9`, and always run the `0x41C290` teardown after the modal returns.

`0x41A3F9` reads the current runtime-mode byte through `0x40B913 -> 40B8B0`
before opening the load menu. On success it disables the application menu
through `0x4759BC`; runtime mode 2 sets bits 0-3 in the separate dialog-state
record `0x496F38 + 0x10` through `0x41A0C0`, refreshes the mode-two
presentation, and closes/zeros four dialog handles through `0x419FE2`, while
runtime mode 3 writes byte `5` to `0x4B3D08 + 1`.

The startup controller `0x41BF67` is now represented by one native loop:
clear the 22-byte slot-header buffer, load DATA tables, initialize the
`0x4B0770` common record, request music `0x12`, show resource `0xC1`, then
dispatch selections `0/1/2/3` to new game/load/settings/exit. Options 1 and 2
return to the menu while the result remains `0xFF`. A nonzero result runs the
readiness check; failure reports and cleans up with `-1`, while success runs
the final startup transition and returns the selected result.

The toolbar tooltip visitor now resolves the native command through the
migrated `0x48EA78` button table and assigns its label to the Canvas system
tooltip. Leaving the toolbar or opening a modal removes the tooltip. Browser
tooltip painting remains a platform host surface rather than a custom-drawn
lookalike.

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
`0x47EAF5` now preserves both message-drain modes. Mode one repeatedly checks
and consumes the native keyboard FIFO. Mode two peeks, folds mouse
press/release messages into bits `1/2`, forwards those messages with their
message id cleared to `0`, and translates/dispatches every queued message.
