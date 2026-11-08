# Native NamePut unit-name tooltip

The hover label is not a terrain tooltip or a per-cell pointer hint. The
original update loop
reaches `0x429D71` once per battle frame and first clears the label pointer at
`0x4A1108` and actor index at `0x498078`.

`0x427E77` builds the active render list from records whose `+0x28` status has
both `0x8000` and `0x0001`. `0x427C37` orders that list for draw depth.
`0x429D71` then walks the list backwards, which tests the last rendered unit
first. It reads the screen origin from the render object's `+0x1E/+0x20`,
rejects type `0x3000`, and accepts a pointer inside the inclusive 48x64
rectangle. Only after that hit does it resolve the actor's render-object index
through `0x42896A`, select the actor name through `0x426923`, and store that
index for NamePut. `0x426923` resolves identity type `0x1000`, then uses
`0x40BE60` and `0x407757` to strip the numeric prefix from the character name.
Hovering an empty map cell therefore does not display a name.
The independent white battlefield cursor still appears on every valid cell;
only the unit name is gated by the `0x429D71` render-object hit.

A unit hit does not itself select cursor mode `0x01`. `0x429F30` has separate
selection/common-record gates for that mode, and the raw `overUnit` shortcut
used by the browser was removed. Battlefield cursor modes now come from the
registered edge transaction and cursor table only. Status-class-3 actors are
excluded from the hover render list, matching their absent occupancy state.

The browser renderer currently exposes its render-order array directly to
`0x429D71`; the native render-object lookup and depth list remain represented
as host-adapter inputs. Active records use the recovered `0x8001` status bit
and the current 48x48 tile origin, giving the native 48x64 hit rectangle. The
selection output is the render-index sentinel `0xFFFF`, not a terrain-id
sentinel, and NamePut draws the hovered unit's formatted name.

The 2026-11-08 source audit corrected three boundary details. Membership in the
active list belongs exclusively to the preceding `0x427E77` pass; `0x429D71`
itself does not re-test `0x8001`. Its `+0x1E/+0x20` coordinates and pointer are
interpreted as signed 16-bit values, with the inclusive right edge formed by a
signed 16-bit addition of `0x30`. The native invalid-coordinate test is the
pair `0xFFFF/0xFFFF`; one `0xFFFF` component is the signed coordinate `-1`, not
an invalid record by itself. `tests/unit/name-tooltip.test.ts` pins all three
rules alongside the backwards active-list walk and inclusive 48x64 bounds.

The `0x426923` call also owns the `DAT_004A1108` pointer consumed by
`0x429F30`. For identity type `0x1000`, `0x407757` writes the name cache at
character `+0x37` and returns `character_record + 0x37`; for every other
identity, `0x42AAD0(0x004A1100)` returns `0x004A1104`. Web previously passed
the character record base or `0x004A1100`, and avoided the formatter side
effect. The campaign hover path now invokes the registered `0x426923` port
against live character memory, which both writes the native cache and returns
the exact pointer. The slot-2 `0x1014` E2E poisons `+0x37..+0x47`, hovers the
real object and requires marker pointer `0x004A213F`, a native terminator, and
the same decoded name as the live formatter. The generic-object return is
pinned to `0x004A1104`. Evidence:
`analysis/native-campaign-hover-resource-pointer-validation.json`.

The battle hover path had independently collapsed the same pointer to
`unit ? 1 : 0`. It now uses the identical `0x426923` helper. The S00 real
battle hover test requires character 0 pointer `0x004A1B9F`; empty-cell hover
still clears the pointer to zero. Character IDs at or above `0x200` remain an
explicit unsupported pointer boundary because native `0x40BE60` returns null.

The battle path previously skipped the complete `0x429F30` call whenever the
common word at `0x4B0772` was zero. Native `0x429908` always calls
`0x429D71 -> 0x429F30`; the gate is consumed inside `0x429F30` by
`0x42C88D` and `0x460936`. Web now calls the refresh function every hover
frame. A live S00 test clears the gate and requires the existing NamePut to
hide, then restores it and requires the tooltip to return.

`0x429D71` writes `DAT_00498078` from `0x42896A`, whose result is an index in
the `0x49CF68` render table. It is not the scenario unit slot. That single
global is subsequently consumed by both `0x429F30` and `0x4299BD`; the browser
therefore keeps the actor slot only as a host lookup key and shares the render
index across hover, NamePut and commit state. The `0x429908` loop clears this
shared index on every iteration, including the commit view, before scanning
hits. `tests/unit/effect-selection-loop.test.ts` exercises slot 7 with render
index 42, requires `0x4299BD` to consume that hit (`errorState 0 -> -1`), and
verifies that a miss clears the commit view instead of reusing the prior index.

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

The `0x49CF68` active list used by hover is now the session's real native effect
table. Units first bind to an existing active `0x1000 | unitId` record, then
fall back to a stable inactive slot only when no record exists. Actor slots are
released on activity exit, and all 128 records remain available for native
filtering. Active non-unit records remain in the same list and cannot be
overwritten by actor allocation.
`0x427E77` filters status word `0x8001`, and `0x427C37` selects draw order
before `0x429D71` scans backwards. The remaining boundary is the non-unit
`0x428EB0` source/render binding and animation-driven fields, not table
membership or hover ordering.
The native `0x497FB0` pointer object is likewise represented by host adapter
coordinates. Glyph masks no longer depend on Canvas font rendering:
`data/mappings/native-gdi-glyphs.json` captures the exact `0x47CB16` GDI
raster path described in `native-battle-shell-ui.md`. The remaining boundary
is therefore non-unit render-object source/animation state, not table
membership, hover list ordering, hit selection or the character/generic name
pointer lifecycle.

## Cached hover cells

`0x453EE3` and `0x454003` are now full native hover-cell queries. Both keep the
global two-byte cache, initialize it once through `0x45F710`, register the
empty `0x453FFE/0x45418A` callbacks through `0x481100`, and use `0x43B420`
coordinate-pair equality before copying.

- `0x453EE3` derives the cell by dividing the pointer delta from the view
  origin by 48 and returns `FF/FF` outside the view.
- `0x454003` additionally applies the viewport camera offsets, checks
  `GetClientRect` and `GetActiveWindow`, and on a changed cell calls
  `0x45461C -> 0x4544D3` between the native begin/end drawing pair.

`tests/unit/thunks.test.ts` verifies both cache initialization paths, direct
and camera-relative cell calculations, and the `0x4544D3` redraw order.
