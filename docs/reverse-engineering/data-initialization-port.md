# Native DATA.E5 initialization port

Evidence:

- `docs/native-main/pseudocode/0041b51e.c`
- `docs/native-main/pseudocode/0041b606.c`
- `docs/native-main/pseudocode/0041b639.c`
- `docs/native-main/pseudocode/0041b666.c`
- `docs/native-main/pseudocode/0041b6cf.c`
- `docs/native-main/pseudocode/0041b72f.c`
- `docs/native-main/pseudocode/0041b78f.c`
- `docs/native-main/pseudocode/0041b7ef.c`
- `docs/native-main/pseudocode/0041b84f.c`
- `docs/native-main/pseudocode/00408be3.c`
- `docs/native-main/pseudocode/0040c537.c`
- `docs/native-main/pseudocode/004093ef.c`
- `docs/native-main/pseudocode/0040948a.c`
- `docs/native-main/pseudocode/0040dcce.c`
- `docs/native-main/pseudocode/0040af77.c`
- `docs/native-main/pseudocode/0040b088.c`

## Initialization order

`0x41B639` calls the recovered initialization routines in this exact order:

| Address | DATA.E5 entry | Destination | Count | Record input/output |
| --- | ---: | --- | ---: | --- |
| `0x41B666` | 0 | `0x4A1B68` | 512 | `0x20` to `0x48` |
| `0x41B6CF` | 1 | `0x4A1140` | 104 | `0x19` to `0x19` |
| `0x41B72F` | 3 | `0x4ABFA0` | 53 | `0x1B` to `0x1B` |
| `0x41B78F` | 4 | `0x4AE4E0` | 27 | `0x3C` to `0x3C` |
| `0x41B7EF` | 2 | `0x4AEB68` | 58 | `0x24` to `0x28` |
| `0x40B088` | SVCMN.E5S byte `0x6B` | logo mode | 1 | patch |
| `0x41B84F` | 5 | `0x4AF4C0` | 68 | `0x46` to `0x46` |

Every table loader enters through `0x41B51E`, which initializes the temporary
read context, opens the named E5 container, invokes the indexed read wrapper
`0x41C350`, closes the resource handle through `0x4192C5`, and performs the
second close through `0x4032D0`. The browser supplies file bytes and handles;
container indexes, decompression, parser cursors and writeback stay native.

## Record layout details

`0x408BE3` copies twelve bytes, conditionally writes the identity dword and
flags byte, expands stat and equipment fields, and writes its two dword fields
at `+0x04` and `+0x1C` as full 32-bit values. Consequently bytes `+0x06/+0x07`
and `+0x1E/+0x1F` are zeroed even though the source values are 16-bit. The
routine preserves the native caps of 500 HP and 250 at `+0x20`.

`0x40C537`, `0x4093EF`, `0x40948A`, `0x40DCCE` and `0x40DDAF` retain their
individual write order and cursor returns. `0x41B51E` treats an output size of
zero as failure, matching the caller's boolean test.

## Validation

`tests/unit/data-initialization.test.ts` loads the original `Data.e5` and
checks the item and class-growth destinations byte-for-byte against the
captured native tables. It also checks the expanded character fixture,
record parser widths and caps, the `0x41B639` loader order, missing-container
failure, and logo-mode persistence branches.

## Entries 6-9

Entries 6-9 decode to the following fixed sparse record shapes:

| Entry | Decoded bytes | Repeated record size | Record count |
| ---: | ---: | ---: | ---: |
| 6 | 8704 | 17 | 512 |
| 7 | 1768 | 17 | 104 |
| 8 | 1156 | 17 | 68 |
| 9 | 1218 | 21 | 58 |

Every non-zero record contains the same four-byte sequence `D6 D5 B6 CB`
followed by zero padding. All recovered literal calls to loader `0x41B51E`
use entries `0..5`; the live new-game/story probe also requested only `0..5`.
Therefore entries 6-9 are retained as unreferenced/reserved data in this
shipped executable. No gameplay semantics are assigned because no loader,
population target or runtime consumer was observed.
