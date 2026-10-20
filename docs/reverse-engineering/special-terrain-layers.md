# Terrain 13 actor composition

Original `0x45137C` terrain13 path was executed for tile sizes 48/64,
directions 0..3 and phase parity 0/1: all 16 two-layer cases match. Only
terrain query, shared-buffer accessor and final drawing are controlled.
Actual MARK bytes, mask/copy and native horizontal mirror functions run.
Direction comes from actor +0x0F; phase comes from battle-state +5.

The first layer is the actor tile clipped by a direction/phase mask. The
second is an original 48x48 MARK overlay, centered at offset (0,0) for 48px
actors and (8,8) for 64px actors. Both calls use indexed draw mode 4. Direction
1 mirrors the mask and overlay horizontally; direction 3 uses the same source
resources without mirroring. Actual selected offsets, draw order, coordinates
and every output pixel are retained in `native-special-terrain-draw.json`.
Readable per-case data is `data/mappings/special-terrain-layers.json`.

Web `nativeSpecialTerrainLayers` reproduces both draw layers. This is not
yet integrated into the live movement/attack renderer. Scene palette handling,
actual actor-coordinate terrain queries and transparent scene compositing are
separate evidence boundaries. No native UI or sound was started.

Reproduce: `python tools/verify_special_terrain_draw_native.py` in reverse
workspace. This supersedes the unrecovered terrain13 branch noted in the
ordinary terrain clipping report, but not the live integration gap.

Live idle Web rendering now selects the 48px direction/phase layer data,
clips the color-processed actor, then overwrites nonzero foreground indexes
before converting the combined tile to RGBA. The foreground is not passed
through actor darkening or status coloring. Cache keys include direction
and phase parity; sprite-mirrored banks sample masks/foreground in reverse
to keep the final world-oriented layers fixed. Status icons remain above
the actor composition. This supersedes the earlier idle integration gap.

Browser pixel hashes for both phase parities compare a whole eleven-frame
atlas against reconstruction from original Unit_mov pixels and native layer
data. Full native direction/size outputs remain covered by the separate
sixteen-case probe. Browser coverage currently uses direction zero, without
action/status color modifications; all-combination scene compositing is not
claimed. Moving presentations and 64px attack layers remain incomplete.
