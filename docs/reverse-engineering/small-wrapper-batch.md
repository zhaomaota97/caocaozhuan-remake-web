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

`tests/unit/small-wrapper-batch.test.ts` checks the tag write, reverse loop,
identity thresholds, clipped surface read and every committed camera step.
