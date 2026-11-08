# Native character-index sorting

- `0x45BDC3` is an in-place byte insertion sort. With flag `0` it swaps while
  the comparator is positive; with a non-zero flag it swaps while negative.
- `0x45DE9C` dispatches selectors `0..5` to the six extracted comparators:
  first-word, weapon-class order, level, equipment attribute 0, equipment
  attribute 2 and equipment attribute 1. Unknown selectors leave the index
  array unchanged.
- The index array begins at object `+0x0A`, the count is object `+0x04`, the
  comparator selector is object `+0x00`, and the record pointer array is the
  fifth `0x45BDC3` argument.
- `0x45F7D0` passes the extracted `DAT_0048E3A8` selector value `1` to
  `0x45DE9C`.
- `0x45C119` does not jump directly to the default sorter. The executable
  initializes `DAT_0048E3B4` to selector `2` (level), calls `0x45DE9C`, and
  then calls `0x45F7D0` because the stored selector differs from the default
  `DAT_0048E3A8 = 1`. Both passes are observable in the S_45 party order:
  skipping the level pass leaves equal-class candidates in the wrong order.

The tests cover ascending/descending insertion branches and every selector.
The slot-3 S_45 E2E additionally requires the resulting default candidate
order and final selected identities to match the native capture.
