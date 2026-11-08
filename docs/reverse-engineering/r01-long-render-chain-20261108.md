# R_01 long story render chain (2026-11-08)

## Native execution

Native capture `analysis/live-startup-20261108-225817` starts from slot 6,
executes all of `R_01.EEX`, opens `S_01.EEX`, and enters the S_01 battlefield.
The capture contains 14 opcode-39 dispatches: 13 story scene commands from
R_01 and the S_01 root battle command.

The 13 R_01 commands occur in this exact order:

| Offset | Segment/branch | Mode | Raw value | MMAP/palette | PMAP |
|---:|---:|---:|---:|---:|---:|
| 115 | 0/0 | 0 | 16 | 16 | unchanged |
| 289 | 0/0 | 1 | 0 | 114 | unchanged |
| 723 | 0/0 | 0 | 16 | 16 | unchanged |
| 927 | 1/0 | 2 | 9 | 49 | 9 |
| 4302 | 2/0 | 0 | 16 | 16 | unchanged |
| 4415 | 2/0 | 2 | 39 | 79 | 39 |
| 12094 | 3/0 | 1 | 0 | 114 | unchanged |
| 12720 | 3/0 | 0 | 16 | 16 | unchanged |
| 12820 | 3/0 | 2 | 21 | 61 | 21 |
| 16027 | 4/0 | 2 | 54 | 94 | 54 |
| 19250 | 5/0 | 1 | 0 | 114 | unchanged |
| 19716 | 5/0 | 2 | 54 | 94 | 54 |
| 20979 | 6/0 | 2 | 21 | 61 | 21 |

The native resource-entry sequence confirms the selector results. Palette
entries appear for every scene. First use of a palette resource also loads its
MMAP; repeated use can hit the resident map cache. Mode-2 scenes load the PMAP
index named by the raw value, which is distinct from the MMAP/palette index
computed by the native `+0x28` wrap rule.

After the 13 R_01 scenes, `S_01.EEX` opens and its opcode-39 battle entry loads
`HM01.E5`, `SPALET.E5[1]`, `LOGO.E5[4]` and `HEXZMAP.E5[1]`.

## Web parity

The Web opcode trace now records numeric parameters for opcode 39. The
slot-6 mode-4 E2E executes the same 13 offset/parameter pairs:

```text
115:[0,16,FFFF,FFFF,FFFF]
289:[1,FFFF,0,FFFF,FFFF]
723:[0,16,FFFF,FFFF,FFFF]
927:[2,FFFF,FFFF,9,FFFF]
4302:[0,16,FFFF,FFFF,FFFF]
4415:[2,FFFF,FFFF,39,FFFF]
12094:[1,FFFF,0,FFFF,FFFF]
12720:[0,16,FFFF,FFFF,FFFF]
12820:[2,FFFF,FFFF,21,FFFF]
16027:[2,FFFF,FFFF,54,FFFF]
19250:[1,FFFF,0,FFFF,FFFF]
19716:[2,FFFF,FFFF,54,FFFF]
20979:[2,FFFF,FFFF,21,FFFF]
```

It then transitions to `S_01.EEX`, selects map 1 and enters the battlefield.

## Verification

- `python tools/verify-live-r01-long-render-chain.py`
- `npx playwright test tests/e2e/native-save-roster.spec.ts --workers=1 -g "standalone mode-4 R_01 save executes segment chain and enters S_01"`
- `npx tsc --noEmit`

Evidence:

- `analysis/live-r01-long-render-chain-validation.json`
- `analysis/live-startup-20261108-225817/events.jsonl`
- `analysis/eex-scene-render-entry-audit.json`
- `tests/e2e/native-save-roster.spec.ts`

This closes the complete controlled slot-6 R_01 long chain. Later branches
reached from other campaign states and arbitrary palette-cache histories remain
open.
