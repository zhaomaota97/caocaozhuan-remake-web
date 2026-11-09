# Native battle pointer and action cancellation parity

## Evidence

- `0x454003`: derives the pointer world cell from client coordinates,
  the viewport origin, and the native camera dwords `+0x04/+0x08`.
- `0x4544D3`: converts that world cell back to the viewport-local
  `+0x54/+0x55` pair and rejects cells outside the 48-pixel viewport.
- `0x454709`: owns edge bands, scroll cursor modes, camera-cell clamping,
  pending-view refresh, camera commit, and the two-tick wait.
- `0x4262A2/0x4262E3`: own clamped cursor modes and active-window application.
- `0x474E57`: returns `MA_ACTIVATEANCHOR` for the first inactive-window click
  below client Y `0x38` in runtime mode three, so activation and selection are
  separate pointer events.
- `0x429D71/0x429F30`: own render-list unit hit selection and NamePut state.
  A raw point-inside-unit test is not a cursor-mode rule.
- `0x43D538`: clears movement, attack, and strategy range state before
  `0x43DDE3` opens the action menu.
- `0x43DDE3`: captures the action origin and facing before `0x43D538`.
  Action-menu result `0xFF` clears flag `0x04`, calls `0x4350C0` with the
  saved cell, restores facing, and refreshes presentation.
- `0x442B03/0x4350C0`: clear the old occupancy, write the restored cell,
  then write occupancy for the restored position.

The cancellation tail restores the facing through `0x43FD34`: direction `1`
sets actor flag `0x08`, direction `3` clears it, and directions `0/2` leave it
untouched. Web now clears flag `0x04` before the occupancy transaction and
applies that exact mirror rule after the saved direction is written. A
state-only E2E starts from a cancelled direction-1 and direction-3 move and
verifies the restored cell, origin/moved occupancy, cleared movement bit and
the resulting mirror bit together.

## Corrected Web divergences

1. Wheel scrolling previously added an arbitrary pixel delta to
   `cameraX/cameraY`. The host now commits one native camera cell through
   `0x454B7E`; the camera remains on the native 48-pixel grid.
2. Camera changes from wheel, edge scrolling, movement, actor follow and focus
   synchronize the shared battlefield view dwords and immediately re-run the
   pointer-to-cell transaction. A stationary pointer can no longer retain a
   cell from the previous camera position. Minimap dragging is deliberately
   different: `0x460EC2` only moves the provisional `+0x38..+0x44` selection
   rectangle while the mouse is captured, and the camera is committed once by
   `0x461157` on release.
3. Edge scrolling now calls the registered `0x454709` port. While the pointer
   remains in an active edge band, the host repeats its two-tick transaction
   on a 100 ms browser timer. Leaving the battlefield or the edge stops it.
4. The Web host no longer invents cursor mode `1` from an `overUnit` boolean.
   Unit hover and NamePut are state selected by `0x429D71`; cursor mode is left
   to native cursor/edge transactions. Status-class-3 actors are excluded from
   the hover render list.
5. Submenus and target selection cancel back to the action menu, matching the
   enclosing `0x43DDE3` action loop. Only cancellation of the action menu sends
   result `0xFF` and restores the action origin.
6. After movement completes, the Web session clears the movement and attack
   layers before exposing the action menu. It no longer calls the initial
   range-selection renderer a second time after movement.
7. Action-origin restore clears the destination occupancy and restores the
   original cell, direction, and occupancy. Selecting another actor or
   executing a real action commits the moved position instead.
8. Unit draw and hover order previously came directly from the scenario view
   array. Web now keeps a persistent 128-slot `0x49CF68` table, allocates the
   first free slot to each active unit and releases it on activity exit. It
   applies native active filtering through `0x427E77`, depth sorting through
   `0x427C37`, and consumes the same ordered list for drawing and the backwards
   `0x429D71` hit scan. An overlapping 48x64 S00 regression proves render-index
   stability and that the nearer actor wins when scenario order is reversed.
9. AI movement previews now carry view `+0x64/+0x68` through `0x4539DC` into
   the renderer. The mode-0 `0x441488` path writes `+0x68=1`, so `0x45218F`
   selects the native `0x5A` movement hatch. The previous host assumed the
   class-7/status-byte-5 `+0x64=1` branch and painted that preview with `0x3C`.
   This also restores the retained `0x4B4250+0x6E` value expected at the S45
   command-109 boundary.
10. Browser resize no longer means “redraw only.” The last known screen-space
    pointer is replayed through the native client transform after the new
    geometry settles. If it still targets the Canvas, hover and cursor state
    are recalculated without waiting for a synthetic pointer-move; if layout
    moved the Canvas away from the pointer, hover is cleared instead of keeping
    a stale cell.
11. Scene/display palette replacement now invalidates indexed unit-action
    sprite caches, including the terrain-clipped derivative caches. Unit 146
    action 4 frame 9 is pinned against its native source buffer after a palette
    swap with `572/572` opaque pixels exact.
12. Action 8 regression coverage now distinguishes the global native trace
    `blitIndex` from the per-action `callIndex`. Local ordinal `0` selects the
    mirrored frame-4 first pass; replay of unit 484 at `(576,440)` matches its
    complete opaque source buffer.
13. Unit 146 action 5 now pins the actual attack-bank draw at `(424,432)`.
    All 784 non-zero source-buffer pixels match after a palette-cache swap,
    covering UTC bank selection, mirroring, masking and indexed color
    conversion in the production renderer.
14. Deferred `0x429F30` cursor-mode reapplication now carries a monotonic
    pointer generation. If a unit-hover frame schedules mode `1` and a newer
    empty-cell frame schedules mode `0` before the same RAF flush, only the
    newer callback may apply. The focused scheduler E2E queues both callbacks
    and requires the final applied mode sequence `[0]`. Every explicit
    `setNativeCursorMode` write also advances the generation, so opening a
    modal or leaving the battlefield invalidates an older hover reapply as
    well. The same E2E interleaves a direct mode-0 write with stale mode-1
    callbacks and accepts only the two explicit mode-0 writes.

## Explicit boundaries

- Hover and draw now use the session's real 128-record native effect table for
  the fields consumed by `0x427E77/0x427C37/0x429D71`. Actors first bind to an
  existing active `0x1000 | unitId` record rather than creating a duplicate;
  only missing records use an inactive slot. Active non-unit records remain in
  that table and are never overwritten. Their `0x428EB0` source/render binding
  and animation-driven fields still originate from an incomplete host adapter
  rather than a full byte-for-byte native lifecycle. Such records are no longer
  silently discarded: `nativeUnsupportedEffectRecords()` reports their table
  index, identity, x and y for diagnostics and E2E coverage.
- Mouse, timer, active-window, cursor-handle, and drawing calls are host
  adapters. Native ordering and constants are retained by the registered
  functions above.
- `0x429F30` remains registered and unit-tested. The battle host does not
  substitute its `selectedIndex !== previousIndex` result with a raw unit hit.

## Regressions

- `tests/e2e/s00-load.spec.ts`: pointer world-cell equality after wheel and
  edge camera movement, resize without a pointer-move event, stable arrow
  cursor over units, action-menu return from
  submenus, movement cancellation with occupancy restoration, and a controlled
  active non-unit record that remains in the shared `0x49CF68` table while an
  actor is allocated a different inactive slot.
- `tests/e2e/s00-load.spec.ts`: the range-surface regression requires AI
  previews to use `+0x64=0/+0x68=1`, while the ordinary manual selection uses
  `+0x64=0/+0x68=1` for normal actors or `+0x64=1/+0x68=0` for the class-7
  status-byte-5 branch. The normal move, AI move, strategy and cancel paths all
  pass together.
- `tests/unit/battle-edge-scroll.test.ts`: edge direction, click-speed
  multiplier, refresh order, and camera clamps.
- `tests/unit/battle-window-procedures.test.ts`: the `WM_MOUSEACTIVATE`
  `0x38` boundary and `MA_ACTIVATEANCHOR` result.
- `tests/e2e/s00-load.spec.ts`: a blurred battle window consumes the first
  field click, delivers the second, and still delivers a click in the toolbar
  band while inactive.
- `tests/unit/battle-action-state.test.ts`: action-menu cancel path and native
  range cleanup.
