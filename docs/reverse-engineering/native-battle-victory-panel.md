# Native battle victory panel

`0x44BD27` is registered as `nativePresentBattleVictoryPanel44bd27`. It is
the original victory-condition overlay rather than a host-created modal.

## Native order

The viewport is first cleared in vertical strips from left to right. The panel
size follows the map width: `0x20` below 720 pixels, `0x30` from 720 through
959 pixels, and `0x40` at 960 pixels or wider. The initial panel top is the
client top plus `0x48`.

The title bytes captured at `0x48E1D4` are `胜利条件`. Three text passes use
offsets `2/1/0`, colors `0x2A/0x28/0x12`, with the final pass setting draw
value `4`. Each displayed line advances the rectangle by `0x10 + size` and
waits twenty native ticks.

Input lines reserve two leading spaces and copy at most 28 further bytes.
Newline advances the input cursor and terminates the row; NUL ends the line
loop. The final row advances by `0x40 + size`, formats the captured
`限制回合数%3u` text from controller record byte `+0x03`, renders it with
colors `0x1F/0x18/0x12`, then runs the native twenty-frame pacer `0x42C646`.

After input, overlay byte `+0x6D` resets to `0xFF`, each viewport row is redrawn
from the left, and `0x453B13` redraws the complete cell viewport.

The host supplies text rasterization, timers, indexed battlefield drawing and
message pumping. Line buffer construction, row/column order, record reads,
format selection, waits and restoration remain native.

`tests/unit/battle-victory-panel.test.ts` verifies all four presentation
stages, the two-space line layout, newline handling, turn-limit substitution,
pacer invocation and final viewport restoration.
