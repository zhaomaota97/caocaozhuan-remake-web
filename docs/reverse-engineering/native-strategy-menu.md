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

Right-clicking a selected strategy row enters resource `285`. Its
`0x46FA85` fields are sourced from the same effect definition: name, effect
class byte `+0x0F`, MP byte `+0x0E`, target shape byte `+0x0C`, effect shape
byte `+0x0D`, icon byte `+0x10`, and the IMSG block at `0x96 + effectId`.
The browser host renders the measured `269x222` dialog and uses the extracted
`HITAREA`/`EFFAREA` E5 containers for the native `0x41FB35/0x41FC89`
decompression path. `0x46FA85` writes the decoded 4 KiB buffers into controller
offsets `+0x24` and `+0x1024`; Canvas reads those buffers for the two range
previews.

Resource `285` is published only after both range previews are available. The
host now awaits `HITAREA` and `EFFAREA` before assigning the strategy-detail
view, and a generation token cancels a pending open after close or replacement.
A held-network E2E verifies that the modal state remains absent while
`HITAREA` is pending and appears only after the native 4 KiB resource is ready;
the existing resource-285 lifecycle/range test remains green.

## Dynamic window client geometry

`0x465FF9` resizes resource 282 from its nominal `248x293` window to the
row-dependent geometry. For two strategies it still reserves the native
five-row minimum, producing the live `248x158` window and `242x152` client
captured in
`docs/reverse-engineering/native-live-ui-states-20261025/action-menu-template/resource-282-live-client-20261028.png`.

The Web renderer correctly used the dynamic `248x158` window for outer
geometry but continued filling the template's nominal `242x287` client face.
That painted roughly 129 extra white rows below the real popup, while the
transparent HTML control layer remained at the native 158-pixel height. The
client dimensions now derive from the dynamic window size by preserving the
template's native non-client delta.

The `real S00 strategy popup follows the dynamic resource-282 client` E2E
opens the menu through the real selected-unit and movement transaction. It
requires matching `248x158` Canvas and DOM bounds, two native strategy rows,
and exact equality of map pixels below the popup before and after opening.
