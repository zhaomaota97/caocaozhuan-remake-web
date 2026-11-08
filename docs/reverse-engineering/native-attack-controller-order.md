# Native ordinary attack controller order

The native top-level attack controller is `0x4064F1`. Its pseudocode and
the independently validated helpers establish this order:

1. `0x4061FC` initializes the action record, primary target list, attacker
   pointers, reward accumulators and reaction depth.
2. Set action round byte `+0x608` to zero.
3. `0x405E03` generates primary/multi-target HP and MP results, critical
   state, and per-target reward values. It invokes `0x40379B`, `0x40397D`
   and `0x403A85` while accumulating unit/weapon totals and writing armor
   rewards per target.
4. `0x405744` presents the result. On a critical result it performs an
   additional native 25% dialogue predicate before the writeback stage.
5. `0x405889` writes HP/MP/status flags, dispatches automatic item recovery,
   and invokes presentation/reward leaves.
6. `0x406181` decides a follow-up attack. Only reaction depth zero and round
   zero may consume the double-attack random draw; it clears the critical
   presentation flag before returning.
7. If repeat is true, increment round and repeat steps 3-6. Otherwise call
   `0x405C6C` for attacker unit/equipment rewards, then `0x40639A` for the
   recursive counterattack gate.

The counterattack gate can recurse into `0x4064F1` with swapped attacker and
target when its verified HP/status/equipment/range conditions pass. Reaction
depth two resets instead of dispatching another recursion.

## Evidence coverage

The following native probes cover the individual boundaries:

- ordinary preview/hit/critical/result/repeat/writeback: 1,984 preview rows,
  7,936 live strikes and 15,872 result rows;
- presentation RNG boundary: 512 critical/noncritical seeds;
- automatic recovery: 96 cases;
- attacker reward controller: 2,592 cases;
- multi-target aggregation: 625 cases;
- counterattack gate: 96 cases.

The order above is directly supported by `004064f1.c`, `00405e03.c`,
`00405744.c`, `00405889.c`, `00406181.c`, `00405c6c.c` and `0040639a.c`.
The numeric helper probes execute the original functions and compare outputs,
but they do not yet execute the entire unmodified controller in one live
scenario. The Web path now invokes the registered
`nativeOrdinaryAttackController`, and fixed-seed slot-0/slot-1 plus focused
critical/block/counter/reward tests cover its integrated order. `0x40639A` now
writes the acting slot to `DAT_004B2C28` instead of discarding the
`storeTargetSlot` side effect; the counterattack E2E verifies both
`attacker -> defender -> counterattacker -> attacker` pair order and the final
reset value. Presentation rendering, reward-panel pixel capture, death/retreat,
and complete victory/defeat dispatch remain open integration work.
