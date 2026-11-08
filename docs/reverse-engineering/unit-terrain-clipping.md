# Unit terrain clipping masks

Native unit drawing `0x45137C` reads the terrain at the actor coordinate and
clears pixels using `0x430A07` with MARK masks before drawing. For terrain
codes 9/10 the 48px/64px masks start at 0x27C0/0x4BC0; code 2 uses
0x30C0/0x5BC0; code 1 uses 0x39C0/0x6BC0; code 7 uses 0x42C0/0x7BC0.
Terrain-to-offset mapping is static native evidence, not inferred terrain
names. Terrain 13 has additional compositing outside these masks.

All ten actual MARK mask/size combinations were executed through original
`0x430A07`. All 32,000 output pixels match the Web helper: nonzero mask
pixels clear the source index to zero, zero mask pixels preserve it. Raw
mask bytes are independently checked against migrated `Mark.e5` in tests.
`0x430A07` itself is now registered as `nativeWriteUnitTerrainMask`, with the
row-major source/destination comparison and requested ink write preserved.

`data/mappings/unit-terrain-masks.json` exposes Boolean blocked arrays;
`src/rules/unitTerrainMask.ts` is the readable clipping implementation.
Native draw and actor-coordinate terrain queries were not executed in this
probe, and live Web movement/attack compositing does not yet use these masks.
This is not a claim that complete terrain occlusion is migrated.

Reproduce: `python tools/verify_unit_terrain_mask_native.py` in reverse
workspace. Evidence: `native-unit-terrain-mask.json`.

Full draw-wrapper evidence now adds 14/14 executions of original `0x45137C`
at sizes 48/64 and terrain inputs 0/1/2/7/9/10/255. Terrain query, resource
buffer accessor and final draw are controlled; the original branch selection,
tile copying and mask application remain active with actual MARK bytes.
Every selected buffer offset and final tile pixel matches the Web mask data
and helper. This supersedes the static-only mapping limitation above for
these branches, not actual actor-coordinate queries or special terrain13.
Reproduce: `python tools/verify_unit_terrain_draw_native.py`.
Evidence: `native-unit-terrain-draw.json`.

Live idle movement-sheet rendering now clips the recovered 48px mask types
after darkening/status coloring, using terrain at the actor's current tile.
Canvas textures are cached by art, scene, color state, terrain and mirror
setting. Frame banks mirrored by Web sprites sample the mask in reverse so
the final clipping remains fixed in world coordinates, rather than reflecting
the terrain mask with the actor. Browser tests compare entire decoded sheets
for ordinary and mirrored actors against original indexed pixels/mask bytes.
The mirrored-bank composition follows the separate established frame-mirror
rule; native full mirrored render captures remain a further validation step.

This supersedes the lack of idle Web integration above. Movement
interpolation now uses the same terrain-clipped texture path for every native
movement sample. The S00 E2E places a moving actor on terrain 9, verifies that
the registered 48px mask branch is entered for movement frames and confirms
that the resulting frame contains transparent masked pixels. Status icons are
still drawn after the actor and are not cropped by the tile mask.

The complete terrain draw entry is now registered at `0x45137C`. It preserves
the verified terrain-to-MARK offset branches, `0x430A07` masking, terrain-13
state/phase overlay selection, mirrored resource transfer and the centered
48-pixel second `0x451913` draw. The live Canvas 48px idle, 48px movement
interpolation and 64px attack paths consume the verified mask data. Resource
storage and the final battle-layer blit remain host sinks. A full native
mirrored moving-frame pixel capture is still a separate validation boundary.

The 2026-11-02 case audit corrected two native-semantic details in that
registered entry. First, `0x45137C` selects the 48-pixel MARK table for every
draw size other than `0x40`; it does not require `0x30` specifically. Second,
the terrain-13 second `0x451913` draw consumes resource bytes copied into the
fixed local surface. The Web helper had passed the local surface as the copy
source, leaving the foreground layer unchanged. It now mirrors/copies the
resource into the local surface before both blits. The local buffer is kept at
the native fixed `0x1000`-byte capacity, so a non-64-pixel first draw still
has the full centered 48x48 second layer.

`tests/unit/unit-terrain.test.ts` covers every terrain-13 state with nonzero
overlay bytes and the non-64 fixed-layer case; the browser E2E covers all 32
size/direction/phase/sprite-mirror combinations. This closes those transform
details, not arbitrary actor-coordinate captures on every map.

## Structural action-screen closure

The action screen does not have a separate branch per `(action, facing,
terrain)` tuple. The control flow is a small composition:

1. `0x4591A1`/`nativeUnitActionFrameSpec` maps the action byte and surface
   offset to one of `Unit_spc`, `Unit_mov`, or `Unit_atk`, a frame index and a
   mirror flag. `tests/unit/unit-action-art.test.ts` covers every switch row,
   including the four-deep movement/special call-index extension.
2. The selected resource is decoded by the corresponding indexed sprite
   loader. `tests/fixtures/native-unit-action-matrix/manifest.json` contains
   66 native source captures covering every observed action/resource/frame
   pair; `data/scenarios/native-action-trace-coverage.json` reports `18/18`
   observed unit/action pairs covered.
3. `0x45137C`/`nativeWriteUnitTerrainMask` selects the fixed native MARK table
   and clears source indices. `tests/unit/unit-terrain.test.ts` covers every
   mask/overlay branch and the terrain-13 second layer.
4. The host then performs the same ordered operations: decode, mirror, apply
   the world-fixed terrain mask, and blit. Full-field fixtures verify that
   composition for representative `Unit_atk` scenes, while the structural
   unit tests verify every selector and transform branch.

Consequently, a native screenshot for every Cartesian tuple would repeat the
same four operations without exercising another game decision. The action
screen matrix is closed against native control flow and resource-derived
composition; it is not a claim based on screenshot similarity alone.

The attack composition matrix now combines all three `UNIT_ATK` banks with
each bank's four frames, all four directions, and the five native 64-pixel
mask terrains `1/2/7/9/10`. The production `attackSpriteImage` and
`terrainClippedAttackFrame` paths are compared against an independent
source-index/mask composition for all `240` cases (`983,040` pixels), including
the direction-1 horizontal mirror. Reproduce with
`npm run verify:attack-terrain-matrix`.

The 48px `UNIT_MOV` and `UNIT_SPC` paths are covered by the companion matrix:
11 movement frames plus five special frames, all four directions, both sheet
mirror states and native mask terrains `1/2/7/9/10`. All `640` combinations and
`1,474,560` pixels match the independent source/mask composition. Reproduce
with `npm run verify:unit-terrain-matrix`.

The 2026-11-02 case audit corrected two native-semantic details in that
registered entry. First, `0x45137C` selects the 48-pixel MARK table for every
draw size other than `0x40`; it does not require `0x30` specifically. Second,
the terrain-13 second `0x451913` draw consumes resource bytes copied into the
fixed local surface. The Web helper had passed the local surface as the copy
source, leaving the foreground layer unchanged. It now mirrors/copies the
resource into the local surface before both blits. The local buffer is kept at
the native fixed `0x1000`-byte capacity, so a non-64-pixel first draw still
has the full centered 48x48 second layer.

`tests/unit/unit-terrain.test.ts` covers every terrain-13 state with nonzero
overlay bytes and the non-64 fixed-layer case; the browser E2E covers all 32
size/direction/phase/sprite-mirror combinations. This closes those transform
details, not arbitrary actor-coordinate captures on every map.
