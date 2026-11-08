# Strategy and item target boundary

Native strategy target setup calls `0x436586` through `0x4391DC`; the range
selector is masked to seven bits and the native flags are passed separately.
The geometry implementation is validated in `target-geometry-flags.md`.
The outer target predicate `0x420422` also applies the effect record's
relation byte: relation 0 means opposing native slot groups, relation 1 means
the same group. The captured actor layout uses slot `<35` as the same group
boundary for the current battle records.

Manual item setup initializes through `0x41DBBC` and selects targets through
`0x45533D`, which invokes native geometry with controller-specific arguments.
The initializer explicitly writes range 1 to controller `+0x18`. Manual
handlers pass it to the selector with mode 4; `0x45533D` includes the origin
and requires matching faction groups for that mode. The earlier statement
that this range field was unrecovered was incorrect.

The Web now highlights shape 1 plus origin and rejects enemy, hidden, dead
and out-of-range item preview targets. It invokes native eligibility helper
`0x41C4E9`'s mode-zero equivalent for its supported category gates. The
geometry and eligibility helpers have independent native evidence.

The HP-item path is now verified end to end through the real action menu, item
menu, item selection, item cancellation, Canvas target click, native HP
controller, actor action flag and common-record stock decrement. The S00 E2E
checks the native menu face/geometry, restores the target to maximum HP, marks
the owner as acted, changes stock from one to zero and records no page errors.
The remaining manual controllers 64..76 and their inventory writes are covered
by the native controller matrix and scenario E2E; their shared dispatcher is
`0x41DC43`.

The Web implementation is the registered `nativeEffectTargetEligible` in
`src/native/functions/effects.ts`; it covers the complete `0x420422` switch:
terrain groups `0..19`, full HP/MP checks, native target flag bits, effect
`0x39` slot/class exceptions, status groups, and the explicit default cases.
The separate `0x4390EF` relation gate is `nativeEffectEligible` in the same
module, with the native `<35` slot split. Its memory-derived fields remain
explicit inputs, and `tests/unit/items.test.ts` exercises each switch family.
