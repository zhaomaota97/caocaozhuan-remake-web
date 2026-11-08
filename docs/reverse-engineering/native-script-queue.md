# Native script queue closure

This batch reconstructs the script queue chain used by `0x44C601`:

```text
0x44C601
  -> 0x4180C1
     -> 0x4100A1
     -> 0x41084E <-> 0x4105A8
     -> 0x417ED2
        -> 0x410273
           -> 0x481280 _memcmp
           -> 0x47C74E DdeClientTransaction
```

## Interpreter state

The state object remains byte-addressed with the original dword fields at
`+0x04/+0x08/+0x0C/+0x10/+0x14`, row count `+0x24`, queue-ready flag `+0x28`,
pending flag `+0x2C`, row/data flags `+0x30/+0x34`, and the assigned buffer
handle at `+0x20`.

`0x4105A8` and `0x41084E` are mutually recursive. Their return codes `0` through
`5` are propagated unchanged. Callback result `2` latches the current read word
at `+0x10/+0x14`; callback result `4` performs the native second callback
before re-entering the nested advance; results `7`, `8` and `9` preserve the
original branch flags. Reaching the `0x40FC87` row boundary clears `+0x28` and
returns `4`.

The live `0x492F90` snapshot from `live-startup-20261017-194421` starts with
the vtable pointer `0x00486610`. Static bytes at that address identify the
queue callbacks exactly: `+0x00=0x41023C`, `+0x08=0x4109EF`,
`+0x0C=0x418C00` and `+0x10=0x418C20`. `nativeCreateScriptQueueHost` binds
those callbacks to the state record instead of deriving queue transitions in
the browser host.

`0x4100A1` now uses the actual interpreter state rather than the previous
high-level predicate model. It retries `+0x10` through vtable `+0x0C`, runs
vtable `+0x08` until result `3` for every row, snapshots the five state dwords
starting at `+0x04` only for accepted rows, rejects snapshots with negative
coordinates, and calls `0x42B510` on both exits. The previous predicate helper
is retained only as `selectEexBranchModel` for already-decoded presentation
data.

## EEX installation

`0x410273` validates the `EEX\0` magic and enforces header kind `< 2`;
kind `1`, subtype `> 2` is rejected. subtype zero installs the fixed body offset
`0x10`. Other headers walk the native `(uint16 tag, uint16 length, bytes)`
extension chain until tag zero. Type-one strings are sent through
`DdeClientTransaction` when the connection exists, and the terminal offset is
stored at `+0x30`.

`0x417ED2` derives `R_xx.EEX` or `S_xx.EEX` from common-record byte `+0x07`:
the high digit is `byte / 20`, the low digit is `(byte % 20) / 2`, and odd
selectors choose `S`. File open, allocation, full read, parse, close, free and
error message calls retain the original success/failure order. The failure
formats at `0x0048B3C4/0x0048B3DC` retain their native `%s` filename argument;
the allocation failure at `0x00486EF0` is `内存不足。`.

## Verification

`tests/unit/script-queue-advance.test.ts` covers the closed `+0x28` gate,
rewind/word consumption, result-code propagation, word latching, the complete
result-`4` reset chain, mode `3/4/7/9` branch state, the live vtable mapping,
fixed EEX headers, exact DDE arguments, native error formats and file cleanup
order. This closes `0x4100A1`, `0x4105A8`, `0x4109EF`, `0x410273`, `0x417ED2`
and `0x4180C1` at the registered-function level.

## Live new-game transition

`analysis/live-startup-20261029-201028` supplies the first end-to-end boundary
between the story and battle queues. After the real `R_00` choice sequence,
the native trace finishes the current EEX rows and opens `S_00.EEX` before the
map prefix. This matches `0x418C00 -> 0x4180C1` completion calling `0x418E30`
on the common record, incrementing `+7` from `0` (R_00) to `1` (S_00), then
calling `0x417ED2`.

Web now starts the ordinary new-game command through
`S00Session.runNativeNewGameOpening`. The method runs `R_00`, applies the
registered increment, derives the next filename through the native selector,
restores the captured mode-3 S00 checkpoint after the story scene, and runs the
normal battlefield opening in the same session. The focused E2E validates
`R_00.EEX@0 -> S_00.EEX@1`, no unsupported calls, and the native S00 actor,
terrain and occupancy fixtures. This closes the first queue transition only;
the slot-3 campaign path now closes `R_45 -> S_45` through sortie in
`mode4-slot3-battle-entry-20261030.md`; other story-to-story and save-loaded
battle-entry paths remain open.

The opposite boundary, `S_00 -> R_01`, is now closed for both manual and
allied-AI victory. S_00 branch `1/9` ends at opcode 13; `0x4143AE` returns
status 7, `0x418E30` increments common `+7` from selector 1 to 2, and
`0x417ED2` derives `R_01.EEX`. `runS00Victory` previously stopped after setting
the victory flags. It now performs the same status-7 load and resumes the
loaded campaign script after releasing the current message-pump turn. The
session transition trace records selector, filename and load-time money; the
focused victory E2E requires selector 2 / `R_01.EEX` with no continuation
error, and the allied-AI victory path passes as well.

The R_01 segment chain is now closed through the next battle entry. A
standalone mode-4 slot-6 load executes `R_01` segments `0:0` through `6:0`,
then waits at the opcode-7 `DAT_004AE4C0` sortie predicate. Selecting
segment `7/0` runs its opcode 13 termination, increments common `+7` from 2 to
3, loads `S_01.EEX`, and enters map 1. The test also checks all campaign-save
predicate branches and the S00 victory handoff after the resume-loop
correction. See `r01-s01-queue-handoff-20261101.md`.
