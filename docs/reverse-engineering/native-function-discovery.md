# Native function discovery supplement

The Ghidra export in `docs/native-main/functions.tsv` is not treated as a
closed function population. A Rizin cross-check was run against the same
`Ekd5.exe` (SHA-256
`199b1b67cf966ead46c49b430b9aab84bdc7d4f0e8dfa8e0ebeec5da280b01e0`) with:

```powershell
rizin -q -c "aaa" -c "aflj" -c q C:\Users\40902\Desktop\sanguozhi\Ekd5.exe
```

Rizin reports six non-overlapping function entries absent from the Ghidra
export. Each has a direct call site into the claimed entry:

| Address | Bytes | Incoming direct call |
|---|---:|---|
| `0x41947e` | 6 | `0x41942c` |
| `0x481330` | 132 | `0x41950b` |
| `0x482230` | 22 | `0x4815d4`, `0x4821ea` |
| `0x482430` | 45 | `0x48238d` |
| `0x482de0` | 318 | `0x481936` |
| `0x482f20` | 69 | `0x482de8` |

The machine-readable supplement is
`data/native/discovered-functions.json`. The function index builder merges it
with the Ghidra export, making the current baseline 2749 known functions rather
than 2743.

`0x41947e` is also directly established by its six bytes:
`b8 01 00 00 00 c3`, equivalent to returning the 32-bit value `1`. It is
ported as `nativeConstantOne41947e`.

## Boundary correction

Ghidra gives `0x44e0d9` a length of 254 bytes, ending at `0x44e1d7`. The
function contains a direct branch from `0x44e10c` to `0x44e702`, which is its
`mov esp,ebp; pop ebp; ret` epilogue. No additional function entry begins in
the intervening bytes according to Rizin. The index therefore applies a
documented body correction to 1581 bytes, ending at `0x44e706`, without adding
a new function count.

The same instruction-boundary check corrected three additional truncated
bodies:

| Function | Ghidra bytes | Corrected bytes | Evidence |
|---|---:|---:|---|
| `0x42b95e` | 199 | 203 | `0x42b9cb -> 0x42ba27` reaches the final `pop ebp; ret` |
| `0x480de0` | 124 | 129 | `0x480e03 -> 0x480e5c` reaches the common epilogue |
| `0x4817e0` | 372 | 416 | `0x481973 -> 0x481966` reaches the loop before `0x481980` |

## Remaining limit

The executable-region audit is a conservative screen, not proof that the
current population is exhaustive. It currently covers 528453 of 544256
file-backed `.text` bytes, leaving 15803 unassigned bytes. The generated report
classifies alignment, pointer tables, and candidate code separately:

- `data/native/native-code-region-audit.json`
- `docs/reverse-engineering/native-code-region-audit.md`

New candidates must still be confirmed by a function boundary plus evidence
of a direct or indirect entry before they are added to the index or ported.
