# Native dialog geometry

The Canvas modal renderer uses the original Win32 dialog resources and measured
non-client geometry. The measurement tool creates each dialog from the
resource bytes with `CreateDialogIndirectParamW`, keeps it hidden, and queries:

- `GetClientRect` for the client size;
- `GetWindowRect` for the outer window size;
- `ClientToScreen` for the exact client origin inside the outer window;
- `GetWindowRect` plus `ScreenToClient` for each child control;
- `MapDialogRect` for the original font-derived dialog base units.

Run:

```powershell
python docs/reverse-engineering/tool-sources/measure_native_ui_templates.py `
  --exe ..\sanguozhi\Ekd5.exe `
  --source data\mappings\native-ui-templates.json
```

The original process is not launched and no window is shown. This run measured
24 of 32 templates. The eight failures are child dialog templates `178`, `179`,
`200`, `205`, `284`, `297`, `334` and `347`, which require their owning dialog
and remain explicit measurement boundaries.

The game process is DPI-unaware. The measurement process therefore must not
call `SetProcessDPIAware`; on the 120-DPI host it otherwise inflates every
dialog by 25 percent. The live save dialog occupied a `362x229` outer window
with a `356x200` visible client capture, while the hidden DPI-unaware resource
instance measured a `372x248` outer window and `356x209` client. The width and
dialog-unit scale agree; the remaining visible-capture height difference is
retained as a host capture boundary.

## Recovered geometry

Framed dialogs use client origin `(8,31)` inside their outer window. Their
frame is therefore not symmetric:

| Resource | Dialog | Window | Client | Client origin |
| --- | --- | ---: | ---: | ---: |
| `KANKYOU` | Environment settings | `261x368` | `245x329` | `(8,31)` |
| `166` | Unit information | `295x350` | `279x311` | `(8,31)` |
| `186` | Roster overview | `597x305` | `581x266` | `(8,31)` |
| `236` | Party setup | `615x494` | `599x455` | `(8,31)` |
| `325` | Item overview | `493x353` | `477x314` | `(8,31)` |
| `333` | Treasure catalog | `319x179` | `303x140` | `(8,31)` |
| `335` | Terrain overview | `606x419` | `590x380` | `(8,31)` |
| `337/338` | Load/save progress | `372x248` | `356x209` | `(8,31)` |

Borderless popup dialogs `167`, `242`, `279`, `282` and `285` use client
origin `(3,3)`. Their canonical outer sizes are `308x224`, `261x278`,
`89x122`, `248x293` and `269x222` respectively. `345` uses `(0,0)`.

The previous renderer calculated `(window-client)/2`, which gave `(8,23)` for
framed dialogs and shifted every child control upward by eight pixels. Rendering
and pointer hit-testing now consume `nativeClientOriginPixels` from the
DPI-unaware fixture. The symmetric calculation remains only as a fallback for
templates without measured geometry.
