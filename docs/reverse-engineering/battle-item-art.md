# Battle item image bank

All 104 `ITEM.E5` entries are exported to
`public/assets/effects/items-map31/item-000..103.png`. Each original entry
is exactly 1,024 indexed pixels, rendered at native 32x32. Source index zero
becomes alpha zero; other indexes remain fully opaque. Each saved PNG is
decoded and compared byte-for-byte with the expected RGBA buffer by the
exporter. Index and RGBA SHA-256 values are retained in
`data/mappings/battle-item-art.json`.

These are battle-use images, distinct from Itemicon.dll inventory/treasure
icons. Native presentation `0x41C762` selects ITEM.E5 by item ID and draws
32x32. The export uses the already established Spalet entry 31 conversion
(channel order 1/2/0, high nibbles). It is explicitly map31 art, not a claim
that every scenario uses that palette or that item animation is complete.

Reproduce in the reverse workspace: `python tools/export_battle_item_art.py`.
Browser coverage decodes all images, checks dimensions and visible pixels.
Exporter RGBA checks prove palette conversion consistency, not independent
pixel equivalence to a captured native item animation.

Subsequent native wrapper evidence in `short-palette-tail.md` proves short
palette records preserve and shift the previous tail. This zero-padded PNG
bank is therefore an explicit preview assumption for tail indexes 246..255,
not a universal native palette load. A live preceding-palette capture is
still needed before claiming exact campaign colors for those indexes.

Exact resource audit now narrows this boundary for ITEM art: all 104 images
(106,496 source pixels) use indexes no higher than 173. None references
246..255. `item-palette-coverage.json` checks original ITEM index counts
against each Spalet record length; map31 has no missing used source colors.
Thus zero padding does not alter the source colors of these specific ITEM
images. It can still affect background colors and native quantization lookup,
so complete blended scene pixels are not proven independent of prior state.
Reproduce: `python tools/audit_item_palette_coverage.py` in reverse workspace.

All 58 Spalet records have now been compared at every nontransparent ITEM
index, not only checked for adequate length. They produce one identical
visible source-color profile. The existing PNG bank therefore covers ITEM
source colors across every battle palette; see `item-scene-colors.md`.
Full blended presentation still depends on scene backgrounds and lookup.

The battle item menu now publishes its Canvas bounds and HTML hit surface only
after every row's native item icon is available. A generation token cancels an
older pending menu after close or replacement, and the shared modal input
barrier prevents the hidden menu from leaking clicks into battlefield
selection. A held-icon E2E verifies `#item-menu` remains hidden and
`nativeItemMenuBounds()` remains absent until the image request completes.

The action animation now reads the original `ITEM.E5` resource directly rather
than using the preview PNG as its render source. It uses the currently loaded
native scene palette and palette lookup for the 32x32 source, then feeds the 16
target frames through `0x42FD5A` before drawing them. PNG previews remain menu
art only.

The registered `0x41C762` control function now also retains the native
five-tick wait followed by `0x47467A(0x29,1)` sound dispatch. The Canvas path
already played that event, but the native-function replay had omitted it. The
unit regression also pins all three source prepares as
`0x41E5DB -> 0x4036F9 -> 0x45137C`; the second and third prepares had been
omitted. Counts and relative order now match the live fixture: 3 source
draws, 16 readback/`0x42FD5A` blend pairs, 18 waits, 18 clipped draws and one
source sound.

The target readback no longer round-trips through RGB when indexed identity is
known. `nativeExactCanvasRegion` first consumes the exact unit/effect indices
from `nativeIndexedUnitRegion`, then validates battlefield background indices
against `nativeBattleMapIndices` and the map palette. Only unknown host pixels
fall back to palette reverse lookup, and that residual count is retained in
the animation history. The browser E2E now moves the actor to a real deployed
cell and requires every one of the 16 target frames to recover all
`1024/1024` indices with zero fallback pixels. A complete live native/Web
screen capture remains open, but the former destination-buffer identity gap is
closed for the covered S00 path.

A second browser E2E loads the native fixture's exact ITEM.E5 source, palette
and synthetic target indices into the real Canvas item adapter. All 16 frames
match the native source hash, destination hash and per-frame `0x42FD5A`
`outputHash`; every target readback is `1024/1024` map indices with zero
fallback. This verifies the actual browser blend buffer, not only the isolated
unit function.
