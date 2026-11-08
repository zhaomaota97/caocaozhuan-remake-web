# Native UI drawing wrappers

Several high-frequency dialog drawing entries are thin system-color wrappers:

| Address | Native color inputs |
| --- | --- |
| `0x47128B` | `GetSysColor(15)` background |
| `0x47158B` | `GetSysColor(8)` foreground, `15` background |
| `0x471981` | `GetSysColor(8)` foreground, `15` background, extra state |
| `0x471FDE` | `GetSysColor(15)` panel |

The port preserves each color lookup and argument ordering. The host supplies
the actual GDI/Canvas drawing sink; it does not choose colors or substitute
default system values.

`0x47252B` temporarily reparents surface `21`, selects it, sets render mode
`7`, draws at `(0,0)`, then restores the main-window parent and surface `0`.
The temporary-parent refresh retains that cleanup order and is covered by a
call-order test.

Push-button painting follows the `0x4719B4` state split: pressed state comes
from `BM_GETSTATE` bit `4`, there is no separate hot-face fill, and both the
outer and inner highlight/shadow bevels invert while content moves by one
pixel. Disabled text uses the native gray-text system role.

`0x4719B4` is also registered for button content-rectangle and text-flag
resolution. Canvas uses its `0x25` center/vertical-center/single-line flags,
pressed content offset and enabled text state directly for action-dialog
buttons. Left/right/center text placement is now derived from the returned
`DT_CENTER`/`DT_RIGHT` bits instead of being fixed to the center.

`0x4710C8` is registered as the themed control-background wrapper. It retains
root-window traversal, the two one-time class initializers, the button-face
color branch and the opaque non-face fallback. `0x4714E4` retains the 256-byte
window-text read and forces system gray text plus shadow when the control is
disabled.

`0x47109E` supplies the native `GetSysColor(15)` button-face wrapper over
`0x4710C8`. `0x462A0C` is registered on top of it and always reads the target
window from stored object dword `+0x08`, passes flag `1`, and supplies null
rectangle/origin pointers exactly as the original caller.

`0x4613F3` initializes the progress-text control fields used by equipment and
experience bars: value/maximum/flags at `+0/+4/+8`, text flags at `+0x0C`,
and the native defaults `0x80`, `0x02FF00FF`, `0`, `0x02FFFF00` at
`+0x10/+0x14/+0x18/+0x1C`.

`0x471411` now preserves the nine-point font calculation from device
resolution, font select/restore/delete order, optional `COLOR_GRAYTEXT`
shadow color and the returned horizontal text extent used by button layout.

`0x47130C` now owns the transparent background mode, saved text color, shifted
one-pixel shadow draw and foreground restoration. The browser host only
executes the final `DrawTextExA`-equivalent call.

`0x4712B1` now resets the drawing clip region when the underlying
`0x4710C8` background pass reports success, preserving the native cleanup
boundary after themed control painting.

`0x4715BA` now dispatches `BUTTON` directly to the button painter and handles
`STATIC` styles in their original order. It preserves the special styles
`7/8/9/0x12`, icon styles `3/4/5/6/0xE/0xF`, left/center/right text flags and
the legacy shadow-color branch before resetting the clip region.

`0x472000` is the owner-draw tab-item callback, not a ComboBox painter. Its
`CtlType == 0x65` guard is `ODT_TAB`; it reads labels with `TCM_GETITEMA` and
item geometry with `TCM_GETITEMRECT`. The port registers it as
`nativePaintOwnerDrawTabItem` and preserves the background fallback,
minimum 16-pixel line height, centered item rectangle, selected-item flags
`0x26`, icon placement and legacy shadow-color branch. The icon branch is
selected by `TCITEM.iImage >= 0`, not by the row index. GDI icon and text sinks
remain host-owned.

The KANKYOU Dialog Pattern control `1488` is a standard `CBS_DROPDOWNLIST`
(`CBS_OWNERDRAWFIXED` is absent), so it must not invoke `0x472000`. Its closed
face is host-drawn from the live `settings-normal.png` capture: `#a0a0a0`
outer border, `#696969` inner dark bevel, `#e3e3e3` light bevel, white field,
`#f0f0f0` drop button and a left-aligned text inset. The native popup below it
remains the separately captured `ComboLBox` state with 12-pixel rows and the
hover-only `#0078d4` fill.
