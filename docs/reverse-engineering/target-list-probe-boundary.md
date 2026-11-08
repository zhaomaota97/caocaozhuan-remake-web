# Target-list probe boundary

`tools/probe-native-target-hidden.py` runs the original mode-0 target-list
probe with `ShowWindow` and `ShowWindowAsync` forced to hidden. The wrapper
does not alter gameplay logic; it only prevents the spawned original process
from taking the foreground. The process is killed in the original probe's
`finally` block.

The prior missing context `actorOffset=4, shape=8` was rerun alone with:

```powershell
$env:TARGET_ACTOR_OFFSET='4'
$env:TARGET_ACTOR_LIMIT='1'
$env:TARGET_SHAPE_OFFSET='8'
$env:TARGET_SHAPE_LIMIT='1'
$env:TARGET_HEALTH_MODES='saved'
$env:TARGET_FLAGS='0'
python tools/probe-native-target-hidden.py
```

The original hidden run produced `script-destroyed` and wrote
`analysis/target-shape-boundary-4-8.json`.

The newest WER `Report.wer` for the run records an `APPCRASH` with fault module
`frida-agent.dll` (`0xC0000005`, offset `0x001F11DD`). The failure is therefore
inside the injected agent, not a browser mismatch or an `Ekd5.exe` gameplay
fault report.

The controlled mode-1 geometry run still covers every shape 0-15 at five
origins.

## Native overlay-write separation

`0x437A04` has two independent responsibilities. It appends matching actors to
the target list when `param_5 == 0`, and, unless high flag bit `0x80` is set, it
also writes the same visited cells into the native battlefield overlay surfaces.
The Frida destruction occurs in that off-screen surface write path; it is not a
failure of target-list filtering or ordering.

`TARGET_SUPPRESS_OVERLAY=1` changes only the two `0x436586` invocations to pass
the original flags with `0x80` added. The target-list `flags` recorded in each
case remain the original `0` or `1`, so relation filtering and include-origin
semantics are unchanged. The isolated `actorOffset=4, shape=8` case then
returned `2/2` instead of destroying the script.

The full hidden run covered 32 actors, 16 shapes, both semantic flag values and
both saved/alternate-zero HP modes:

```powershell
$env:TARGET_ACTOR_OFFSET='0'
$env:TARGET_ACTOR_LIMIT='32'
$env:TARGET_SHAPE_OFFSET='0'
$env:TARGET_SHAPE_LIMIT='16'
$env:TARGET_HEALTH_MODES='saved,alternate-zero'
$env:TARGET_FLAGS='0,1'
$env:TARGET_SUPPRESS_OVERLAY='1'
python tools/probe-native-target-hidden.py
```

The native result was `5834/5834` across `2048` cases. The checked-in fixture is
`data/mappings/native-target-candidates-full.json`; a unit test now feeds every
case back through the ported `nativeShapeTargetSlots` and checks all 5834
preferred-target return values. No `Ekd5.exe` process remains after the run.

The direct dynamic comparison found a second ordering defect in shapes
`3/4/12/13`. Native `0x437C7A` is followed by two separate loops: the first
enumerates the complete upper/lower horizontal stripes at `y-radius/y+radius`,
and the second enumerates the complete right/left vertical stripes at
`x+radius/x-radius`. The port had interleaved those loops. For actor `10` at
`(7,9)`, shape `3` with include-origin, the native order is
`[10,0,6,12,8]`; the port returned `[10,0,12,8,6]`. The corrected branch order
now matches all 5834 dynamic rows.

## Static mode-0 closure

The static target-list matrix now runs every active Sv08 actor from the
captured battle-save table through all 16 shapes, opposite/same-side relation
modes and saved/alternate-zero HP states. This is 32 actors x 16 shapes x 2
relation modes x 2 HP states = 2048 contexts.

This matrix found a real ordering defect: include-origin target records were
being sorted with ordinary cells, producing `[6,0,12]` where the native probe
records `[0,6,12]`. It also confirmed that ordinary shapes follow their native
branch order rather than row-major cell order. Both are fixed in
`nativeShapeTargetSlots`.

The 2048 static contexts pass. The full dynamic mode-0 matrix also passes every
case, so the historical high-shape probe gap is closed without guessing rows.

The return-value rule is covered separately: the matrix checks preferred target
`255`, preferred target `114`, the first candidate and the last candidate for
every context. `0x436586` returns the preferred slot only when it is present in
the ordered list, otherwise the final candidate, or `0xFF` for an empty list.

## Static modes 1-6 closure

`0x435D06` modes 1-6 now also run against the same 32 active Sv08 actors across
saved/alternate-zero HP states and all three relation modes. Directionless
modes 1-3 contribute 32 x 2 x 3 modes x 3 relations = 576 contexts. Directional
modes 4-6 add four direction contexts each: 32 x 2 x 3 modes x 3 relations x 4
directions = 2304 contexts. All 2880 contexts match the reconstructed branch
order and filtering rules in `docs/native-main/pseudocode/00435d06.c`.

This is static evidence over captured Sv08 state. It is supplemented by the
full dynamic mode-0 matrix above and the returned historical probe artifacts.
