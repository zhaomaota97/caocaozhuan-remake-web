# EEX segment-1 branch predicate coverage

`tools/audit-eex-branch-predicates.ts` parses every shipped `S_*.eex` and
`R_*.eex`, selects segment 1, and enumerates branch predicates. The observed
opcode population is:

| Opcode | Predicate instances |
| ---: | ---: |
| 2 | 1724 |
| 5 | 1608 |
| 7 | 12 |
| 37 | 215 |
| 38 | 176 |
| 45 | 71 |
| 46 | 228 |
| 54 | 575 |
| 63 | 233 |
| 64 | 147 |
| 65 | 112 |
| 66 | 58 |
| 67 | 58 |

The Web `eexEventHost` now bridges all thirteen opcode families to registered
native helpers. Opcode 64 is the config byte `+0x10` equality predicate
`0x4116EE -> 0x41C330`; it was the final static gap.

`tests/e2e/eex-branch-predicate-audit.spec.ts` loads all 58 shipped scenarios,
evaluates every segment-1 predicate through the real Web `eexEventHost`, and
restores opcode-7 side effects after each call. The 2026-11-04 rerun evaluated
**5,002 predicates** with zero unsupported opcodes or bridge exceptions. The
test now uses four isolated browser pages for independent scenarios; this only
fixes the serial-load timeout and does not reduce the scenario or predicate
matrix. The complete run finished in 3.2 minutes.

This proves predicate bridge coverage for the shipped inputs. It does not prove
that every matching branch body has been executed dynamically; action/body
coverage remains under the scenario matrix.

The slot-1 post-turn E2E additionally checks opcode 64 match and mismatch
against the live battle state and keeps the S_41 unsupported predicate list
empty.

Reproduce the inventory with:

```text
npx tsx tools/audit-eex-branch-predicates.ts
npx tsx tools/audit-eex-branch-predicates.ts --write-fixture
npx playwright test tests/e2e/eex-branch-predicate-audit.spec.ts --workers=1
```
