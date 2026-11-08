# Native modal menu owner windows

The dialog owner chain following the numeric-menu controller is ported in
`src/native/functions/menuOwner.ts`. These functions bind a modal menu to the
native parent window relation and preserve the child-controller list rather
than flattening every popup into independent browser elements.

| Address | State transition |
| --- | --- |
| `0x46E7E6` | accept only `RCANCEL_DLG_OWNER` records |
| `0x46E523` | select an existing top-level owner or enumerate thread windows |
| `0x46E5FF` | append visible, unowned child windows to the owner chain |
| `0x46E70C` | enable the window, bind the native subclass and clear/set `+0x14` |
| `0x46E749` | conditionally disable the window and restore the old WndProc |
| `0x46E77E` | recursively destroy children, release the child allocation and clear `+0x10` |
| `0x46E377` / `0x473110` | vtable/base destruction and optional owner release |
| `0x46E982` | re-enable the parent, activate the owner and restore cursor `0x7F00` |
| `0x46E9DB` | destroy the child chain before `0x46D207` controller release |
| `0x46E9F9` | require an existing window and modal menu controller |
| `0x46E3C8` | preserve child-message, WM_NCACTIVATE and base-procedure routing |
| `0x46E81F` | preserve drag capture offsets and the right-button close command |
| `0x46EA3D` / `0x46EB1A` | forward to the nested modal before the base procedure |
| `0x46EA8E` / `0x46EB6B` | initialize nested modal control `0x521` |
| `0x46EACC` | draw the owner background before nested dialog painting |

The state tests cover recursive destruction order, subclass binding/removal,
the `0x80000000` child-window style bit, owner-chain allocation, owned and
top-level parent selection, the right-button message branch, capture-relative
dragging and nested-modal message order.

The adjacent result-dialog chain is also registered in
`src/native/functions/modalDialog.ts`:

- `0x46EDBA` switches the two result panels and keeps the `0x746AD` bold-state
  update before either window is hidden.
- `0x46EE76` opens result resource `0x14F`.
- `0x46EE94` forwards nested modal messages before the base procedure.
- `0x46F2E7` ends the dialog with the low word of `WM_COMMAND`.
- `0x46F982` stores the nested-controller fields at `+0x0C/+0x10/+0x14` before
  opening the requested resource.
- `0x46F9BA` restores owner activation, applies the cursor-half/MulDiv
  positioning rule and clamps before `SetWindowPos(...,0x0D)`.
- `0x46F034` initializes item selection and opens resource `0x149`.
- `0x475967` reads the previous menu, loads and installs `APPMENU`, redraws
  the menu bar, then destroys the previous menu.
- `0x475CEA` clears menu checks from position zero through `count - 1` with
  `MF_BYPOSITION (0x400)`.
- `0x46F0AC` preserves image-list, selection-result and base-dispatch branches.
- `0x46EBC7` dispatches both nested result owners and maps list notification
  `-0x227` through message `0x130B` into the result-panel switch.
- `0x46EC96` centers the dual-panel dialog, initializes controls
  `0x402/0x403/0x405`, binds the list subclass and selects the first panel.
- `0x40BF82` selects item-description record blocks through the existing
  `0x40BF56` message-copy implementation.
- `0x40B78D/40B7BC` query ImageList dimensions, while
  `0x46337D/4633CF/46341D` preserve image-list selection, refresh and the
  two-step `MoveToXY` order.
- `0x46436D` creates a one-pixel-wide ImageList using the native nine-point
  device-height calculation plus one, sends `LVM_SETIMAGELIST(1)`, and
  releases the device context last.
- `0x46FA85` now reads the selected effect id from controller byte `+0x2024`,
  initializes the item image controller, effect label, effect byte and message
  block, then invokes HitArea, EffArea and final layout in native order.
- `0x46FC40/46FD6F` select `HITAREA.E5` entry `+0x0C` (fallback `0x10`) and
  `EFFAREA.E5` entry `+0x0D` (fallback `1`) through the existing E5 reader,
  then preserve surface `11`, draw mode `7`, blit and surface `0` order.
- `0x46FE96` centres controls `0x527/0x528` from their parent-client
  rectangles and the loaded image dimensions, then parents and shows both
  area windows.
- `0x4643DF` preserves list row-height expansion and `0x4623A6` preserves
  parent/work-area centering.
- `0x46EEE5` initializes the embedded list control and expands/resizes the
  owner dialog before centering it.
- `0x472281` configures the two result columns with messages `0x132B`,
  `0x1303` and `0x1307`, applies `0x1328`, then resizes both header controls
  from dialog base units.
- `0x46F161` preserves result-list subclass binding, native column control
  order, `0x130C` update, the existing `0x463D83` toolbar bitmap update,
  nested modal initialization, close-menu disable and final centering.

Win32 window enumeration, capture, cursors, GDI drawing, process window styles
and allocation remain host sinks. The browser host does not decide which
window owns a child or which message falls through to `DefDlgProc`; those
decisions remain in the native functions.

Two adjacent boundaries remain explicit:

- The ListView/toolbar shims and indexed surface blits remain host sinks, and
  the item-detail controller is not yet wired into the browser overlay.
- Browser dialogs currently use independent overlays for several resources;
  they do not yet expose the full native child-window hierarchy.
