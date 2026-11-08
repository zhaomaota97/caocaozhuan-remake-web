# Native CRT startup and error port

This pass moved fourteen functions from the unsupported boundary to native
implementations. The browser host supplies only operating-system primitives and
storage; command-line parsing, environment-string traversal, code-page table
construction, handle-page state, error dispatch and handler state transitions
remain native code.

## Ported functions

| Address | Implementation | Evidence |
| --- | --- | --- |
| `0x482FD0` | `nativeBuildEnvironmentPointers482fd0` | `00482fd0.c`, disassembly |
| `0x4830C0` | `nativeInitializeCommandLine4830c0` | `004830c0.c`, disassembly |
| `0x483160` | `nativeParseCommandLine483160` | `00483160.c`, disassembly |
| `0x483370` | `nativeConvertEnvironmentStrings483370` | `00483370.c`, disassembly |
| `0x4834D0` | `nativeSetCodePage4834d0` | `004834d0.c`, disassembly, `0x48F3D0..0x48F4C8` |
| `0x4837D0` | `nativeBuildCharacterTables4837d0` | `004837d0.c`, disassembly |
| `0x4839C0` | `nativeInitializeFileHandles4839c0` | `004839c0.c`, disassembly |
| `0x483C40` | `nativeReportRuntimeError483c40` | `00483c40.c`, disassembly, `0x48F4D8..0x48F568` |
| `0x484C60` | `nativeDispatchMathError484c60` | `00484c60.c`, disassembly |
| `0x482DE0` | `nativeHandleMathException482de0` | original disassembly |
| `0x4817E0` | `nativeProcessEntry4817e0` | `004817e0.c`, disassembly |
| `0x481DF0` | `nativeDispatchCppException481df0` | `00481df0.c`, disassembly |
| `0x4820A0` | `nativeSearchCppCatch4820a0` | `004820a0.c`, disassembly |
| `0x482460` | `nativeCopyCppException482460` | `00482460.c`, disassembly |

The command-line implementation preserves the two-pass sizing/fill order,
synthetic argv dwords, DBCS lead-byte writes and all quote/backslash rules. The
environment path retains the original allocation, copy, pointer-table and free
order. Code-page construction uses the original table bytes and calls the
already-ported `0x484990/0x484690` locale functions.

## Disassembly corrections

Two earlier adapters were corrected against `Ekd5.exe` machine code:

- `0x482F70` returns the result of `0x482F90`; the Ghidra signature incorrectly
  declared the wrapper `void`.
- `0x482F20` searches runtime table entries by their `+0` exception code, while
  `0x484DE0` searches by their `+4` id.

## Registration state

No executable CRT entry remains unsupported. The process entry and C++ exception
functions receive captured native frame, exception record, descriptor and
callback inputs through explicit host interfaces. These host captures are
required evidence boundaries, not substitutes for native flow decisions.

## Verification

- `tests/unit/crt-command-line.test.ts`
- `tests/unit/crt-environment.test.ts`
- `tests/unit/crt-locale-tables.test.ts`
- `tests/unit/crt-startup.test.ts`
- `tests/unit/crt-math-error.test.ts`
- `tests/unit/crt-runtime-error.test.ts`
- `tests/unit/cpp-exception-copy.test.ts`
- `tests/unit/cpp-exception-search.test.ts`
- `tests/unit/process-entry.test.ts`

The complete unit suite is `241` files / `1689` tests. Port coverage remains
`2749/2749`, with all entries ported and zero partial or unsupported entries.
