# EEX opcode 37 coordinate predicate bridge

Native opcode 37 enters registered `0x411B50` with `(unitId, x, y)`. After
the native sentinel checks and the `0x40B922` runtime-mode gate, the query goes
through registered `0x45B371`:

- `0x400` matches any present battle actor;
- `0x401` matches a friendly actor;
- `0x402` matches an enemy actor;
- another ID matches the actor's first dword.

The Web `runScenarioTurnEvents` bridge previously left opcode 37 unsupported.
The slot-1 S_41 audit recorded four unsupported predicate instances while the
same native trace executed opcode 37 112 times.

The bridge now reads runtime mode from native `0x4AC63C`, receives the cell
occupant from the real occupancy table and calls the registered coordinate
handler. The post-turn E2E verifies a live actor coordinate returns true, an
empty coordinate returns false, and the S_41 unsupported list is empty.

## Runtime-mode correction

The same bridge's opcode 46 path incorrectly tested map ID byte `0x4B3D08`
against runtime mode three. Native `0x40B922` reads `DAT_004AC63C`. Opcode 46
now uses the actual runtime-mode byte as well.
