# Effect-record field comparison

`0x4653A9` is the effect-list comparison adapter:

| Mode | Compared field |
| ---: | --- |
| `0` | raw list indexes |
| `1` | effect-record byte `+0x0F` |
| `2` | effect-record byte `+0x0E` |

The implementation invokes the already ported `0x43E320` and `0x425AD0`
accessors in first-record/second-record order. Unknown modes return zero,
matching the original function's fallthrough.
