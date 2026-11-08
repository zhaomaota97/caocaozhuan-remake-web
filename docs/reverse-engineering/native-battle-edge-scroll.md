# Native battle edge scrolling

`0x454709` is registered as `nativeScrollBattlefieldAtEdges454709`.

The function first rejects cursor positions over the minimap or other popup
windows and the top client strip. Main-window coordinates then select the four
native edge bands: top `0x06`, bottom `0x02`, left `0x04`, right `0x08`.

Combined bands use the original cursor codes, including bottom-right `0x09`
and the arithmetic average for all other diagonal pairs. Pointer action `1`
multiplies the scroll step by eight; all other results use one cell.

The camera cells are clamped to `map size - viewport cells`. A move waits two
ticks, refreshes the pending battlefield through `0x453E32`, commits through
`0x454B7E`, and waits for the native timer.

Window lookup, cursor drawing and the message pump are host adapters. Edge
predicates, direction combination, movement limits, camera units and refresh
order remain native.

The browser maps one wheel gesture to one native 48-pixel camera cell and calls
`0x454B7E`; it no longer adds an arbitrary wheel-pixel delta. Every camera
producer synchronizes the battlefield view dwords `+0x04/+0x08` and re-runs
`0x454003 -> 0x4544D3` for a stationary pointer. Native edge scrolling repeats
the registered two-tick transaction while the pointer remains in an active
edge band.

`tests/unit/battle-edge-scroll.test.ts` verifies a normal edge scroll, the
click-speed branch and the top chrome exclusion. Browser E2E verifies
cell-aligned wheel scrolling, top-edge repetition and hover-world-cell equality.

The live-pointer E2E
`edge scrolling keeps one hover cell in range view, globals and cache` holds
the mouse stationary in the battlefield top-edge band while the camera scrolls.
It requires the camera to move into the top clamp, global `0x4B4248/49` to equal
the native hover cache, and range-view `0x54/55` to remain the same world cell
after applying the native `camera/0x30` subtraction. Leaving the battlefield
must also stop the edge-scroll interval.

The global/cache pair stores the world cell, while range-view `+0x54/+0x55`
stores the viewport-local cell. Comparing them directly is invalid; the
regression checks the actual `0x454003 -> 0x4544D3` coordinate transformation
and therefore cannot hide a stale second local cursor.
