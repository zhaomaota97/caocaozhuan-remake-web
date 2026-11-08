# `0x42F699` format-tail closure (2026-11-07)

## Native contract

`0x42F699` is cdecl with one Ghidra-visible parameter, the display mode. Its
body passes `&stack[1]` to `0x42F190`, which treats the next stack word as a
format pointer and the following words as `%s/%u/%w` arguments. The extra words
are therefore required native data, not ignored padding.

The browser convention is one typed tail after the mode:

```text
42f699({format, args}, mode)
```

The terminal path at `0x44E1D3/0x44E6EE` intentionally remains a raw
`0x48E120, 1` pair because its stack shape is directly observed and consumed by
the existing confirmation continuation.

## Recovered call sites

| Native caller | Stack evidence | Meaning |
| --- | --- | --- |
| `0x41FB86` | `0x48B770`, path, mode `0` | `File%sOpenErr` |
| `0x42A054` | `0x4B0758`, mode `2` | rebuilt object text in `DAT_004B0758` |
| `0x42C0A2` | `0x48C808`, mode `1` | `再玩一次吗？` |
| `0x44E706` | `0x48E1F8`, mode `0` | `没有可以行动的部队。` |
| `0x44ED5B` | `0x48E210`, mode `1` | `保存进度吗？` |
| `0x44EEC5` | `0x48E220`, mode `2` | `因为战斗时间过长，撤退。` |
| `0x4218D6` | `0x48B8A8`, effect name, mode `2` | strategy effect name |
| `0x45991B` | `0x48E39C`, item name, mode `2` | `得到了%s！` |
| `0x40BB48/0x40BB78` | story text pointer, mode `2` | story text dispatch |
| `0x434D33` | `0x48DECC/0x48DF34`, mode `2` | all items / gold 30000 |
| `0x4347FF` | `0x48DA88/0x48DBCC/0x48DD2C`, mode `2` | gold 2000/4000/10000 |

The exact GBK format constants are registered in
`src/native/functions/nativeMessages.ts`.

## Web changes

- All 21 production `0x42F699` call sites now retain their format and varargs.
- Mode `0` routes to native notice resource `0x153` (`339`); mode `1` routes to
  confirmation resource `0x154` (`340`); mode `2` routes to `0x42F433`'s
  centered three-line surface.
- Item and strategy names are resolved from the native pointer at
  `0x40BEB8`/`0x45F710` and formatted through `0x42F190`, rather than being
  substituted or dropped.
- `0x42A054` now passes the live `DAT_004B0758` result buffer as its native
  format tail.

## Verification

- `npx tsc --noEmit`: passed.
- Focused unit suites: 89/89 passed across application wrappers, turn
  lifecycle, startup, attack/item presentation, victory sequence, native
  messages, effect selection and story presentation.
- `tests/e2e/native-format-message-tail.spec.ts`: 1/1 passed; no-actionable
  state presents the exact GBK text in resource `0x153` (`339`).
- `npm run audit:call-arity`: 2996 calls, 1855 signatures, 21 contracted
  format-tail calls and zero unclassified mismatches.
- `npm run verify:manifest`: 209/209 evidence groups passed.
- `npm run audit:reverse-coverage`: 209/209 checks, with the four independent
  known gaps still open.

## Remaining boundary

Rare victory/reward branches and the save-progress continuation are verified
at the native-controller and call-site level. They still need a live Web/native
transaction capture when those branches are reachable in a deterministic save.
This document does not close the broader scenario-progression or dynamic modal
coverage boundaries.
