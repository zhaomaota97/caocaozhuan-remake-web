# Three Kingdoms Cao Cao Biography Web Port

This repository is the standalone browser target for the reverse-engineered
`caocaozhuan-remake` desktop port. It compiles the shared C++ game core to
WebAssembly and does not reuse the previous TypeScript remake.

## Layout

- `shared/game_core/`: startup, story, battle, input and timing logic shared with
  the desktop port.
- `web-native/`: the narrow C ABI adapter, Canvas renderer, browser media bridge
  and end-to-end tests.
- `web-native/public/assets/`: native game resources and reverse-engineered data
  required by the browser target.
- `data/`: source mappings used to regenerate battle, terrain and effect data.

The complete 646x489 game window is drawn inside the Canvas, including its title
bar, menu bar, client area, story panels and battle UI. Browser DOM elements are
not used as game chrome.

## Current parity

The clean entry currently covers startup, application menu, the R_00 opening
story, S_00 setup and opening command boundary, all 58 native battlefield
surfaces with their real terrain dimensions and scene palettes,
selection, movement, the post-move action menu, combat presentation, save/load,
environment settings and the native turn commands. A campaign smoke path now
executes all 58 battlefield scenarios through up to 20 native end-turn
transactions, checks every live actor against the shared occupancy table after
each turn, and preserves authored `queued-story` terminal handoffs. All 117 campaign EEX
programs are packaged in the Web target. Native party candidate collection,
ordering, selection limits, confirmation and identity writeback are ported in
the shared core. The S_00 opcode-74 path does not open resource 236 because its
required count equals its selection limit, matching the native automatic
selection path. All shipped segment-1 predicate families now execute through
the shared core, including coordinate, rectangle, relation, unit-value,
configuration, faction-count and one-shot event predicates. Later
scenario/modal controllers remain under active parity work. Native opcode 32
now updates the common portrait byte and the complete `0x4075A7` selector,
including Cao Cao chapter expressions and identity 1/35/8/4 special portraits;
the byte is included in save snapshots. New behavior must be added to the shared
C++ core rather than implemented as a second JavaScript game.

Seasonal weather now uses the native `0x44A1F9` selector, `0x449F91`
transition/timer arithmetic and `0x423B2F` strategy controller in the shared
core. The browser loads the five original `Weather.e5` groups and the six
MEFF clips used by weather changes, including the centred `0x2D` default clip.

## Run locally

Node.js and Emscripten are required. By default the build looks for
`%USERPROFILE%\.cache\caocao-emsdk\upstream\emscripten\emcc.exe`; set
`CAOCAO_EMCC` to use another compiler path.

```powershell
npm install
npm run build
npm run serve
```

Open `http://127.0.0.1:5175/`. The parameter-free URL follows the native startup
flow. `?scenario=0` is retained only as a diagnostic shortcut to the first
battle.

## Verify

```powershell
npm run test:engine
npm run test:campaign-turns
npm run test:eex-predicates
node web-native/tests/story_portrait_flags.mjs
node web-native/tests/story_header_text.mjs
npm run test:browser
```

The browser suite expects the local server on port 5175.
