# Native battle stat settlement

`0x43CDDD` is registered as `nativeSettleBattleStats43cddd`.

Only actor status class `2` participates. The native result fields are:

- HP delta from terrain relation radius plus equipment category `0x12`;
- MP delta from equipment category `0x13`;
- unit experience from category `0x15`;
- equipment-slot 0 experience from category `0x16`;
- equipment-slot 1 experience from category `0x17`.

Terrain radius is selected by `0x43D0B1` after `0x4351C0` identifies a
relation class. HP gain is `maxHP * radius / 100` plus `maxHP / effectValue`;
MP gain is the category-`0x13` value. Both are capped by their native maxima.

The attribute-based experience values use the native attribute-8 score,
floored at ten, multiplied by the equipment effect and divided by ten.

If any result is nonzero, the actor cell is centered and all five values are
dispatched to the settlement presenter. Actor HP/MP are then written, followed
by unit experience and the two equipment-slot experience updates.

Equipment tables and presenting the result remain host adapters. State class,
terrain selection, masks, caps, arithmetic, output order and experience write
order remain native. A zero effect divisor is an explicit unsupported native
crash boundary rather than a fabricated result.

`tests/unit/battle-stat-settlement.test.ts` verifies terrain/equipment gains,
HP and MP caps, all five result fields, update order and the status-class gate.
