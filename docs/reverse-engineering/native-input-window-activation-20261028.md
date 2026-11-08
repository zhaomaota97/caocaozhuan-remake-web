# Native battle-advance input activation (2026-10-28)

## Defect

`FUN_004263C5` does not accept a posted mouse message unless the game's input
thread reports its own window as active. The pseudocode reads
`GetActiveWindow()` and compares it with `DAT_004B6A68`; it also requires the
input record at `DAT_00497FB0 + 4` to contain the same handle. On the isolated
desktop, the Python observer could post `WM_MOUSEMOVE`, `WM_LBUTTONDOWN` and
`WM_LBUTTONUP`, yet the target thread's active-window value remained unset.
The messages were therefore queued but never consumed as battle input.

The earlier `SetForegroundWindow` calls did not satisfy this condition because
they were made from the observer thread. The foreground window also remained
`0x0` on the private desktop.

## Probe correction

The observer now supports `--force-native-input-window`. It attaches to the
entry of `0x4263C5` in the target process, reads the HWND from
`0x004B6A68`, and calls `SetActiveWindow` plus `SetFocus` on the game thread
before the original function reads `GetActiveWindow()`.

Reproduction:

```text
python docs/reverse-engineering/tool-sources/observe_live_game.py \
  --background --skip-intro --load-slot 0 --confirm-load \
  --complete-load-rpc --capture-loaded-runtime --seconds 210 \
  --window-capture print --seed-rng 68341296 \
  --post-load-command 109 --post-load-snapshot-delay 30 \
  --post-load-followup-command 109 --post-load-followup-delay 0 \
  --post-load-followup-clicks 1 --post-load-followup-click-interval 5 \
  --post-load-followup-snapshot-delay 30 \
  --post-load-followup-send-message --force-native-input-window
```

`analysis/live-startup-20261028-150402` records:

- hook slot `0x004B6A68`
- HWND `0x02B01862`, with `GetActiveWindow()` returning the same HWND
- battle click at command state `6`
- pre-click RNG `2304212809`
- post-click RNG `247782531`
- a different active-actor fingerprint
- no duplicate active coordinates

The click consumed the battle text, removed the message panel, and advanced
the scripted sequence into a new 20x20 battlefield initialization. This proves
the previous input-delivery blocker was a host-probe defect, not native logic.

Run the focused verifier with:

```text
python tools/verify-native-input-window.py
```

The checked result is `analysis/native-input-window-validation-20261028.json`.

## Remaining boundary

The corrected input path reaches the following battle/session initialization.
The isolated desktop's resized DirectDraw surface captured black in this run,
so this trace is retained as input-delivery evidence rather than the second-turn
state oracle. Slot 0's later fixed-seed runs
`analysis/live-startup-20261029-101633` and
`analysis/live-startup-20261029-112336` provide complete command and follow-up
actor tables, and `tests/e2e/native-slot0-turn-two-parity.spec.ts` closes the
slot-0 two-command Web comparison. Other battle scripts and save slots still
need their own staged native sequences.

The same probe also verifies exact cell input. A target-process 8-byte cursor
slot plus a `GetCursorPos` hook makes `0x4261DD` observe the intended client
coordinates without relying on a foreground isolated desktop. Slot-8 run
`analysis/live-startup-20261028-191024` then selects Cao Cao at `(11,10)` and
enters `0x43DDE3 -> 0x43D538 -> 0x4541A9`; see `action-menu-port.md`.
