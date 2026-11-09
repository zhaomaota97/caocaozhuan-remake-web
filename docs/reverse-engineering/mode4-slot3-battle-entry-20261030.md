# Mode-4 slot 3 sortie and S_45 battle entry

## Native path

The slot-3 campaign save resumes `R_45` at its saved segment/branch. After the
story reaches cursor `1535`/opcode `0`, the native queue advances from segment
`0` to segment `1`. It scans the segment-1 predicate rows; while the sortie
latch is clear, branch `1/6` is the last rejected row and the scan terminates at
offset `2186`/opcode `0`. This is a yielded input boundary, not execution of
branch `1/6`. The resource-297 sortie window is native index `3`
(`0x41973C` case 3), which calls `0x41856A`; confirmation writes
`DAT_004AE4C0 = 1`, and opcode 7 consumes that latch in `R_45` branch `1/6`.

The resulting `S_45.EEX` segment `0/0` body contains the native battlefield
setup sequence:

```text
opcode 68
opcode 69
opcode 70
opcode 71
opcode 75 x15
opcode 72 x5
opcode 39 mode=3 value=45
...
opcode 90
opcode 11 545=1
opcode 8 mode=1
opcode 0
```

`opcode 39` selects runtime mode 3 and map `45`. The current scenario records
are expanded through the registered native `0x44CC85` implementation
(`nativeExpandScenarioBattleUnits`) and actor presentation restoration. The
battle is activated only after the `S_45` segment-0 body completes, preserving
the complete pre-battle dialogue instead of exposing battle state early.

## Web fixes

- EEX segment progress now advances after a segment's branches are exhausted,
  allowing `R_45` `0 -> 1/6` selection.
- Status 7 from opcode 13 runs the native completion direction: common byte
  `+7` increments through `0x418E30`, `0x417ED2` derives the next filename, and
  the Web queue loads/executes `S_45.EEX`.
- Preapplied setup opcodes `68/69/70/71/72/75` are accepted for a pending
  campaign EEX and execute their registered native record handlers.
- `opcode 39 mode=3 value=45` expands the current 115 scenario records into
  native battle actor slots, preserving the current character/common tables.
- Battle state becomes active only after the `S_45` setup body returns.

## Verification

The focused browser test is:

```text
tests/e2e/native-save-roster.spec.ts
mode-4 slot 3 resumes through sortie and enters the native S_45 battle
```

It uses real story/party/sortie pointer input and asserts:

- final runtime mode is battle mode with `battleStarted=true`;
- map `45`, dimensions `40x24`;
- no unsupported EEX opcodes or page errors;
- the fixed main enemy roster slots `35..82` matches the captured native
  `data/scenarios/native-units/S_45.json` snapshot;
- battle activation does not happen during the pre-battle dialogue.

Run:

```powershell
npx playwright test tests/e2e/native-save-roster.spec.ts \
  -g "mode-4 slot 3 resumes through sortie" --workers=1
```

## Remaining boundary

The selected-party and conditional reinforcement slots are built from the live
party choice rather than the static snapshot, so their full dynamic matrix is
not claimed by this test. A live native post-sortie-to-`S_45` state trace would
strengthen the oracle for those slots and for the following turn/scene events.
The main enemy formation, queue transition, map selection and activation order
are now verified.
