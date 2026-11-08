# Native small wrapper batch

The following wrappers delegate to already ported native logic:

| Address | Behavior |
| --- | --- |
| `0x42AA80` | roster element init through `0x42AAB0`, then word `0x3000` and byte `+4 = 0` |
| `0x42C88D` | common-record word query at `0x4B0770 + 2` |
| `0x42FA20` | reverse-destroy twelve `0x18`-byte objects starting at `base + 8` |
| `0x4268CC` | identity selector to character table or fixed `0x4A1100` record |
| `0x426ABD` | current roster index `0xFFFF -> 0x80` and `0x426AA8` pointer |
| `0x4519E6` | surface-read forwarding to `0x47E251` |
| `0x45573C` | camera cell targets from `+0x48/+0x4C`, stepping through `0x454CEF` |
| `0x4031E8` | indexed pointer-record state predicate at `+0x10` |

`tests/unit/small-wrapper-batch.test.ts` checks the tag write, reverse loop,
identity thresholds, clipped surface read and every committed camera step.

The startup wrapper `0x4267D6` calls `0x4267E5`, which invokes
`0x42AA80(0x004A1100)`. Both the S_00 state constructor and the shared
S_01-S_57 scenario prefix constructor now materialize that write in live
native memory: word `+0 = 0x3000` and byte `+4 = 0`. This is the record
`0x4268CC` selects for generic identities and the pointer source consumed by
`0x42AAD0`. Unit tests assert the memory bytes directly for S_00 and S_01 so a
port-only wrapper cannot mask a missing startup side effect. The production
browser E2E `tests/e2e/native-startup-identity.spec.ts` independently checks
the live page memory at `0x004A1100` for both the default S_00 entry and a
direct S_01 scenario load.
