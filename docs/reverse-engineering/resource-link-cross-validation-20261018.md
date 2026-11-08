# Resource link cross-validation

Native resource mapping checks were rerun:

- Music mapping: `24/24`
- Sound mapping: `212/212`
- Sprite links: `2560/2560`, all within 151-entry archives
- PMAPOBJ resources: `412` resources / `206` objects; native full-sheet mirrors
  `412/412`
- PMAPOBJ frame addresses: `16480/16480` across all 206 objects, four
  directions and twenty frames per direction
- Palette selection/conversion/controller: `5/5`
- Palette lookup: `3/3` tables, `12288` entries
- Scene sprite draw dispatch: `720/720`
- PMAPOBJ clipped framebuffer bytes: `36/36`
- Transparent blits: `15/15`

This confirms the recovered relationships among archive entries, sprite frames,
palettes, scene drawing and audio resource IDs. It does not imply every UI
event's sound role is dynamically identified.

The PMAPOBJ mirror and address checks execute the original `0x41EE53` mirror
function and `0x42B010` frame-address function in a suspended `Ekd5.exe`.
`analysis/pmapobj-sprite-bank-mapping.json` records every resource and every
direction/frame result. The separate controlled-framebuffer probe records the
original clipped blitter's mode, bounds and guard-byte behavior in
`analysis/native-scene-sprite-pixels.json`.
