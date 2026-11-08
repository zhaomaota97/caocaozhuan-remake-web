# Fresh-game native pointer oracle: verified

The replacement fresh-game pointer trace is
`analysis/live-startup-20261030-215024`. It closes the click-to-action-menu
chronology that the revoked `033222` and `041235` traces could not establish.
The machine-readable proof is
`analysis/fresh-game-pointer-oracle-20261030-215024.json`; rerun it with:

```text
npm run verify:fresh-game-pointer
```

The repository scan now examines 22 traces and accepts exactly this replacement
trace; see `analysis/fresh-game-pointer-trace-scan-20261030-215024.json`.

## Native chronology

- The trace observes native battle phase transitions for turn 1 player, turn 1
  enemy and turn 2 player. The final transition returns before any unit input.
- The independent stable player oracle is recorded from
  `analysis/live-startup-20261030-211552`. Four samples taken 15 seconds apart
  are byte-identical across the complete 4,140-byte actor table, SHA-256
  `205e43e8aa536d6a2af81e8fdc97460803d53ca2274f9db8b69481f15a490b56`.
- At the selection gate, resource 279 is absent, the story choice and actual
  text surfaces are inactive, the native input surface is ready, and player
  roster slots `15/16/17` match the independent oracle byte-for-byte. Enemy
  slots are excluded because their HP and positions include the preceding AI
  turn; they are not part of the unit-click proof.
- One native input pulse is sent at client point `(408,320)` to input window
  `27792714`. The selected row is slot 16, unit 3, status 2 at `(8,5)`.
- Only after that click does the trace enter
  `0x45BBA0 -> 0x45BC05 -> 0x46D098(0x117)`.
- The resulting resource-279 dialog is `89x122` at
  `(693,369)-(782,491)`, with controls `1287/1288/1289/1291/2` and the native
  `#32770` class. `analysis/live-startup-20261030-215024/window-800-2.png` is
  the captured popup.
- The controlled Web menu client matches the native `83x116` client at
  `0/9,628` RGB pixels. The E2E captures enabled Attack, Strategy and Wait
  with disabled Item, then `npm run verify:action-menu-client` compares it
  against `analysis/live-startup-20261028-192532/native-action-menu-opened.png`.

## Probe corrections

The successful trace required correcting four host-probe state errors:

1. `0x42C733` is shared by battle text and the ordinary low-pixel cursor loop.
   A wait is treated as story text only when paired with an actual
   `0x42D5F1/0x42CB6D` text render.
2. Battle text uses the runtime `lastInputRecord` input edge, restores the
   resting button state, and tries at most one vertical candidate per wait.
   This avoids clicking the battlefield after a dialogue has already closed.
3. Choice panels use the native 640x392/640x440 surface dimensions and restore
   the input button state after `0x42DE12` consumes the selected row.
4. Unit selection waits for the turn-2 player transition, a stable player-row
   oracle, absence of resource 279, and idle story/action state. The click then
   uses the native input record rather than forcing `0x42C56B` or
   `0x4263C5` return values.

The camera division remains fixed at `0x44FA7E`: camera fields are pixels and
are divided by `0x30`. The native choice-hit surface is independent of the
resized host window.

## Scope

This closes the fresh-game pointer-selection and first action-menu presentation
boundary. Menu command execution, movement/attack resolution and later turn
sequences remain covered by their separate native/Web parity rows.

The older traces `analysis/live-startup-20261030-033222` and
`analysis/live-startup-20261030-041235` remain revoked because resource 279
already existed before their selection records.
