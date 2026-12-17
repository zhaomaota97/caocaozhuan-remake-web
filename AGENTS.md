# Native Port Rules

This repository is a direct port of the original game, not a remake.

- Every gameplay or presentation rule must preserve the native function's
  control flow, state layout, constants, argument and return semantics, call
  order, and side effects.
- Native addresses are part of the source contract. Register every ported
  function with `defineNativeFunction` and cite the pseudocode or probe used
  as evidence.
- Do not invent behavior when a native function or field is unknown. Leave an
  explicit unsupported boundary and add it to the port coverage report.
- Browser-specific code belongs under `src/host/`. Hosts may implement drawing,
  input, audio, persistence, clocks, and message pumping, but may not own
  gameplay decisions.
- Automated browser validation must use `headless: true`, open at most one
  page at a time, and close the browser in `finally`. Never launch a visible
  browser window; only the user may do that when manually testing.
- Reuse the captured fixtures and migrated resources from the original game.
  Do not use screenshots as the only proof of parity.
- No scene-level substitute may replace a native state machine. New work should
  reduce custom coordination rather than add to it.

