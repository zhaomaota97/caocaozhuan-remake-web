# Native NamePut terrain tooltip

The terrain tooltip is not a per-cell pointer hint. The original update loop
reaches `0x429D71` once per battle frame and first clears the label pointer at
`0x4A1108` and actor index at `0x498078`.

`0x427E77` builds the active render list from records whose `+0x28` status has
both `0x8000` and `0x0001`. `0x427C37` orders that list for draw depth.
`0x429D71` then walks the list backwards, which tests the last rendered unit
first. It reads the screen origin from the render object's `+0x1E/+0x20`,
rejects type `0x3000`, and accepts a pointer inside the inclusive 48x64
rectangle. Only after that hit does it resolve the actor's terrain identity
through `0x42896A`, select the terrain label through `0x426923`, and store the
actor index for NamePut. Hovering an empty map cell therefore does not display
a terrain label.

The browser renderer currently exposes its render-order array directly to
`0x429D71`; the native render-object lookup and depth list remain represented
as host-adapter inputs. Active records use the recovered `0x8001` status bit
and the current 48x48 tile origin, giving the native 48x64 hit rectangle.

`0x460936` positions NamePut after selection:

- `lstrlenA` supplies the GBK byte length.
- `0x460BCB` computes width as `length * 8 + 0x10`; height is `0x14`.
- The client rectangle rejects a zero-length label, inactive input state,
  `y < 0x28`, or a point outside the client.
- The window flips left by `width + 0x28` when
  `clientWidth - width - 0x20 <= x`.
- The vertical anchor becomes `0x48` when `y - 0x20 < 0x28`.
- The visible child origin is `(x + 0x20, y - 0x20)`.
- `0x460C6C` fills the complete NamePut surface with palette index `0x12`.
- Text starts at the native `(1,2)` character cell, i.e. `(8,2)` pixels.

The port keeps these calculations in `0x00429D71`, `0x00460936`, and
`0x00460B9E`. Canvas supplies only pointer coordinates, render positions,
palette lookup, glyph rasterization and window painting. Unit and browser
regressions assert the hit rectangle, backwards selection, byte-length sizing,
top clamp, hide conditions, and live hover state.

## Remaining boundary

The native `0x497FB0` pointer object and `0x49CF68` render objects are not yet
materialized byte-for-byte in the browser. The host currently supplies the
same logical fields (`+0x1E/+0x20`, type, terrain and draw order) from its
presentation records. GDI glyph rasterization also remains the existing host
font boundary. These are recorded as partial rather than claimed complete.
