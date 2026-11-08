# Native DLL export semantics

The six shipped DLLs expose only 22 named entry points. Four modules are
resource-only image providers and export no functions:

| DLL | Exports | Resource count | Role |
| --- | ---: | ---: | --- |
| `Cmdicon.dll` | 0 | 4 | 16x16 command icons |
| `Itemicon.dll` | 0 | 210 | 16x16/32x32 item icons |
| `Mapatr.dll` | 0 | 28 | map attribute images |
| `Mgcicon.dll` | 0 | 62 | 16x16/32x32 magic icons |

All four share the same `.text` SHA-256
`e48333d5c7e7e1fc3e420d4070c8b94f25f258cf14be84d46582b9ecc3c002ff`;
their differences are resource sections, not separate gameplay controllers.

## AutoDLL.dll

| Export | RVA | Semantics |
| --- | ---: | --- |
| `dummy` | `0x12A0` | Single `RET` compatibility stub |
| `ASave` | `0x12B0` | Conditional host hook; branches to `0x44E1D3` or applies ASave control bytes and jumps to `0x44E6EE` |

`ASave` is a patch/injection trampoline, not a save-file codec. Save
serialization remains in `Ekd5.exe`.

## Koeicda.dll

Four exports resolve the `MP3Serv` window and post a control message:

| Export | RVA | Message | Argument |
| --- | ---: | ---: | --- |
| `CDAudioPlayTrack` | `0x1110` | `0x1979` | track ordinal |
| `CDAudioStop` | `0x1160` | `0x1980` | zero |
| `CDAudioPause` | `0x10F0` | `0x1982` | zero |
| `CDAudioResume` | `0x1140` | `0x1983` | zero |

Each returns 1 even when the MP3Serv window is absent. The other sixteen
exports (`CDAudioClose`, `CDAudioEjectMedia`, drive/track/query/open/initialize/
terminate variants, and `CDAudioPlay`) all share RVA `0x1180`, whose complete
body is `mov eax, 1; ret`. They are compatibility stubs and must not be
assigned a richer behavior.

Machine-readable data is in `data/mappings/native-dll-exports.json`.

The regenerated classified graph is in `analysis/dll-rizin-inventory.json`,
`analysis/dll-calls.csv`, `analysis/dll-function-inventory-audit.json` and
`analysis/dll-callgraph-summary.md`. It contains 515 functions and 1,866 call
sites: 1,373 direct module calls, 14 direct calls to local helper blocks, 459
resolved imported API calls and 20 calls through runtime function-pointer
memory slots. No call site remains unclassified. The four icon/map resource
modules have identical function inventory hashes, so they are one
resource-loader implementation with different resource sections.
`npm run inventory:dll` and `npm run audit:dll-functions` reproduce the
inventory and audit.


The 20 indirect-memory call sites are initialization-checked CRT/API slots,
not unresolved gameplay functions. The initialization routines load these
addresses with `GetProcAddress`; their corresponding names are visible at the
load sites:

| Module | Slot | Runtime target |
| --- | ---: | --- |
| Resource DLLs | `0x10005cfc` | `user32!MessageBoxA` |
| Resource DLLs | `0x10005d04` | delayed wide-message dispatcher used after the ANSI path |
| `AutoDLL.dll` | `0x1000a180` | `FlsSetValue`, falling back to `TlsSetValue` |
| `AutoDLL.dll` | `0x1000a184` | `FlsFree`, falling back to `TlsFree` |
| `AutoDLL.dll` | `0x1000a45c` | `user32!MessageBoxA` |
| `Koeicda.dll` | `0x10008968` | `FlsGetValue`, falling back to `TlsGetValue` |
| `Koeicda.dll` | `0x1000896c` | `FlsSetValue`, falling back to `TlsSetValue` |
| `Koeicda.dll` | `0x10008c44` | `user32!MessageBoxA` |

Windows-version selection and the delayed ANSI/wide branch remain host API
semantics, not gameplay decisions. All internal game/resource call sites are
classified, so the DLL call-graph boundary is closed for direct and known
initialized-pointer dispatch.
