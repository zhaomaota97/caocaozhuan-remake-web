# Native modal non-client states (2026-10-25)

## Probe

`tools/capture-native-modal-nonclient.py` loads every framed dialog template
from `native-ui-templates.json` using `CreateDialogIndirectParamW`. Each window
is positioned at `(-30000,-30000)` with `SWP_NOACTIVATE`, shown only in the
offscreen desktop, and captured with `PrintWindow`. No foreground activation,
cursor movement or real mouse input is used.

For every resource, `WM_NCACTIVATE(TRUE/FALSE)` drives the native non-client
paint before capture. Eighteen framed resources produce 36 captures:

- `native-live-ui-states-20261025/modal-nonclient/resource-<id>-active.png`
- `native-live-ui-states-20261025/modal-nonclient/resource-<id>-inactive.png`
- `modal-nonclient/manifest.json`

The client origin remains `(8,31)` for these resources. The active and inactive
captions retain the same `#f3f3f3` face and black frame, while the title and
close glyph switch to the native inactive grayscale rendering specified by
Windows.

## Web alignment

`tools/export-native-modal-captions.py` exports the complete 31-pixel caption
strip for each resource/state. Canvas preloads these 36 images and selects the
strip by exact `width x height : title` identity. This avoids substituting a
browser UI font or approximating the DWM close glyph.

The renderer tracks its native dialog draw stack. Only the topmost visible
dialog receives the active caption; lower framed dialogs receive the inactive
strip. The small-map viewport is a separate persistent child surface rather
than a modal that deactivates a framed dialog in the captured flows. Browser
window blur also switches every caption to inactive and focus restores the
topmost active state.

S01 hashes the complete Unit Info caption strip against both exported native
states: `630e8e...36b` active and `6a5717...c1f` inactive.

## Runtime client-face sample

The hidden-resource captures are geometry and non-client evidence, not a
universal client-face oracle. A live command `WM_COMMAND(0x9C89)` run at
`analysis/live-startup-20261027-012952` opened resource 348 in the actual game.
`window-35-2.png` is the resulting 299x107 client surface. The pixel at
`(250,70)` is white, while the hidden `resource-348-active.png` reports
`#f0f0f0` at the corresponding framed-dialog coordinate. The Web app-menu
regression now uses the live runtime pixel and keeps the hidden capture for
caption/frame geometry only.

## Close-button pressed-state closure

The later isolated-desktop probe captured a real pointer-down over the
resource-166 close button. The face remains `#f3f3f3`, pressed changes stay
inside the 31-pixel caption strip, and the close-glyph minimum changes from
`29` to `157` without a red fill. Canvas paints the active caption at 40%
opacity while pressed, restores it on pointer leave, and commits the close
only when released over the button.

Evidence:

- `docs/reverse-engineering/native-live-ui-states-20261025/modal-nonclient/resource-166-close-pressed.png`
- `docs/reverse-engineering/native-live-ui-states-20261025/modal-nonclient/resource-166-close-pressed-screen.png`
- `tools/verify-native-modal-pressed.py`
- `npm run verify:modal-pressed`

Synthetic `WM_NCLBUTTONDOWN` remains invalid because it does not reproduce
the DWM painted pixels; the closure uses the real pointer-down capture.
