# Native APPMENU dynamic-state capture (2026-10-25)

## Scope

This capture covers the dynamic face colors of the shipped `APPMENU` menu
resource. It does not use the old static menu screenshots as a state oracle.

The probe source is `tools/capture-native-menu-states.py`. It loads
`Ekd5.exe`, loads the real `APPMENU` resource with `LoadMenuW`, attaches that
menu to a Win32 window, and captures the resource rows while Windows owns
menu tracking. The raw captures are in
`native-live-ui-states-20261025/`.

## Observed states

| Native state | Capture | Result |
| --- | --- | --- |
| Closed/ordinary root | `appmenu-root-{0,1,2}-normal.png` | ordinary menu-bar face; no blue fill |
| Open/focused root | `appmenu-root-{0,1,2}-focused.png` | interior face `#f3f3f3`; black text |
| Popup item hovered | `appmenu-{0,1,2}-1.png` | hovered row face `#f0f0f0`; black text |
| Popup item pressed | `appmenu-{0,1,2}-2.png` | pressed row face `#f0f0f0`; no separate pressed color |

The popup capture includes non-menu pixels around the native tracked popup
because the temporary probe window has no gameplay surface beneath it. Only
the native row interior is used as the color oracle. There is no
`#35b4fd` accent bar or `#000080` selection fill in any captured popup row.

## Web alignment

`src/styles.css` now uses the captured faces:

- open root: `#f3f3f3`;
- popup hover and pointer-down: `#f0f0f0`;
- popup disabled text: `#a0a0a0`.

The APPMENU E2E assertions in `tests/e2e/s00-load.spec.ts` check the computed
styles for open/hover/pressed popup rows rather than accepting the previous
blue browser-menu substitute.

## Boundary

This proves the Win32 menu-item face colors for the shipped resource. Checked
items are not a missing capture state: all captured rows use states `0/1/3`,
the only discovered check-mutating function `0x475CEA` clears with
`MF_BYPOSITION`, and the executable contains no `SetMenuItemInfo`, `ModifyMenu`
or `CheckMenuRadioItem` path. Checked visuals are unreachable in the shipped
menu. Command enablement transitions and the side effect of every command still
remain covered by controller/port tests and the boundaries in
`ui-dynamic-state-audit.md`.
