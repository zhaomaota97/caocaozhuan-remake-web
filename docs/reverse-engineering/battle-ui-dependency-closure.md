# Battle UI dependency closure

This batch closes the native function dependencies used by the battle-unit
information row and several shared dialog/menu controls. The ports preserve
the executable's branch order; Windows drawing, text rasterization, cursor
queries and window-manager calls remain explicit host boundaries.

| Address | Port | Evidence |
| --- | --- | --- |
| `0x4403AA` | actor name and selected/color state | `004403aa.c` |
| `0x440E89` | mode 1-4 result text, effect/weather lookup | `00440e89.c` |
| `0x44FC4B` | viewport-cell projection and object correction loop | `0044fc4b.c` |
| `0x47D4BE` | horizontal, vertical and diagonal clipped dither lines | `0047d4be.c` |
| `0x453C17` | battlefield capture, darkening and edge painting | `00453c17.c` |
| `0x4404BD` | battle-unit information row | `004404bd.c` |
| `0x44049E` | default mode-zero battle-unit information wrapper | `0044049e.c` |
| `0x47EC82` | client-size convergence, centering and work-area clamp | `0047ec82.c` |
| `0x42C56B` | animated-text mouse-action gate | `0042c56b.c` |
| `0x42C8B0` | DBCS menu text drawing and pacing | `0042c8b0.c` |
| `0x4261DD` | screen/client cursor position refresh | `004261dd.c` |
| `0x4263C5` | active-window mouse hit-state query | `004263c5.c` |
| `0x425C0D` | normalized main-window mouse action | `00425c0d.c` |
| `0x473202` | 48-pixel window panel tiles and border | `00473202.c` |
| `0x47BC88` | main-window style/title update | `0047bc88.c` |
| `0x449DE6` | main window/menu mode transaction | `00449de6.c` |
| `0x4682D6` | rich-edit pane switching | `004682d6.c` |
| `0x4680E7` | embedded rich-edit dialog procedure | `004680e7.c` |
| `0x464239` | ListView resize and arrangement | `00464239.c` |
| `0x46146F` | owner-drawn progress bar | `0046146f.c` |
| `0x4663F9` | progress-control paint dispatch | `004663f9.c` |
| `0x4624CF`, `0x46250E`, `0x4727C0`, `0x4727F0` | linked toolbar-owner teardown | matching pseudocode files |
| `0x437A04`, `0x437BFA`, `0x437C7A`, `0x437CE9` | AI candidate map writes and cardinal/diagonal/full scans | matching pseudocode files |
| `0x401000`, `0x401386`, `0x4014F8`, `0x4019A4`, `0x401C88`, `0x401E3C`, `0x4011F2`, `0x401425`, `0x4016AB` | resource-layer parse, allocation, visible-position append, load and teardown | matching pseudocode files |
| `0x4306AA` | relative indexed palette tint | `004306aa.c` |
| `0x480B30`, `0x4807F0`, `0x480FE0`, `0x480FF0`, `0x480422`, `0x4811A0`, `0x4813C0` | CRT memory, allocation state, sprintf, strcat and strlen | matching pseudocode files |
| `0x45CE6D` | party-setup candidate card, portrait, level and centered name paint | `0045ce6d.c`; `Ekd5.exe:0x45CE6D` |
| `0x47FBF4`, `0x47FBC3`, `0x4758D0` | recursive base conversion, signed decimal prefix and roster level formatter | matching pseudocode files |
| `0x478615`, `0x4783C1`, `0x478688` | roster auxiliary refresh, unit panel and record-window controller | matching pseudocode files |
| `0x479728`, `0x479795` | selected roster record paint and friendly/enemy lookup dispatch | matching pseudocode files |
| `0x480538`, `0x42B540` | CRT/process teardown and fatal memory-exhaustion exit chain | matching pseudocode files; `Ekd5.exe:0x42B540` |
| `0x4819E0` | overlapping CRT memmove | `004819e0.c` |
| `0x4262A2`, `0x4262E3` | cursor-mode write/clamp and active-window cursor application | matching pseudocode files |
| `0x42C646`, `0x42C540`, `0x42C600` | animated-frame pacing, timer/message pump loop and mouse-action wait | matching pseudocode files |
| `0x418E90`, `0x418F06`, `0x418ED4`, `0x418F5C` | CRT path concatenation and two-stage native file open retries | matching pseudocode files |
| `0x426066`, `0x47C156`, `0x42B81B` | cursor visibility, window overlap and cursor-mode query | matching pseudocode files |
| `0x47349C`, `0x4735BB` | six-entry panel snapshot append and panel draw wrapper | matching pseudocode files |
| `0x42F433`, `0x480138`, `0x47FEE2`, `0x480061` | battle text hint, printf parser, integer/string conversion | matching pseudocode files |
| `0x4658C0` | roster auxiliary command rebuild from class/level rows | `004658c0.c` |
| `0x481000`, `0x4828B0`, `0x482900`, `0x482940` | CRT retry callback, retry allocation, small-page entry and free routing | matching pseudocode files |
| `0x484140`, `0x484010`, `0x4841A0`, `0x484070` | block address lookup, page destroy, block return and empty-page reclaim | matching pseudocode files |
| `0x483EA0`, `0x484200`, `0x484440` | small-heap page creation, linked-page allocation and contiguous carve | matching pseudocode files |

## Native order retained

- `0x4404BD` projects a four-by-two-cell frame, paints the selected actor
  name/class/level header, selects the mode-specific HP/MP gauges, blits the
  two 24x24 command icons, and then paints either the terrain footer or the
  `0x440E89` action-detail row.
- `0x453C17` stores the projected cell at view `+0x44..+0x47`, captures the
  exact 48-pixel cell rectangle, darkens it in place, blits it back, and paints
  three right/bottom edge passes plus the two top/left passes.
- `0x42C8B0` advances one text cell for single-byte characters and two cells
  for DBCS pairs. Pacing is permanently disabled after the native mouse action
  gate reports a press, and `A1 42/A2`, `A1 43/53/54`, and `A1 7E` retain their
  additional waits.
- `0x47EC82` feeds client/window deltas back into the requested size until the
  client dimensions converge or stop changing, then applies centered placement
  or the native bottom/right work-area clamp.
- `0x45CE6D` skips `0xFF` and null candidates, selects surface 7, paints the
  `56x64` card, then either paints the `48x48` portrait directly or reads and
  blends it. The `Lv. %2d` text and centered filtered name use the native color
  branches before the presentation frame ends and surface 0 is restored.
- `0x478688` resolves the live actor slot twice, updates class relation, level,
  status and portrait controls in order, then refreshes movement, equipment,
  auxiliary, stat and class-trait panels. `0x479728` performs the opening sound
  only while the roster window is hidden, paints the record, redraws the three
  page controls, calls `ShowWindow(9)`, and selects surface 0 last.
- `0x42B540` reports the exact `0x48C778` memory-exhaustion text, refreshes the
  selected surface, releases all ten global bitmap stores, and enters the
  `0x480538` heap/graphics/exit sequence before its trailing cleanup calls.
- The party-setup candidate loop now invokes `0x45CE6D` directly. The browser
  supplies only a local indexed `56x64` surface, glyph rasterization and the
  final `drawImage`; candidate skipping, portrait darkening/blending, draw
  parameters, level/name positioning and color branches are native.
- `0x45DAF5` uses `U_SELECT.E5` entry 3 as the `400x296` source surface. The
  exporter now emits all 28 native `(8+56c,8+72r)` card crops, and the browser
  loads those original indexed pixels instead of synthesizing a white card.

## Verification

The batch is covered by:

- `tests/unit/status-bar.test.ts`
- `tests/unit/battle-detail-text.test.ts`
- `tests/unit/battle-view.test.ts`
- `tests/unit/battle-unit-hud.test.ts`
- `tests/unit/surface-blit.test.ts`
- `tests/unit/battle-hud.test.ts`
- `tests/unit/menu-dialog.test.ts`
- `tests/unit/menu-state.test.ts`
- `tests/unit/battle-window-procedures.test.ts`
- `tests/unit/rich-edit-dialog.test.ts`
- `tests/unit/list-controller.test.ts`
- `tests/unit/progress-bar.test.ts`
- `tests/unit/toolbar-control.test.ts`
- `tests/unit/ai.test.ts`
- `tests/unit/crt-memory.test.ts`
- `tests/unit/resource-layer.test.ts`
- `tests/unit/process-exit.test.ts`
- `tests/unit/party-setup.test.ts`
- `tests/unit/roster-controller.test.ts`

At the end of this batch the unit suite covers 167 files and 1134 tests, the
production build passes, all 58 Playwright tests pass, and port registration
is `2068/2749`.

## Remaining boundaries

The new functions use host adapters for Win32 window operations, GDI clipping,
solid/pattern fills, text rendering and message pumping. Those adapters expose
individual calls rather than choosing gameplay behavior. Full runtime parity
still requires wiring the ports into the browser scene controller and the
remaining campaign, AI, EEX and save/load work tracked in
`open-work-items.md`.

The `0x45CE6D`, `0x42B540`, `0x42F433`, `0x480138` and `0x4658C0` UI logic
chains now have ports. The complete registered dependency closure from
`0x479795` now has no unregistered native nodes. Virtual memory allocation still
remains a host sink, while native page linking, block search/carve, capacity,
reclamation and count state remain in the port.
