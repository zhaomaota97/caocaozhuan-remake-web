# Native battle unit detail panel

`0x450036` is registered as `nativePresentBattleUnitDetail450036`.

The enclosing `0x450984` dispatcher is registered as
`nativeSelectTargetResourcePanel450984`. It preserves the native outer
all-zero guard and selects the 4x2 inline compact path when actor `+0x05` is
nonzero, otherwise the 4x3 `0x450036` detail path.

The actor coordinate is projected through `0x44FC4B` into the native 4x3 cell
panel. The function adds the native `+8` panel offset before every text, icon,
gauge and animation rectangle. It detects equipment slots 0/1, clamps status
and item growth values against actor byte `+0x2D`, and then draws the static
panel:

- actor name, class and level text;
- three 24x24 command icons;
- optional 16x16 item icons;
- captured HP/MP/status gauge panel;
- three live gauge values and item growth values.

HP, MP and status deltas run five frames from 4 through 0. Item growth runs four
frames from 3 through 0. A final native wait is four ticks, or eight when the
last flag is set, followed by `0x45461C` and the pending battlefield refresh.
All `0x451913` icon draws retain the original trailing parameter `4`, and
the `0x40FAA0` calls retain the captured format pointers and arguments:
`0x48E274`/actor-name pointer, `0x48E278`/`Lv%2u`,
`0x48E280`/class pointer, and `0x48E284..0x48E290` for `MAX` or `%3u`
item values. The level value is the native actor `+0x2C` getter, not the
status byte at `+0x2D`.

Text, indexed resources, gauges, timers and message pumping remain host sinks.
Projection, slot detection, clamps, frame counts, interpolation expressions,
call order and refresh sequence remain native.

`tests/unit/battle-unit-detail-panel.test.ts` verifies the static draw, both
animation loops, item frames and final refresh order.
