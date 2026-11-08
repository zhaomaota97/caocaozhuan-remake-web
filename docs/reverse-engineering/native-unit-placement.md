# Native battle unit placement

`0x4591A1` is registered as `nativePlaceBattleUnit4591a1`.

## Native order

Unit ids at or above `0x200` return `-1`. `0x456079` finds the first living
battle record. A record whose status class is not `3` returns success after
the roster update; class `3` searches config records
`0x492F90 + 0x2044 + slot * 0x40` for the matching unit id.

The config dword at `+0x08` clears bits `0x83`, then receives the native
direction bit (`0x20/0x08/0x40/0x10`). `0x4573C1` selects between:

- direct construction and the 15 sound, camera-center and cell refresh;
- a centered presentation with sound 42 and twelve slices at pixel sizes
  `4,8,...,48`.

The transition path converts the constructed actor coordinate through
`0x44FA7E/44FA1F`, clears a 0x900-byte scratch surface, copies each slice,
draws the map tile, runs terrain clipping through `0x45137C`, closes the
presentation layer and waits one tick. The first slice closes the layer twice,
matching the native nesting imbalance.

Both placement branches replay every intermediate `0x45503F` camera step
through the awaitable host callback before refreshing the target cell or
starting the twelve-slice transition.

Both successful paths refresh the small map through `0x44A88A`, resolve the
constructed unit id and invoke the live-roster removal path.

The host owns unit construction, indexed surfaces, sounds, timers and roster
UI. Config lookup, branch selection, flag masks, slice sizes, call order and
return values remain native.

`tests/unit/unit-placement.test.ts` verifies direct placement, all twelve
transition slices, the doubled first close, direction flags, early paths and
final roster removal.
