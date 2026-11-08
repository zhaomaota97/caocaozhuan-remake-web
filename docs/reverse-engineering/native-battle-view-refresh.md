# Native battle view refresh

The pending battle-view refresh chain is ported in
`src/native/functions/battleView.ts`:

| Address | Behavior |
| --- | --- |
| `0x453E97` | read pending dword at view `+0x50` (existing record getter) |
| `0x453E81` | write pending dword at view `+0x50` (existing record setter) |
| `0x453B48` | draw using view bytes `+0x44..+0x47` |
| `0x453B13` | draw the full view using width/height divided by `0x30` |
| `0x4036F9` | camera-offset map tile selection and `48x48` viewport blit |
| `0x47BF83` | mouse-wheel pending refresh, viewport clamping and camera commit |
| `0x453E32` | pending transaction wrapper |

`0x453E32` checks the pending flag first, begins the native drawing scope,
clears the flag, clears the battlefield with mode `0`, draws the byte-defined
view rectangle and ends the scope. A false pending flag causes no host calls.

`0x45218F` uses `0x453B6D` as an incremental-refresh exclusion, not as a
visibility test for a complete repaint. When `+0x50` is nonzero,
`0x453B6D` identifies cells already inside the pending rectangle so the
full-surface branch skips them; cells outside that rectangle are recomposed
and receive marker/HUD layers. The Web renderer builds a fresh complete
surface, so it must reproduce the retained cells as well. Filtering the hover
cursor with `0x453B6D` erased the native `0x1EC0` 48x48 cell marker whenever
the target detail rectangle was pending or `+0x50` was zero. Full-frame
captures now require the pre-dark target region to match exactly, in addition
to the `0x450036` panel and animation frames.

The host boundary receives only the final battlefield draw sink and drawing
scope callbacks. It does not choose the view rectangle or pending state.

`0x43FCC9` is also ported. For active records (`status byte +0x0C == 2`) it
reads unit bytes `+0x06/+0x07`, subtracts the signed view cell origins from
`0x451A93/0x451AA4` divided by `0x30`, and requests a one-cell refresh through
the same draw sink. Other record states cause no host call.

`0x4036F9` reads the same camera origins, selects map-bank offset
`(x + cameraX/0x30 + (y + cameraY/0x30) * width) * 0x900`, and blits the
resulting `48x48` tile to `(x*0x30, y*0x30+0x38)` between the native drawing
scope callbacks.

`0x47BF83` forwards the wheel message first, flushes a pending view when
needed, applies the low/high wheel deltas to view fields `+0x14/+0x18`, clamps
the client origin at `+0x04/+0x08`, commits the camera in whole `0x30` cells
and finally invalidates/updates the whole window.
