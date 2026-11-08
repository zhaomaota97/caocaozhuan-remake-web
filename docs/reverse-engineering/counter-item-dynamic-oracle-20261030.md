# Counter item 0x57 dynamic oracle

## Scope

The counter-recovery path is:

```text
0x4224A8 -> 0x407A09 -> 0x43FF54 -> 0x40DB3E
         -> 0x41DC43 -> 0x41DBBC -> 0x41CCDF
         -> 0x450984 -> 0x43F6CD -> 0x40D955 -> 0x479A01
```

`tools/verify-counter-item-native.py` executes the original dispatcher and HP
controller in an isolated `Ekd5.exe` process. It keeps target binding, side
selection validation, item eligibility, restore-amount calculation, record HP
clamping, stock decrement and target/owner refresh ordering native. The
blocking presentation, camera and refresh leaves record their arguments; they
do not draw. The presentation replacement sets action `+0x1C` on return,
matching the terminal write in the suppressed `0x41C762` presentation leaf.

The probe crosses:

- self-target and externally selected target modes;
- selected owner, selected target and cancelled target (`0xFF`);
- normal and free use;
- stock `0` and `1`;
- item values `0/1/30/254/255`;
- current HP `0/1/70/99` against maximum HP `100`.

All `320/320` native rows pass their expected return value, action target and
success flag, final HP, stock, `0x450984` arguments, camera coordinates and
`0x479A01` refresh order. The checked-in oracle is
`docs/reverse-engineering/native-counter-item-dispatch.json`.

Reproduce from this repository:

```powershell
npm run verify:counter-item
npx vitest run tests/unit/items.test.ts
```

The unit test reads the native oracle and replays every row through the Web
`nativeManualItemDispatch`/`nativeManualHpController` implementation.

## Browser integration evidence

The focused E2E is:

```text
tests/e2e/s00-load.spec.ts
counter item 0x57 restores a damaged native accessory carrier
stock-gated counter item 0x57 uses detail panels and consumes stock
```

Run both focused cases with:

```powershell
npx playwright test tests/e2e/s00-load.spec.ts -g "counter item 0x57" --workers=1
```

It runs the real effect-10 action chain on target slot `37`/unit `474`, places
item `81` (`categoryByte=62`) in native character equipment slot 2, sets battle
record byte `+5` nonzero, and checks the interactive counter branch. The target
is damaged from HP `90` to `67`; item `0x57` restores the missing 23 HP,
leaving the target at its native maximum HP `90`. The compact recovery frames
are `70/75/80/85/90`, and stock remains unchanged for this branch.

The companion E2E
`stock-gated counter item 0x57 uses detail panels and consumes stock` clears
battle-record byte `+5`. It verifies the native `0x43FF54 -> 0x40DB3E` gate,
both detail-panel result passes (`87/82/77/72/67` and `70/75/80/85/90`), final
HP `90`, and stock `1 -> 0` through `0x40D955`.

This E2E found a real integration defect. The counter controller correctly
wrote HP `90` into the addressable battle record, but the later deferred
`refreshActor` task committed its older HP `67` snapshot and overwrote the
recovery. The dependency now synchronizes the final counter HP back into the
pending execution record before item growth/refresh work runs, preserving the
native order in `0x4224A8`.

## Remaining boundary

The native oracle controls selection and blocking presentation leaves. The
Web renderer now runs the counter item through the registered `0x41C762` stage
order and 16 native indexed blend frames before the target result panel. The
direct dispatcher, both browser branch selections, record writeback, stock
rules, detail/compact value frames and refresh order are dynamically verified.
A full live native/Web screen-pixel capture of the item animation remains open.
The target 32x32 indexed destination no longer relies on RGB reverse lookup for
known pixels: the covered S00 E2E recovers all `1024/1024` indices in every
frame through exact unit, effect and battlefield-map sources, with zero palette
fallback pixels.

The same Canvas adapter is also replayed with the fixture's exact ITEM.E5,
palette and synthetic target indices. All 16 browser frame source,
destination and `0x42FD5A` output hashes match the native trace.
