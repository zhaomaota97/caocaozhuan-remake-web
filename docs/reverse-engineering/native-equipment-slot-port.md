# Native equipment-slot command port

This port follows the original `0x416319` command controller rather than
inferring equipment behavior from the Web state model.

## Evidence

- `0x416319` reads parameter tags `2`, `0x3B`, `0x49`, `0x3C`, `0x49`, and
  `0x3D`, preserving the original duplicate `0x49` read and sentinel
  normalization.
- `0x40B922` selects the battle-actor branch from runtime mode `0x4AC63C`.
  Save partition `Sv00d.e5s` supplies `0x03` at offset `0x2DA`; the following
  byte is also restored at `0x4AC63D`.
- The battle branch scans the 115 `0x4B2C50` actor records using the native
  `+0x0C` status gate and unit id.
- `0x4429F9` dispatches `0`, `1`, and ordinary item ids to
  `0x407FE7`, `0x407DC4`, and `0x407DEC`.
- `0x407DEC` maps command item ids to native item-table indices using the
  slot offsets `-2`, `0x24`, and `0x33`, then calls `0x407907`.
- `0x407907` preserves item slot class, class-animation restrictions, and
  class-growth compatibility values from `0x4ABFA0`.
- The captured `DATA.E5` item records are written to `0x4A1140`, and the
  captured class-growth records to `0x4ABFA0`, before scenario execution.

For `R_00`, opcode 62 reads unit `0`, item `25`, and selects item-table index
`23`, which is slot class `0` and compatible with character class `0`.
The captured S00 actor record for unit `0` has status byte `+0x0C == 0`, so
`0x4429F9` correctly returns `0` without mutation. This no-op is a successful
native dispatch, not an unsupported command.

## Save round trip

The runtime mode bytes and all 128 sparse `0x24`-byte effect records are loaded
through `0x42A5C3` and written through `0x42A766`. The effect-record offsets
are populated in native save order, not as a contiguous 64-byte copy.
`0x46871C` refreshes 16 equipment eligibility rows from source bytes at
`+0x54/8` into dword results at `+0x58/8`. `0x46BB6F` applies the same rule to
200 rows at `+0x58/+0x5C`. Entries whose source byte is `0xFF` are skipped;
the remaining values go through `0x407907`, followed by one `0x46403F`
`LVM_UPDATE`.

`0x467676` counts active characters equipping a requested item. It scans all
`0xAE` character records, accepts only byte `+0x2A == 0`, maps the item
through `0x40C6EA` to its slot class, and reads the native three-byte
equipment triplet at `+0x2E`.
