# Manual item growth and status controllers

Native dispatcher `0x41DC43` routes manual item categories as follows:

- `0x41..0x45` -> `0x41CF61`: resolves the target, checks `0x41C4E9`,
  plays the item presentation through `0x41C762`, then writes one of the
  native actor flags `0x08`, `0x10`, `0x02`, `0x04`, or `0x1E` through
  `0x418DA0`.
- `0x46..0x4A` -> `0x41D080`: reads the target's growth/stat values, computes
  saturated deltas using the native helper, renders the item presentation,
  writes the resulting unit attributes, and calls `0x43F98E` to update the
  corresponding actor field. The five branches use distinct native fields and
  resource markers (`0x22` through `0x25` in the presentation path).

The first `0x41DD70` growth read receives the item-record pointer stored at
manual-action `+0x14`, not the item ID in byte zero. The initializer writes the
live `0x4A1140 + itemId * 0x19` address into that field, and the controller now
passes it through unchanged.

The static getter/setter pairs make the five target fields explicit:

| category | unit record field | actor attribute index |
|---:|---:|---:|
| `0x46` | `unit + 0x15` | `0` |
| `0x47` | `unit + 0x17` | `2` |
| `0x48` | `unit + 0x16` | `1` |
| `0x49` | `unit + 0x18` | `3` |
| `0x4A` | `unit + 0x19` | `4` |

The ordering is native field order, not an assumed display label ordering.
The field-to-attribute mapping, clamps and controller order are implemented in
`nativeStatFruitController`; its dynamic evidence is
`native-stat-fruit-controller.json`. Inventory decrement and both actor
refreshes remain in dispatcher `0x41DC43`.
