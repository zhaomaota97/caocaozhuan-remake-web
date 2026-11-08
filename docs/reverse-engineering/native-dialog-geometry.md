# Native dialog geometry

The Canvas modal renderer uses the original Win32 dialog resources and measured
non-client geometry. The measurement tool creates each dialog from the
resource bytes with `CreateDialogIndirectParamW`, keeps it hidden, and queries:

- `GetClientRect` for the client size;
- `GetWindowRect` for the outer window size;
- `ClientToScreen` for the exact client origin inside the outer window;
- `GetWindowRect` plus `ScreenToClient` for each child control;
- `MapDialogRect` for the original font-derived dialog base units;
- `LVM_SETIMAGELIST`, `LVM_INSERTITEMW` and `LVM_GETITEMRECT` for the native
  report-row height after installing the original small image list.

Run:

```powershell
python docs/reverse-engineering/tool-sources/measure_native_ui_templates.py `
  --exe ..\sanguozhi\Ekd5.exe `
  --source data\mappings\native-ui-templates.json
```

The original process is not launched and no window is shown. Child templates
`178`, `179`, `200`, `205`, `284`, `297`, `334` and `347` use `WS_CHILD`, so a
hidden static parent is created before instantiating them. This run measures all
32 of 32 dialog templates without falling back to dialog-unit arithmetic.

The game process is DPI-unaware. The measurement process therefore must not
call `SetProcessDPIAware`; on the 120-DPI host it otherwise inflates every
dialog by 25 percent. The live save dialog occupied a `362x229` outer window
with a `356x200` visible client capture, while the hidden DPI-unaware resource
instance measured a `372x248` outer window and `356x209` client. The width and
dialog-unit scale agree; the remaining visible-capture height difference is
retained as a host capture boundary.

`data/mappings/native-live-window-overrides.json` records dimensions whose
runtime `CreateDialogParamA` result disagrees with a DPI-unaware synthetic
`CreateDialogIndirectParamW` capture. Resource `166` is the first such entry:
the real game reports `285x340` / `279x311` / `(3,26)`, while the old synthetic
manifest remains `295x350`. `build-native-ui-parity.mjs` treats the registered
live override as authoritative and records both values instead of reporting a
false mismatch.

## Recovered geometry

Most framed dialogs use client origin `(8,31)` inside their outer window.
Resource `166` is the live-probed exception at `(3,26)`. Their frame is
therefore not symmetric:

| Resource | Dialog | Window | Client | Client origin |
| --- | --- | ---: | ---: | ---: |
| `KANKYOU` | Environment settings | `261x368` | `245x329` | `(8,31)` |
| `166` | Unit information | `285x340` | `279x311` | `(3,26)` |
| `186` | Roster overview | `597x305` | `581x266` | `(8,31)` |
| `236` | Party setup | `615x494` | `599x455` | `(8,31)` |
| `325` | Item overview | `493x353` | `477x314` | `(8,31)` |
| `333` | Treasure catalog | `319x179` | `303x140` | `(8,31)` |
| `335` | Terrain overview | `606x419` | `590x380` | `(8,31)` |
| `337/338` | Load/save progress | `372x248` | `356x209` | `(8,31)` |

Borderless popup dialogs `167`, `242`, `279`, `282` and `285` use client
origin `(3,3)`. Their canonical outer sizes are `308x224`, `261x278`,
`89x122`, `248x293` and `269x222` respectively. `345` uses `(0,0)`.

The unit-information child templates `178`, `179`, `200`, `205` and `284` each
measure `144x231` at client origin `(0,0)`. Their owning dialog is resource
`166`; it creates them as children of tab control `1029`.

Tab-control items are inserted with the exact five labels from
`0x48EC4C..0x48EC70`. `TCM_GETITEMRECT` produces a state-dependent two-row
layout: for selections 0-2 the first three tabs occupy row 2 and the last two
occupy row 0; for selections 3-4 those rows swap. `TCM_ADJUSTRECT` returns the
page rectangle `(2,38,144,231)` relative to the tab control. The live child
window rect is `[1113,336,1257,567]` while the Tab window is
`[1111,298,1261,571]`. Canvas drawing and
pointer hit-testing consume these measured rectangles instead of estimating
label widths.

Hidden-template measurement reports a 16-pixel report-row height with the
13-pixel small image list created by `0x46436D`. Controllers may override that
height at runtime: live resource-242 item rows advance 17 pixels, while the
resource-337/338 save list advances 14 pixels and fully fits ten rows in its
live client rectangle. The Canvas and transparent HTML hit surfaces consume
the live per-resource row height rather than assuming the template value.

The fixture also records `GetSysColor` values so the host uses the same control
palette as the original process rather than hard-coded Windows 95 greys:

| Role | System index | BGR value |
| --- | ---: | ---: |
| Button face | `COLOR_BTNFACE` 15 | `0xF0F0F0` |
| Button shadow | `COLOR_BTNSHADOW` 16 | `0xA0A0A0` |
| Dark shadow | `COLOR_3DDKSHADOW` 21 | `0x696969` |
| Button light | `COLOR_3DLIGHT` 22 | `0xE3E3E3` |
| Disabled text | `COLOR_GRAYTEXT` 17 | `0x6D6D6D` |

The button renderer uses a white outer highlight, button-face fill, 3D-light
inner highlight, dark-shadow inner edge and disabled text with a white
one-pixel drop shadow.

The previous renderer calculated `(window-client)/2`, which gave `(8,23)` for
framed dialogs and shifted every child control upward by eight pixels. Rendering
and pointer hit-testing now consume `nativeClientOriginPixels` from the
DPI-unaware fixture. The symmetric calculation remains only as a fallback for
templates without measured geometry.

`EnumChildWindows` is now used to match every child-window rectangle, including
the duplicate sentinel IDs `65535` and `-1` that `GetDlgItem` cannot address.
The resulting matrix measures all `382/382` controls across the `32/32` dialog
resources. Duplicate statics are matched by class, style and the
`MapDialogRect` result; an ambiguous or missing control fails the measurement
instead of silently falling back to DLU arithmetic.

The non-client colors are not inferred from classic Windows. Hidden native
instances on the captured DPI-unaware desktop render an active caption of
`#f3f3f3`, a gray `#6d6d6d` title/close glyph, an `8`-pixel black side/bottom
frame, and the existing `#f0f0f0` client/button face. Borderless modal popups
retain their `(3,3)` client origin. These values are now the shared Canvas
non-client/button baseline; the previous navy caption and four-pixel bevel were
browser substitutes.

Active and inactive captions for all 18 framed resources are now captured
through `WM_NCACTIVATE` and consumed as exact 31-pixel bitmap strips. See
`native-modal-nonclient-20261025.md`.

## Host resize synchronization

The native controls keep their logical coordinates when the host window changes;
the browser transport may change the displayed scale, so every visible HTML
hit layer must be recomputed from the current Canvas rectangle. The application
now repositions unit-info, party-setup, save, action, item and strategy surfaces
on `resize` in the next animation frame, and reapplies each native control
layout at the new scale. E2E tests resize after opening unit-info, the action
menu, strategy menu, battle item menu, party setup and the save dialog, and
require the modal/menu and every control edge to remain within one CSS pixel
of the native-scaled geometry.
