# Native battle actor utility ports

The battle actor utilities around `0x45B6D0` are implemented in
`src/native/functions/battleActorUtility.ts`.

| Address | Preserved behavior |
| --- | --- |
| `0x44268C` | move validation, unsigned in-bounds gate, `+0x08=0xFF`, coordinates at `+0x09/+0x0A` |
| `0x45B6D0` | first two coordinate bytes routed through `0x44268C` |
| `0x45B700` | `0x24`-byte actor copy, intentionally preserving destination `+0x04`, derived `+0x0E` |
| `0x45B371` | runtime-mode, coordinate, status, handle and friendly/enemy/identity cell predicates |

`0x45B700` chooses mode `7` only when the destination actor is friendly and
character byte `+0x2A` is zero; all other cases use mode `3`. The actor source
word is passed as the native unit-id argument to the character-table lookup.

`0x45B371` treats IDs `0x400/0x401/0x402` as any/friendly/enemy queries and
compares every other ID against the actor's first word. It also requires
status byte `+0x0C == 2` and a nonzero `+0x10` handle before returning true.

## Explicit boundary

`0x45B5FE -> 0x45B910 -> 0x410077` currently cannot be completed from the
decompiled body alone. Ghidra loses the three varargs passed to `0x45B910`,
while `0x410077` copies 12 bytes into object slot `3`. The field order is
therefore unknown and is not guessed in the Web port.

Ghidra/Capstone disassembly or a controlled native probe must recover those
three call-site arguments before this entry is registered.
