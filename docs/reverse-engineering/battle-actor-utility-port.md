# Native battle actor utility ports

The battle actor utilities around `0x45B6D0` are implemented in
`src/native/functions/battleActorUtility.ts`.

| Address | Preserved behavior |
| --- | --- |
| `0x44268C` | move validation, unsigned in-bounds gate, `+0x08=0xFF`, coordinates at `+0x09/+0x0A` |
| `0x45B6D0` | first two coordinate bytes routed through `0x44268C` |
| `0x45B700` | `0x24`-byte actor copy, intentionally preserving destination `+0x04`, derived `+0x0E` |
| `0x45B371` | runtime-mode, coordinate, status, handle and friendly/enemy/identity cell predicates |
| `0x410077` | fixed-length indexed object-slot copy |
| `0x45B910` | 12-byte triplet write into object slot `3` |
| `0x45B5FE` | selected actor `unitId, x, y` triplet and overlay refresh |
| `0x411B50` | event parameter sentinel checks, event range filter and `0x45B371` actor predicate |
| `0x45B2A8` | attack-shape override, range-cell side effect and action-table scan |
| `0x456079` | inclusive slots `0x00..0x72` unit-id lookup with nonzero status gate |
| `0x45602B` | live status-2 and nonzero-HP unit-id resolution with `0xFFFF` failure |
| `0x45A46E` | character status check, transition-class write, opposite-side free-slot search, actor copy/reset and class presentation order |
| `0x45A6BF` | unit-id move, global bounds gate, `+0x0D` bit-7 clear, then `0x44268C` |
| `0x45A751` | unit-id mirror copy from source byte `+0x04`, after clearing destination bit 7 |
| `0x46CC12` | actor-table `+0x1E` sentinel followed by indexed `+0x00` byte |
| `0x43F84D` | class-to-movement type, map terrain lookup and native `0x4AE4E0` adaptation byte with `0xFF -> 0` |

`0x45B700` chooses mode `7` only when the destination actor is friendly and
character byte `+0x2A` is zero; all other cases use mode `3`. The actor source
word is passed as the native unit-id argument to the character-table lookup.

`0x45B371` treats IDs `0x400/0x401/0x402` as any/friendly/enemy queries and
compares every other ID against the actor's first word. It also requires
status byte `+0x0C == 2` and a nonzero `+0x10` handle before returning true.

`0x411B50` was already registered by the EEX advanced handler. Its optional
actor-host argument now completes the native path by forwarding event IDs below
`0x201` and IDs `0x400..0x402` to `0x45B371`; the no-host mode retains the
previous command-decoding behavior used by static handler tests.

`0x45B2A8` reads the actor attack shape before the `0x43B470` movement type,
forces shape one for movement types 2/4/5, applies the `0x436586` range-cell
side effect and only then scans `DAT_004AC748` to its signed `-1` terminator.
This preserves the range mutation even when the requested action is absent.

`0x456079` compares the full first dword, not a truncated display-unit field,
and continues through slot `0x72` inclusive. `0x45602B` reuses that lookup and
then requires status byte `+0x0C == 2` and a nonzero `+0x10` value. The move
and mirror wrappers retain their distinct failure paths: out-of-map or missing
records return `0xFFFFFFFF` before any actor byte changes.

`0x45A46E` checks the character status byte before the actor-lookup sentinel.
Transition-class actors write byte `+0x2A` directly. Other actors search the
native opposite-side empty range, copy through `0x45B700`, reset the source
through `0x442613`, and then apply `0x43FBD0 -> 0x43FE2C` in order. Occupancy,
cell refresh and map presentation calls remain explicit host adapters.

`0x46CC12` returns zero when actor-table byte `+0x1E` at the requested index
is `0xFF`; otherwise it returns the indexed byte at record offset zero.

`0x43F84D` resolves the actor's character record from its first dword, derives
movement type through `0x4077D0`, reads the actor cell through `0x435991`, and
returns byte `terrain` from `0x4AE4E0 + movementType * 0x3C` through
`0x443090`. The S00 session now uses this function for both combat and AI
adaptation instead of selecting the value from `terrain-movement.json`.

## 45B5FE varargs evidence

Ghidra omits the three varargs, so the call site was disassembled directly
from the shipped `Ekd5.exe` with Capstone:

```text
0045B6A0: sub esp, 0xC
0045B6A5: mov ecx, [ebp-0x10]    ; actor unit ID
0045B6A8: mov [eax], ecx
0045B6AA: mov edx, [ebp-0x0C]    ; actor +0x06 (x)
0045B6AD: mov [eax+4], edx
0045B6B0: mov ecx, [ebp-0x08]    ; actor +0x07 (y)
0045B6B3: mov [eax+8], ecx
0045B6B6: mov ecx, 0x492F90
0045B6BB: call 0x45B910
```

The callee passes 12 bytes from `[ebp+8]` through
`0x45B910 -> 0x410077(object,3,source,12)` and returns with `ret 0xC`.
The triplet order is therefore `unit ID, x, y`; no host-side guess remains.
