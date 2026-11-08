# Native battle mouse actions

The Web battle host now models hover, primary-click and secondary-click as
separate native paths.

## Hover

- Battlefield hover uses the original white selected-cell `MARK` entry
  `0x1EC0` through `0x454003 -> 0x4544D3 -> 0x45218F`. It is drawn for every
  valid battlefield cell, including empty cells.
- NamePut and `0x429D71` are a separate unit-only path: hovering an empty cell
  clears NamePut, while a unit hit displays that unit's formatted name.
- A unit hit does not by itself change the mouse cursor. Cursor modes are
  selected by the native cursor/edge state; the prior `overUnit -> mode 1`
  host shortcut has been removed.
- Action-menu hover uses the native button face state. Pointer entry selects
  the control; leaving clears it.
- Pointer movement does not invent a UI sound. No native `WM_MOUSEMOVE` path
  observed so far calls the sound wrapper.
- The Canvas pointer path forwards the native topmost hover slot into
  `clickTile`, but `0x454003 -> 0x435884` remains authoritative. A defined cell
  occupancy slot selects the actor; an empty, out-of-bounds or high-marker cell
  never falls back to the NamePut hover slot or state-array coordinate order.
  This prevents either the Web state-array order or the independent tooltip hit
  test from replacing the native action target.

## Primary click

Canvas `WM_LBUTTONDOWN` behavior is limited to button `0`. Action-menu buttons
show the native sunken/down state on pointer down and invoke their command on
release.

Primary activation uses the already ported `0x465392 -> 0x4746AD` path, which
plays native sound ID `0`. This is supported by the captured live event:

```text
sndPlaySoundA SE00.WAV flags=19
0x47493d -> 0x4746c4 -> 0x4653a5 -> 0x41acb4
```

The `0x4653A5` frame is inside the `0x465392` UI update wrapper and the caller
is a native list activation.

An invalid move or target selection is not silent. `0x43D538` and the target
selector call `0x47467A` with sound id `2` and force mode `1` before returning
to the selection loop. The Web input path now requests the same native sound
for unreachable move cells, invalid item targets, invalid attack targets and
invalid strategy targets.

Manual item use also retains its native target grid. `0x41DBBC` initializes
target shape `1`, and `0x41CCDF/0x41CE3D` pass that value to `0x45533D` with
the same-side flag. The browser now displays the same shape-one cursor and
rejects same-side units outside that range instead of accepting any ally on
the map.

Manual unit selection is gated by the actor side byte at `0x4B2C50+slot*0x24+4`,
not by the Web view-model label `player|ally|enemy`. S00 slot 15 is an allied
scenario unit (`side='ally'`) but still follows the native left-side actor
branch (`+4 < 0x23`), so selecting it must request its native movement/attack
range. The Web selection, action-menu readiness, movement and attack-entry
guards now share this side-byte predicate. This closed the opcode-76,
multi-target-effect and status-strategy E2E failures caused by the previous
label comparison.

## Secondary click

Secondary click no longer enters the primary tile action. It follows a
cancel/close path:

1. Canceling an item, strategy, or target-selection child closes that child and
   returns to the enclosing action menu.
2. Canceling the action menu restores the saved movement origin, clears the
   selection and destination occupancy, then plays sound ID `1`.
3. Without an active action mode, a living battlefield unit under the cursor
   opens its information dialog; otherwise the selection is canceled.

Sound `1` is the terminal no-selection branch in the native target selector
`0x45533D`. A complete per-control right-click sound trace remains a separate
dynamic-validation item; the browser port does not claim that every Win32
control sends the same cancel sound.

The battlefield secondary-button frame now enters registered `0x44E1D3` with
input value `2`. Canvas first materializes the `0x454003` cursor cache into
`DAT_004B4248/+0x49`; the controller resolves the slot through `0x435884`.
A living target crosses the native `0x479795` and
`SetActiveWindow(0x4B7508)` path, with the browser information dialog as the
activation host sink. An empty cell takes the native command-state `6` branch.
The focused right-click E2E verifies that both an empty and occupied click enter
this controller path, while stale occupancy and high-marker cases remain
rejected.

## Modal resource-load barrier

Native modal creation blocks the owning window before the dialog can dispatch
battle input. The browser implements the same boundary while an asynchronous
host resource is pending: pointer move/down/up, wheel, double-click and the
captured keyboard handler are consumed until unit-info, party setup, shop,
battle item menu, strategy detail or toolbar-dialog resources are ready.
Focused E2E input during a deliberately held unit-info `HITAREA` request leaves
the selected slot, action mode and turn side unchanged. Resource-load failures
clear the pending flag before propagating, so a failed open cannot leave the
battlefield permanently input-locked.

The loaded resource-279 action menu is also modal. While its native placement
is present, Canvas battlefield pointer presses, pointer moves, wheel scrolling
and double-clicks are consumed at the host boundary. They cannot reach
`clickTile`, move the hover cursor, scroll the camera or start another move.

`0x43D538` remains the owner of movement-cell selection while the range is
visible. A click on any other occupied cell, including a unit, takes the
invalid-target branch and does not replace the selected actor. Web now uses
that state-machine rule instead of selecting the clicked actor.

## Verification

`tests/e2e/s00-load.spec.ts` checks:

- action-menu hover state;
- left pointer-down state and sound `0`;
- right-click action-menu cancellation and sound `1`;
- battlefield hover world-cell equality after wheel/edge camera movement;
- stable cursor mode over a unit;
- a unit hover updates only the native hover/NamePut state and leaves the
  committed actor selection, action mode, range mask and action menu untouched;
- action-menu return from a canceled submenu or target selection;
- movement cancellation with origin occupancy restoration;
- invalid move feedback uses native sound `2` without changing the actor cell;
- manual items reject targets outside native shape-one range;
- right-click unit information opening.
- overlap clicks select the native topmost hover unit.
- resource-modal pending input does not reach battlefield selection.
- the action menu blocks battlefield pointer input while it is open.
- an occupied movement-target cell does not switch actors.
