# AutoDLL `ASave` battle-selection continuation

`0x44E0D9` computes the manual-control mode, selects a battle cell through
`0x44C38B`, clears state byte `+0x05`, calls `0x4759BC(1)` and `0x42B81B(0)`,
then jumps through the imported AutoDLL `ASave` export.

The export is not a save codec. Its no-patch branch jumps directly to
`Ekd5.exe:0x44E1D3`; its alternate branch writes patch controls and jumps to
`0x44E6EE`. The range `0x44E1D3..0x44E706` is therefore the real waiting loop
for battlefield manual action. The previous port stopped at the import and left
this loop as an external boundary, which made the Web layer own decisions that
belong to the original state machine.

## Recovered control flow

One native loop iteration performs these operations in order:

1. Pump one Win32 message and refresh the two selection surfaces through
   `0x453EA8` and `0x454709`.
2. When the pending story queue is idle and no terminal byte is set, apply the
   `0x42C4CB -> 0x406730 -> 0x453B13` selected-cell advance.
3. Resolve the cursor cell through `0x454003/0x4065A0` and its actor slot through
   `0x435884`.
4. On a changed friendly hover, draw the native unit row with `0x44049E`; if the
   roster window is visible, refresh it through `0x45F670 -> 0x479795`.
5. If the cursor has no actor, clear the active selection only under the native
   focus-loss condition (`state+0x500`, cell Y and active input window).
6. Poll primary input through `0x42C56B`. A primary press with input gate
   `0x4B4234 == 0` and a hovered actor calls `0x43DDE3`; the deliberate
   `WM_LBUTTONUP` calls, `0x45F650/0x45B5FE` copy and immediate hover clear are
   preserved. A primary press over an empty cell calls
   `0x45576D(view, cell, 1)`.
7. Read command state through `0x44F9A0`. State `7` clears it, runs
   `0x44E706` and either restores state `6` or retains the `state+0x500` flag.
8. Poll secondary input. A secondary press on an actor opens the native unit row
   and activates window `0x4B7508`; an empty-cell secondary press sets state `6`.
9. State `6` cancels hover, closes the action surface through `0x45461C`, asks
   `0x42F699(0x48E120, 1)` for the terminal result, restores state `0`, and
   enables UI drawing again.
10. State `5` returns immediately. A nonzero result from `0x43DDE3` runs
    `0x44CC03`, conditionally runs `0x44C601`, and scans slots `0..0x22` for a
    remaining actor without flags `2/8`, with relation `2` and action mode `7`.
    The scene closes only when that count reaches zero.

The browser cannot block inside a Win32 message pump. The exported continuation
`nativeStepBattleSelectionController44e1d3` executes exactly one iteration of
this loop and retains the original stack-local values in
`NativeBattleSelectionCursor`. It is part of the registered `0x44E0D9` port;
Ghidra does not expose `0x44E1D3` as a separate function boundary. The host
supplies only message pumping, cursor lookup, window visibility/activation and
the already registered call sinks.

Production wiring now enters this continuation for three browser frame types:
toolbar command state `7`, no-click battlefield pointer hover and the
secondary-button battlefield frame. `0x454003`
materializes its global cell-pair cache into `DAT_004B4248/+0x49` before the
hover frame runs. A living-unit hover crosses the native affiliation/status
gate and calls `0x44049E`; its host sink paints the captured 192x96 native
unit-information row. Empty-cell hover clears the controller slot and row.
For secondary input, the controller resolves the slot through `0x435884`; a
living target reaches the `0x479795 -> SetActiveWindow(0x4B7508)` host sink
that presents the information dialog, while an empty cell enters command state
`6`. Primary pointer dispatch remains in the Web click coordinator and is not
yet claimed as part of this integration.

## Evidence

- `docs/native-main/pseudocode/0044e0d9.c`
- `docs/reverse-engineering/autodll-asave.md`
- `Ekd5.exe` disassembly `0x44E1D3..0x44E706`
- AutoDLL disassembly proving the `0x44E1D3` and `0x44E6EE` jump targets
- live trace `analysis/s01-player-action-trace-stdout.log` and its generated
  `analysis/live-startup-*` directory

## Probe coordinate correction

The first live run entered `0x44E1D3`, but `0x435884` reported hover slot `0xFF`
after the observer clicked slot 0. The actor table still placed slot 0 at
`(19,9)`. The cause was in the observer RPC: it divided the pixel camera dwords
`0xB4254/0xB4258` by `0x30`, then subtracted those cell values from a
pixel-coordinate expression. Slot 0 was therefore clicked at `(936,511)`, on an
empty cell visible as the white cursor in
`analysis/live-startup-20261101-150432/native-campaign-hover-unit.png`.

The corrected conversion follows `0x44FA7E`:

```text
clientX = (actorX - trunc(pixelCameraX / 0x30)) * 0x30 + 0x18
clientY = 0x38 + (actorY - trunc(pixelCameraY / 0x30)) * 0x30 + 0x18
```

Both observer RPC helpers now use the pixel camera unchanged, and the player
selection path uses the Python helper backed by the same formula. The earlier
run remains useful proof that the AutoDLL continuation was active; it is not a
valid action-target oracle.

With the corrected conversion and action-loop readiness gate,
`analysis/live-startup-20261101-151700` records:

- AutoDLL continuation entered at `0x44E1D3`;
- the seven player-facing actors at the expected S_01 coordinates with action
  mode `7`;
- slot 0 click at client `(936,464)`;
- cursor slot `0` at `0x44E3E3`;
- subsequent entries into `0x43DDE3`, `0x43D538` and `0x4541A9`.

This is the first live native run where the generated click coordinate, native
hover target and action-controller path agree end-to-end.
