# Desktop source reconstruction plan

## Objective

Produce a Windows 32-bit C++ source tree that builds replacements for
`Ekd5.exe` and the runtime DLLs without depending on their original executable
code. The rebuilt program must be black-box indistinguishable from the shipped
program in the canonical environment.

## Evidence hierarchy

1. Runtime call, state, draw and audio traces from the shipped modules.
2. Original machine instructions and Ghidra P-code.
3. Checked-in reverse-engineering fixtures and differential records.
4. Decompiler pseudocode, used only as a readable aid.
5. Human explanation, never used alone to claim parity.

## Milestones

1. Reference lock: hashes, PE metadata, imports, exports, resources and a
   complete function ledger.
2. Buildable Win32 shell with the original compiler ABI and no Web or Electron
   dependency.
3. Startup and message-pump equivalence through the first unchanged rendered
   surface.
4. First-scenario story and battle differential closure.
5. Full menu, battle, save/load and audio differential closure.
6. All scenario and ending paths.
7. Final self-contained rebuild and acceptance report.

Every milestone is reported in terms of verified observable boundaries. Code
generation or decompiler coverage alone is not completion.

