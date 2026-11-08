# Native battle actor rendering

`0x427A94` and `0x42A2C4` are now ported. They close the direct rendering
frontier used by `0x427FF2`; the registered `0x4272C5` performs the isometric
coordinate conversion.

## Native order

`0x427A94` has no parameters. It reads the count at `0x498074` and the pointer
array at `0x49EFC0`, which are populated and sorted beforehand by the registered
`0x427E77` and `0x427C37` functions.

For the complete list it performs:

1. select graphics surface `0`;
2. set draw value `4` with parameters `(0, 0)`;
3. read actor words `+0x04`, `+0x06`, and `+0x08`;
4. project x through `0x4272C5`;
5. add `0x28` to the projected y in a 16-bit short;
6. draw through `0x42A2C4`;
7. restore draw value `0` after the loop.

`0x42A2C4` subtracts `0x40` from the passed y, copies `+0x1E/+0x20` to
`+0x22/+0x24`, writes the new x/y to `+0x1E/+0x20`, resolves the `0x30x0x40`
indexed source through `0x42B010`, blits it through the active draw state, and
then marks its clipped footprint in the 100-by-100 projection table through
`0x42789D`.

The disassembly at `Ekd5.exe:0x42A2C4` confirms the unusual coordinate branch:
when the low 16-bit x value has bit `0x8000` set, the native code subtracts
`0xFFFF`, not `0x10000`. The port retains that literal operation. In
particular, `0xFFFF` becomes draw x `0`; replacing the branch with a generic
signed-short cast would change the native call.

## Host boundary

The browser supplies:

- the indexed actor source buffer returned by the `0x42B010` offset;
- the active indexed surface bytes and flush callback;
- graphics-surface locking;
- map dimension eight and the native resource word used by `0x4272C5`.

Record order, field writes, coordinate arithmetic, draw-value transitions,
source-offset calculation and projection-mask writes stay in native functions.
No screenshot is used as behavioral proof.

## Verification

`tests/unit/battle-actor-render.test.ts` verifies field updates, source lookup,
clipped surface calls, the literal `0xFFFF` coordinate correction, draw-order
iteration, draw-state restoration and projection-mask writes.

`tools/verify_projection_mask_native.py` extends that coverage with 128 native
calls to `0x42789D`. The cases span negative and oversized X/Y coordinates,
partial visibility, completely offscreen rectangles, and all three observed
return classes (`1`, `0`, `0xFFFF0000`). The fixture exposed a return-value
defect: Web discarded the native temporary high word when X was in range but Y
was clipped. The port now preserves that value. All mask rectangles, nonzero
counts, first/last touched cells and complete 10,000-cell table hashes match
native.

`tools/verify_map_projection_native.py` independently calls `0x4272C5` for 256
cases spanning signed x/y/depth values, all origin bytes and PMAP dimension
words that wrap through `0xFFFF`. Web and native match the exact signed 16-bit
screen coordinates for every case.

`tools/verify_map_cell_word_native.py` covers 256 calls to `0x4270D3`, including
negative x/y/z arguments, per-layer dimensions and out-of-range sentinels. It
found that Web compared unbounded JavaScript numbers before indexing, allowing a
negative cell to bypass the native `ushort` dimension checks. Web now coerces
x/y/z to 16-bit unsigned values before every comparison and offset calculation;
all native lookup words and `0xF000` sentinel cases match.
