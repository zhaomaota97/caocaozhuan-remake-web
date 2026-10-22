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

Win32 window enumeration, capture, cursors, GDI drawing, process window styles
and allocation remain host sinks. The browser host does not decide which
window owns a child or which message falls through to `DefDlgProc`; those
decisions remain in the native functions.

Two adjacent boundaries remain explicit:

- `0x46EDBA` list-view selection handling is not yet connected to this owner
  chain.
- Browser dialogs currently use independent overlays for several resources;
  they do not yet expose the full native child-window hierarchy.
