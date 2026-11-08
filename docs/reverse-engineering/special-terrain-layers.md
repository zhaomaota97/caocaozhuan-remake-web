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

Web rendering reproduces both draw layers in the live idle and attack paths.
Scene palette handling, actual actor-coordinate terrain queries and
transparent scene compositing are separate evidence boundaries.

Reproduce: `python tools/verify_special_terrain_draw_native.py` in reverse
workspace. This supersedes the unrecovered terrain13 branch noted in the
ordinary terrain clipping report.

Live Web rendering now selects direction/phase layer data for both 48px idle
actors and 64px attack sprites. It clips the first layer, then overwrites
every nonzero foreground index; foreground pixels therefore remain visible
where the mask clipped the underlying actor. The 64px path centers the native
48px foreground at `(8,8)`. The foreground is not passed through actor
darkening or status coloring. Cache keys include direction and phase parity;
sprite-mirrored banks XOR their sprite mirror with the direction-1 layer
mirror. This keeps the final world-oriented layers fixed. Status icons remain
above the actor composition.

Browser coverage executes all 32 combinations of 48/64 size, directions 0..3,
phase parity 0/1 and sprite mirroring. It compares the complete tile pixels to
reconstruction from original layer data. Full native direction/size outputs
remain covered by the separate sixteen-case probe. Action/status color
processing is part of the underlying actor texture and is not reclassed by
the foreground layer. Moving presentations remain outside this claim.

The registered `nativeDrawUnitTerrain45137c` helper was separately audited
against the native copy direction. `0x47FCFD(resource, local)` and
`0x41EE53(resource, local)` copy/mirror the selected foreground into the local
actor surface before the second `0x451913`. The helper previously had those
arguments reversed and the old unit fixture used all-zero resources, so it did
not expose the error. Nonzero state-0..3 overlay tests now require the second
blit to carry the resource data, and the local surface retains the native
`0x1000`-byte capacity for non-64-pixel first draws.
