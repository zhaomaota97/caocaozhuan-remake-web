# Native battle layer and name refresh

This batch adds the battle-start map and HUD name helpers.

| Address | Port | Evidence |
| --- | --- | --- |
| `0x44C1CB` | `nativeLoadHexzMap44c1cb` | `0044c1cb.c` |
| `0x44C188` | `nativeLoadHexzMap44c188` | `0044c188.c` |
| `0x44C2E3` | `nativeSetSceneNumber44c2e3` | `0044c2e3.c` |
| `0x44C38B` | `nativeFindBattleCoordinates44c38b` | `0044c38b.c` |
| `0x449E52` | `nativeRefreshBattleName449e52` | `00449e52.c` |
| `0x449EA4` | `nativeRefreshBattleNameSurface449ea4` | `00449ea4.c` |
| `0x456DE6` | `nativeBuildBattleLayer456de6` | `00456de6.c` |

`0x44C1CB` divides the first two HEXZMAP bytes by three, computes the map cell
count and copies the indexed map payload from resource offset two. `0x44C188`
then clears `0x640` bytes in the `DAT_004AEB38` work view and calls the native
layer rebuild.

`0x456DE6` walks all `0xFA` five-byte object records. Types below four write
the object type and terrain byte directly. Larger types load GATE.E5 with
resource id `type*2-8` and copy the in-bounds members of the clipped 3x3
`0x900`-byte tile block before writing terrain.

The `0x47FCFD` arguments are ordered source first and destination second in
the recovered call chain. GATE tiles at `DAT_004AE4C8` therefore overwrite the
addressed map cells at `DAT_004AE4A8`; the map cells must not be copied back
into the decompression buffer. The unit test now checks this direction
explicitly.

`0x449E52` and `0x449EA4` now invoke the registered IMSG copy, presentation
frame and `0x47622D` map-name renderer directly. The host supplies only the
message block, text encoding and indexed-surface raster sink.

`0x44C38B` preserves the class-2 actor fallback order:

- initial slots `0..14`;
- for nonzero mode, friendly `15..34` then enemy `35..114`;
- for zero mode without an initial hit, enemy then friendly.

`0x449E52` indexes IMSG with `0xFA + scenario` only below `0x3A`, copies the
first `0x16` bytes into the separate battle-name buffer, and `0x449EA4` wraps
the `0x47622D` surface render in one native presentation frame.

The host supplies decoded HEXZMAP/GATE/IMSG resources, indexed surfaces,
window handles and presentation sinks. Map dimensions, scan ranges, object
type branches, copied ranges and update order remain native.
