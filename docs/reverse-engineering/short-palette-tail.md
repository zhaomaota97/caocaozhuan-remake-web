# Short palette records retain prior state

Native wrapper `0x41E050` overwrites only the decoded resource byte count,
then shifts all 768 current palette bytes right by four. It does not clear
the destination beforehand. A controlled read of Spalet entry 31's actual
738 bytes with prior buffer values 0/15/128/255 produces four matching native
captures. The final 30 bytes are the prior bytes shifted right by four.
Web `nativePaletteLoad` matches every output. File operations, resource read,
UI and lookup generation are replaced; the conversion loop remains original.

This disproves treating zero padding as a universal loader rule. The actual
preceding runtime palette still needs live tracing. Converted item art and
the item blend fixture using zero padding are valid only for that explicit
initial-tail assumption. They do not prove universal campaign colors for
indexes 246..255. Existing frame rules must preserve full palette state
when the native scene loader is ported.

The host scene path now follows the same rule. R_01 mode 1 selects
`PMPALET.E5[114]`, whose native resource is 738 bytes. Web previously rejected
it because the palette lookup requires 768 bytes and stopped the story. The
scene loader now merges the resource prefix into the prior raw palette,
preserves the 30-byte tail, derives both the raw and channel-rotated Canvas
palettes, and builds 768-entry lookups. The focused E2E
`short native PMPALET preserves the previous scene palette tail` verifies the
exact prefix/tail result, and the complete R_01 story test passes.

## Complete shipped-resource scan

`tools/build-native-palette-resource-lengths.mjs` reads the Ls12 index directly
from `Pmpalet.e5` and `Spalet.e5` without decoding the payloads. The shipped
containers contain:

- `Pmpalet.e5`: 115 records, 114 at 768 bytes and record 114 at 738 bytes;
- `Spalet.e5`: 58 records, 15 at 768 bytes and 43 at 738 bytes.

The old `scene-palettes.json` zero-filled the final 30 bytes for every short
Spalet record and also exposed raw B/R/G order directly as Canvas R/G/B. Host
scene installation now merges only the decoded prefix into the prior raw
palette, preserves both raw and channel-rotated tails, and rebuilds both
lookups. `short native SPALET preserves the raw and channel-rotated palette
tails` executes a 768-byte scene to short Spalet 31 transition and compares all
768 entries in both representations.

After the change, the full Web scenario sweep completed all 58 scenarios with
zero failures, unsupported effects, duplicate presented cells or rendering
errors (`analysis/all-scenarios-web-1793294095710.json`). This is a coverage
diagnostic, not a substitute for native per-scene pixel/state oracles.

Reproduce: `python tools/verify_short_palette_tail_native.py` in reverse
workspace. Evidence: `native-short-palette-tail.json`.
