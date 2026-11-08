# Native turn damage pass

`0x44DF61` is registered as `nativeApplyTurnDamage44df61`.

Parameter zero scans battle slots `0x00..0x4F`; nonzero scans
`0x23..0x4F`. Only actor state byte `+0x1E` masked by `0x10` participates.

For each participant:

1. resolve the unit id and character record;
2. compute maximum HP through `0x40721B`;
3. use `maxHP / 10`, clamped to a minimum of one;
4. cap the damage at current HP minus one so the actor retains at least one
   HP;
5. copy the actor coordinate pair, center the camera and run the native damage
   display path;
6. clamp/write actor HP and update the live roster.

The browser supplies damage presentation and roster UI. The registered
functions consume every intermediate `0x45503F` camera step through an
awaitable host callback before showing damage. Slot boundaries, state mask,
damage calculation, minimum-HP clamp, HP field and side-effect order stay
native.

`tests/unit/turn-damage.test.ts` verifies ordinary damage, the one-HP floor,
the current-HP cap and both scan ranges.

## Removal effects

`0x43E69F` is registered as `nativePresentActorRemoval43e69f`. It replays the
camera steps centered on the actor cell, then chooses a MEFF entry from six
native comparisons:

- modes `0..4`: actor bytes `+0x18..+0x1C`;
- mode `5`: actor byte `+0x1D`;
- mode `6`: status bit priority `0x80`, then bits `2`, `4`, `8`, `0x10`.

Slot `0xFF` uses zero for attribute comparisons. A selected entry opens
`MEFF_E5`, renders it into the 0x900-byte buffer at resource zero, conditionally
clears the loaded object, tears down the resource layer, and then removes the
unit from the roster. Tests cover the selection code and exact layer order.
