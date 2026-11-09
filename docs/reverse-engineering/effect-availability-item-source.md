# Effect availability item-source scan

`0x41FEC9` gates effect ids `0x40..0x43` on a live item-source lookup. It scans
the fixed `0x68` records at `0x004A1140` (`0x19` bytes each) and accepts a match
only when item byte `+0x11` equals `2` and item byte `+0x15` equals the effect
id. Effects `0x40`, `0x41` and `0x42` additionally apply the native battle-mode
comparisons `mode < 2`, `mode == 0` and `mode == 1`; effect `0x43` only requires
the source. Other effect ids ignore the source boolean.

Web previously passed `hasEffectSource: true` directly into both player
`0x425627` dispatch and AI `0x4391DC` scoring. That bypassed the complete native
item-table search. The session now resolves the boolean from live memory before
either dispatch path, preserving the exact fixed stride, offsets and matching
condition.

Player dispatch also hard-coded `battleModeValue: 0`. The native value is the
live result of `0x44A1D4`, which indexes the `0x0048E100` table from runtime
bytes `+0x04` and `+0x11`. Web now uses the registered
`nativeWeatherDisplayIndex` accessor on the live `0x004B3D08` configuration
record, matching the AI scoring path. This removes the assumption that every
player strategy is evaluated under mode zero.

`effect availability scans the native 0x68 item-source table` mutates one live
item record through missing, matching and wrong-effect states. It requires the
source predicate to return `false`, `true`, `false` respectively. The
strategy-controller and item unit suites also pass, covering the downstream
native availability decisions.
