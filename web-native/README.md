# Caocao native Web target

This is a browser target for the reconstructed game, not another remake. It
does not import or inspect the previous `src/` Web implementation.

## Architecture

- `../shared/game_core` owns game state, timing, menu decisions, input semantics
  and audio/presentation commands. The same sources are compiled into the
  Win32 target and the WebAssembly target.
- `src/engine.cpp` is a narrow C ABI adapter for Emscripten.
- `web/main.js` only decodes media, plays audio, maps browser pointer coordinates
  and paints the complete 646x489 game window into one Canvas.
- Assets are original game resources or exports from the reverse-engineering
  pipeline. The Canvas includes the title bar, menu bar, client area and every
  game dialog; no DOM game chrome is used.

## Implemented vertical slice

The clean URL follows the reconstructed `0x42B95E` startup transaction:

1. `PRESS.AVI`, centered at native client `(64,28)`.
2. `LOGO.E5` entry 12 (Third Wave) at `(0,0)` for 3000 ms.
3. `LOGO.AVI`, centered at native client `(160,100)`.
4. Chapter LOGO and application menu resource 193.
5. Startup music track `0x12`; resource-193 button sound id zero.
6. New-game command `1027` in the current document.

The C++ core owns all transitions and input state. Browser autoplay policy may
defer audible startup audio until the first user gesture; the pending native
track is retained and resumed rather than replaced with different music.

The same shared core now executes the native `R_00` story transaction, choice
branching, `R_00 -> S_00` queue handoff, S_00 scenario expansion, the native
story toolbar/dialogue panel and the first battlefield presentation. Battle
interaction includes terrain-aware movement reachability, target-shape attack
ranges, the native movement hatch, `MARK.E5` attack/hover cells, camera state,
per-step movement animation and right-button movement cancellation.
The post-move resource-279 action menu is also native-driven: it waits for the
movement transaction, uses the extracted normal/hover/pressed control art,
consumes input while open, supports right-button restoration and the Wait
command, and synchronizes the actor's `+0x0D` acted flag before returning to
the battlefield. Strategy eligibility is derived from the extracted native
effect-learning table.

The application-level `KANKYOU` environment-settings modal is now routed
through `0x41BF43`/`0x41BADD`: its 261x368 window, five native checkboxes, the
message-speed and movement-speed radio arrays, ComboBox `1488`, and the
`0x41B92D` confirm commit path are owned by `shared/game_core`. Cancel discards
the draft; confirm persists it for the next open. The initial 245x329 client is
pixel-identical to the captured native client.

Victory conditions now execute the surrounding `0x449CEC` lifecycle rather
than merely drawing resource `339`. While the modal is open the shared scenario
clock is frozen and the caption's maximize/minimize controls are disabled;
confirming restores mode 3 and evaluates the `0x45A0CE(0)` camera rectangle.
EEX opcode `91` now follows `0x416CBB` and no longer stops S_00 as an unsupported
instruction. `0x45A0CE` now owns all six range-flash phases in the shared core:
three visible/hidden iterations at the native ten-tick cadence (500 ms per
phase). The Canvas renderer consumes that phase and paints the native `0x28`
checker hatch over the clamped EEX rectangle.

## Build and verify

```powershell
.\web-native\tools\build.ps1
node .\web-native\tests\engine_smoke.mjs
node .\web-native\tests\browser_smoke.mjs
node .\web-native\tests\settings_browser.mjs
node .\web-native\tests\range_flash_browser.mjs
```

The browser test requires this server:

```powershell
node .\web-native\tools\serve.mjs 5175
```

Open `http://127.0.0.1:5175/`.

## Parity boundary

The startup transaction, application menu, R_00 opening story, S_00 scenario
setup and initial battle selection path above are implemented. The post-move
action menu is implemented for its top-level Attack, Strategy, Item, Wait and
Cancel states. Attack/strategy/item child dialogs, combat resolution and its
information panels, later scenarios, full modal controllers, save/load and the
remaining resource-backed effects are not yet ported into this target. They
must be added to `shared/game_core`; they must not be reimplemented in
JavaScript or copied from the previous Web code.
