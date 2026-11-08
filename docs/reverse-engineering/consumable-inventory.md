# Consumable stock indexing and decrement

Native functions `0x40D9C4`, `0x40DB3E` and `0x40D955` were executed for
all byte IDs 0..255 and counts 0/1/2/254/255: **1,280/1,280** matched.
An isolated common-state object supplies stock bytes; no function in this
query/decrement path is replaced. No UI or sound starts.

IDs below 87 have no stock index and query as 255; decrement does nothing.
Other IDs map to `id - 87`, stock byte at common object `+0x26B+index`.
Decrement reduces a nonzero count by one and leaves zero unchanged. IDs
beyond the shipped catalog test arithmetic, not supported inventory items.
The Web helper requires an explicitly initialized stock array; it never
invents counts for absent scenario inventory.

Static dispatcher `0x41DC43` checks action success at `+0x1C`, then invokes
decrement only when its final argument is zero. Success is set at the end
of item presentation `0x41C762`. The automatic-bean probe separately executes
success-gated decrement with the presentation-success leaf controlled.

The shared manual-item dispatcher is now wired into Web. The S00 end-to-end
case opens the native action menu and item menu, selects HP item 87, clicks
its same-side Canvas target, reaches full HP, marks the owner acted and
decrements stock `1 -> 0`. Native menu geometry, right-click cancellation and
page-error absence are checked in the same run. The other manual controllers
are exercised through their controller fixtures and the scenario E2E.

Reproduce: `python tools/verify_consumable_inventory_native.py` in the
reverse workspace. Evidence: `native-consumable-inventory.json`.

Granting now has separate native evidence: **918/918** calls to `0x40DA45`
cover IDs 87..103, stock 0/1/98/99/100/255, money 0/999998/999999 and
controlled resale prices 0/10/255. Below 99 the count increases by one and
money is unchanged; at or above 99 stock remains unchanged and resale value
is added, capped at 999999. The price getter is controlled, while capacity,
stock writes and money helpers remain original. These deliberately invalid
stock values document the leaf behavior rather than normal inventory rules.
`grantNativeConsumable` matches every result. Reproduce with
`python tools/verify_consumable_grant_native.py`; raw evidence is
`native-consumable-grant.json`. Full opcode61 execution remains separate.

An additional **306/306** cases now execute original DATA item loading,
grant, capacity check, real resale getter and money helpers together with
no patched leaf functions. All 17 original consumable IDs cross the same
six stock and three money boundaries. The composed Web resale/grant rules
match every final stock, money and return value. This removes the controlled
price-leaf limitation for this original-item composition, while still not
claiming complete opcode61/UI execution or campaign stock initialization.
Reproduce: `python tools/verify_real_consumable_grant_native.py`.
Evidence: `native-real-consumable-grant.json`.

The remaining inventory predicates are now ported directly:

- `0x40D931` compares the item-state byte against sentinel `0xC8`.
- `0x40D9EE` scans the seventeen stock bytes at common-record `+0x26B`.
- `0x40DAD3` permits another item only when the current stock is below `99`.
- `0x40DBA3/40DBC6` set or clear a mask in the common record's first word
  through the existing `0x40E180` word setter.

These functions retain the native unsigned-byte behavior, including stock
sentinel `0xFF` never satisfying the below-99 predicate.

`0x40D79C` now preserves the 200-entry, three-byte item-pool scan at
common-record `+0x13`. It returns the first free slot, optionally writes
`itemId / parameter2 / parameter3`, and destroys its temporary detail
controller before returning. If all 200 entries are occupied and the item ID
is not `0xFF`, it suspends presentation, opens item detail and returns index
`200`. `0x40D910` performs the packed low-byte extraction for the same call.

Item-pool lookup/count helpers are also ported:

- `0x40D623` returns the first exact three-byte match or `200`;
- `0x40D6BF` applies the packed low-byte extraction to that lookup;
- `0x40D6E0` counts non-`0xFF` occupied slots;
- `0x40D73B` counts entries for one item ID.

The two counters return native signed `char` values, so a fully occupied
200-entry table is represented as `-56`, not `200`.

`0x40D51B` now selects the action code for an equipped item slot. It snapshots
slot bytes `item/mode/inventory-type`, clears the slot with `0x40D4F3`, then
returns an action code only when the item class is below two, it is not a dual
class flag, and the slot mode is `3`. Character byte `+0x11` maps to codes:

| Character byte | Action code |
| ---: | ---: |
| `0`, `2/8`, `4/6`, `10/12`, `14`, `16` | `0x67`, `0x62`, `0x66`, `0x63`, `0x64`, `0x65` |

All other values return `0xFF`; the slot is still cleared before that result.
