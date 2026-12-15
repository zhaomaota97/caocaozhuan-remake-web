# Mechanical source baseline

All seven shipped modules now have recoverable instruction source under
`desktop-native/recovered/`. The source records every instruction byte and its
decoded address. MASM assembles the source without the reference executable,
and the resulting `.text` sections are required to match the reference by
SHA-256 and exact length.

The module templates under `desktop-native/recovered/templates/` contain the
PE containers, resources, import/export tables, data and relocation tables with
every executable section byte replaced by zero. A separate gate rejects any
template that still has a non-zero byte in an executable section. The build
therefore obtains all executable code from recovered source, not from a shipped
module, while preserving the original resources as permitted by the goal.

`tools/build_recovered_modules.py` then reconstructs all seven modules from the
assembled source and code-free templates. Its acceptance condition is that each
rebuilt module has the exact reference file size and SHA-256. This proves
machine-code equivalence for every module and provides the error-free baseline
from which functions can be promoted from instruction source to C++ without
guessing.

This baseline is intentionally not presented as hand-decompiled C++. It is the
allowed assembly-source stage. Later C++ replacements must pass the same
differential harness before they can replace any byte-verified assembly
function.

## Acceptance evidence

Run the complete reproducibility gate from the repository root:

```powershell
python desktop-native/tools/run_desktop_acceptance.py
```

The command emits `desktop-native/acceptance/desktop-acceptance.json`.
Completion requires every rebuilt module size and SHA-256 to equal its
reference module and the staged resource tree digest to equal the reference
resource digest.
