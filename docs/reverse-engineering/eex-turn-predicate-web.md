# EEX turn predicate Web bridge

Native opcode 63 calls `0x411652` with the zero-based turn byte stored at
battle-state `+0x02`. The function adds one before applying its comparison;
slot-1 state `+0x02 = 1` therefore means displayed turn two.

The Web previously passed its one-based `S00Session.currentTurn` directly to
the ported predicate, so the native function added a second one and evaluated
turn three. The bridge now passes `(currentTurn - 1) & 0xFF`.

After the fixed-seed slot-1 end turn, the E2E calls the real `eexEventHost`
through `endTurn` state and verifies:

- turn-two equality is true;
- turn two is less than three;
- the native battle-state turn byte remains `1`.

This validates the Web adapter around `0x411652`; it does not substitute a new
predicate implementation for the native function.
