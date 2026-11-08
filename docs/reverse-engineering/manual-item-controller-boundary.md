# Native manual item controller boundary

Native entry `0x41DC43(this, itemId, targetSlot, param3, param4)` initializes
an item action through `0x41DBBC`, reads the item's category byte from the
native item table, then dispatches by category:

| category byte | native controller | current Web status |
|---:|---|---|
| `0x3F` (63) | `0x41CCDF(this, param3)` | migrated; manual HP restoration |
| `0x40` (64) | `0x41CE3D(this)` | migrated; manual MP restoration |
| `0x41..0x45` | `0x41CF61(this)` | migrated; status-item controller |
| `0x46..0x4A` | `0x41D080(this)` | migrated; stat-fruit controller |
| `0x4B` | `0x41D3D9(this)` | migrated; experience-item controller |
| `0x4C` | `0x41D4DB(this)` | migrated; promotion controller |

After a controller sets action `+0x1C` nonzero, native decrements inventory
through `0x40D955` when `param4 == 0`, then refreshes both the target and item
owner through `0x479A01`. This confirms that category `63` is a real manual
item dispatch as well as the separately verified automatic recovery path, but
does not by itself establish the UI target restrictions or inventory state
needed for a faithful Web implementation.

The category controllers are registered in `src/native/functions/items.ts`.
The promotion controller preserves its state-mutating order and emits the
original resource, timing, notification and refresh calls through the host
callback. Those presentation callbacks remain a host boundary; item
presentation pixels and waits are not yet a complete native renderer.
Equipment categories and consumable categories remain separate.

The Web manual-item host now preserves the HP/MP controller presentation
order instead of playing the item animation before entering `0x41DC43`:
`0x41C762` animation, `0x455123` camera, `0x450984` result panel, then the
deferred final HP/MP writeback. The animation uses the real source/target
records rather than interpreting itemId as a slot. Headless and skip-story
paths gate only the visual tasks and still execute all state/controller calls.
