# All-scenario Web launch smoke evidence (2026-10-25)

`npm run verify:scenarios-web` launches S_00 through S_57 in a real browser,
waits for `openingComplete`, collects page errors and native unsupported calls,
and checks that presented actors do not share a final cell.

Evidence: `docs/reverse-engineering/all-scenarios-web-20261025.json`.

```text
scenarios: 58
failures: 0
unsupported native calls: 0
page errors: 0
duplicate presented cells: 0
```

This proves that every captured scenario can reach its post-opening Web state
and that the current actor/occupancy presentation is collision-free under the
checked-in capture inputs. It does not prove a complete campaign playthrough,
campaign-generated custom parties, every mid-battle branch, or dynamic UI
states. Those remain separate closure items.
