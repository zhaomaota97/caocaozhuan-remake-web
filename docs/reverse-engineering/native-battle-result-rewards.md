# Native battle result and reward cards

`0x44B5A8` and its `0x44B046` dependency are registered as one result-flow
batch.

## Result banner

`0x44B5A8` splits the battlefield from both edges toward the center. Parameter
3 selects `战斗结束` at `0x48E19C` or `全程作战结束` at `0x48E18C`; both paths
select music track `9`. The banner size is `0x30` below 720 map pixels and
`0x40` from 720 pixels onward.

The title is rendered with colors `0x18/0x15`. The second line uses the captured
`奖金   %5u` format at `0x48E1BC`, with colors `0xAD/0x25/0x43`. Ordinary
battle waits `0x14` ticks before this line; full-campaign mode waits `10`.
After the second line, both paths wait `0x14` and run the thirty-frame pacer
`0x42C646`.

Only ordinary battle mode invokes `0x44B046`. Both modes then reset view byte
`+0x6D`, redraw rows from bottom to top, and finish with the complete cell
viewport through `0x453B13`.

## Reward cards

`0x44B046` counts the three item ids whose bytes are not `0xFF`. If at least
one exists, it clears the viewport and raises the panel by `size * 4`. The
`战利品` title at `0x48E184` uses colors `0x3A/0x37`.

The card center is derived from the passed rectangle. Fewer than three items
move the initial card down by `0x60`. Each visible card:

- waits `0x14` ticks;
- draws five `0x30x0x30` background tiles from resource offset `0x18DC0`;
- draws eight dither lines with palette passes `0x83/0x85/0x87` and `0x80`;
- decodes `ITEM_E5` entry `0x6900` and draws its `0x20x0x20` icon through
  `0x451913` with operation `4`;
- writes text colors `4/0xAC/0`, positions the item name at
  `(left/8+10, top+0x10)` and runs the native text processor;
- advances the next card by `0x60`.

The native exception/resource guard becomes explicit initialization and final
handle cleanup. All resource decoding, glyph rasterization and indexed drawing
remain host sinks; item selection, visibility, geometry, color, text state and
call order remain native.

`tests/unit/battle-result-rewards.test.ts` verifies both title branches, money
formatting, skipped `0xFF` entries, two visible cards, resource lifecycle,
icon and dither counts, and final battlefield restoration.
