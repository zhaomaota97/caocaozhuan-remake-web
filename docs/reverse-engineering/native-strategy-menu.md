# Native strategy menu

The strategy list is dialog resource `282`. Its three `SysListView32` columns
are installed by `0x4654E1` from the original GBK string table:

| Column | String VA | String | Native format |
| ---: | --- | --- | ---: |
| 0 | `0x486B90` | `策略名` | `0` |
| 1 | `0x486B98` | `效果` | `2` |
| 2 | `0x486BA0` | `MP` | `1` |

The values above are file-addressed strings at `0x85D90`, `0x85D98` and
`0x85DA0`; the executable rebases them to the listed VAs.

`0x4655E5` paints each row. Column 1 calls `0x43E320`, which returns byte
`+0x0F` of the 70-byte effect definition. That byte indexes the string pointer
table at `0x48BD40`. The first entries are:

| Index | Native text |
| ---: | --- |
| 0 | `攻击(火)` |
| 1 | `攻击(水)` |
| 2 | `攻击(地)` |
| 3 | `攻击(风)` |
| 4 | `攻击` |
| 5 | `吸收HP` |
| 6 | `吸收MP` |
| 7 | `能力下降` |
| 8 | `防御下降` |
| 9 | `敏捷下降` |
| 10 | `士气下降` |
| 11 | `能力上升` |
| 12 | `防御上升` |
| 13 | `敏捷上升` |
| 14 | `士气上升` |
| 15 | `混乱` |
| 16 | `中毒` |
| 17 | `麻痹` |
| 18 | `禁咒` |
| 19 | `恢复HP` |
| 20 | `恢复MP` |
| 21 | `恢复状态` |
| 22 | `再次行动` |
| 23 | `气候变化` |

Column 2 uses `0x425AD0` for the MP value. The browser implementation now
uses the same three labels and the native effect byte instead of the resource
placeholder text `Name`.
