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

## Recovered geometry

Framed dialogs use client origin `(9,38)` inside their outer window. Their
frame is therefore not symmetric:

| Resource | Dialog | Window | Client | Client origin |
| --- | --- | ---: | ---: | ---: |
| `KANKYOU` | Environment settings | `344x458` | `326x411` | `(9,38)` |
| `166` | Unit information | `390x435` | `372x388` | `(9,38)` |
| `186` | Roster overview | `792x379` | `774x332` | `(9,38)` |
| `236` | Party setup | `816x615` | `798x568` | `(9,38)` |
| `325` | Item overview | `654x439` | `636x392` | `(9,38)` |
| `333` | Treasure catalog | `422x221` | `404x174` | `(9,38)` |
| `335` | Terrain overview | `804x521` | `786x474` | `(9,38)` |
| `337/338` | Load/save progress | `492x308` | `474x261` | `(9,38)` |

Borderless popup dialogs `167`, `242`, `279`, `282` and `285` use client
origin `(3,3)`. `345` uses `(0,0)`.

The previous renderer calculated `(window-client)/2`, which gave `(9,23)` for
framed dialogs and shifted every child control upward by 15 pixels. Rendering
and pointer hit-testing now consume `nativeClientOriginPixels` from the measured
fixture. The symmetric calculation remains only as a fallback for templates
without measured geometry.
