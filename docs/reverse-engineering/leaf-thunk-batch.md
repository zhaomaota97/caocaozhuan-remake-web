# Native leaf thunk batch

The following zero-argument wrappers are direct `0x481100(target)` calls in
their Ghidra pseudocode:

`40B5A1`, `40B5ED`, `40B639`, `40B685`, `40B6D1`, `40B71D`, `4109CE`,
`41958E`, `4267AC`, `4267F4`, `426844`, `43E4AC`, `449AAE`, `44F9FE`,
`47436E`, `4743AD`, `475907`, `475946`, `476E76`, `4785F4`, `47C626`.

The browser port calls the exact target RVA and forwards its return value.
Targets not yet registered as native functions remain explicit partial
boundaries: `40B5FF`, `4267BE`, `426856`, `43E4BE`, `475919`, `475958`,
`476E88`, and `478606`.

Four adjacent leaf functions have no state or arguments:

| Address | Result |
| --- | ---: |
| `0x4805C9` | `1` |
| `0x480612` | `0` |
| `0x480619` | `-1` |
| `0x48061D` | `0` |

`tests/unit/thunks.test.ts` verifies every wrapper target and result. The
coverage audit recognizes the `definePartialThunk` declaration form so these
registered partial wrappers remain visible in `port-coverage.json`.
