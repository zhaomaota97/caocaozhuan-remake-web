# Native unit information dialog port

The Web unit information dialog is populated from the native character and
actor records:

- name: `0x407757`, filtering ASCII digits and copying at most 15 bytes;
- actor slot: `0x477ADC`, requiring runtime mode 3, nonempty actor status at
  `+0x0C`, and a matching unit id;
- class label: the original `0x48BEA8` pointer table exported in
  `data/mappings/native-class-names.json`;
- level and experience: character bytes `+0x2C` and `+0x2D`;
- portrait index: `0x4075A7`;
- affiliation code: actor byte `+0x05`, normalized to zero outside `0..3`.

The browser modal now paints the controls from dialog resource `166` and child
pages `178/179/200/205/284` rather than using free-form panels. The five tabs
come from `0x478F7B`; `0x4790DA` selects the matching child dialog. Group boxes,
labels, edit/static rectangles and buttons use the measured dialog bases from
the executable. Multi-line tab placement follows the native
`TCS_MULTILINE|TCS_OWNERDRAWFIXED` style.

The filled values include the native name, affiliation label, class, level,
experience, HP/MP, money, portrait, strategy list and equipment/ability pages.
The portrait is rendered from the captured 64x80 `FACE.E5` bank. The active
palette follows the battle scene path `0x44D092`: `SPALET.e5` entry
`state.mapId`, falling back to the captured `PMPALET.e5` entry 0 only when that
entry is unavailable.

Portrait placement follows `0x460863`: the portrait window is parented to
dialog control `0x434`, that control is centered around the 64x80 portrait
with the native two-pixel margin, the portrait is moved to `(0,0)`, and
`ShowWindow(5)` runs last. Win32 parent/position calls remain host adapters.

Ability-page movement uses `0x476987 -> 0x40727B`. The `0x40727B` base is
the class movement byte plus equipment attribute 7, capped at `255`. When the
fielded actor's `+0x1D` tier is four or greater, the value is increased by two
and rendered with the original `%u ( +%d )` form rather than a plain number.

The strategy child page is resource `200`; its `SysListView32` control `1313`
occupies `(12,2,119,228)` inside the `144x231` child dialog. It uses the same
three columns as the native strategy menu:

- column 0: strategy name;
- column 1: effect label resolved through `0x43E320`;
- column 2: MP cost resolved through `0x425AD0`.

Rows use the measured 16-pixel native report height. The page keeps its own
scroll offset, accepts wheel input only while the pointer is over the list,
and draws the native scrollbar only when the strategy count exceeds the visible
row capacity. Unavailable rows use the native dark-red `0x00000080` text color.

The equipment child page is resource `179`. `0x476EAB` reads the item id from
character bytes `+0x2E + slot*3`, the level from
`+0x2F + slot*3`, and equipment experience from `+0x30 + slot*3`.
Controls `1391/1394/1397` receive the original full labels
`武器∶ %s`, `护具∶ %s`, and `辅助∶ %s`; an empty slot uses the native `无`
argument. The `Itemicon.dll` image-list index is item byte `+0x13` through
`0x472C70` (all 104 original definitions store their item id in this byte).
The Canvas now builds the icon URL from that index rather than the item
category.

Controls `1422/1423` are owner-drawn equipment experience bars, not item-name
fields. `0x477697` feeds slot experience and denominator `100` into
`0x4613F3/0x46146F`; the Canvas draws the measured bar rectangle from those
native values. The exact GDI/ImageList sprite bank remains the host drawing
boundary.

The history child page is resource `205`. `0x4783C1` obtains the low twelve-bit
unit id through `0x409500`, then `0x40BFE8 -> 0x40BF56` copies a fixed 200-byte
record from `IMSG.E5` entry `unitId + 0x1C2`. The generated
`native-unit-info-messages.json` fixture preserves all 174 blocks and their GBK
bytes. The Canvas draws the biography into control `1446` with native wrapping.

When character byte `+0x2A` is zero, `0x41A190` enables the battle record.
Controls `+0x27` and `+0x29` are formatted with the original GBK string
`出击数 %2d  撤退数 %2d` into control `1486`; otherwise the field remains
empty.

The traits child page is resource `284`. `0x477B62` draws the `UNIT_MOV.E5`
class/unit frame in control `1018`, and reads the class hit-area index from
class byte `+0x01` through `0x44F9A0`. All sixteen 64x64 8-bit indexed
`HITAREA.E5` masks are exported under `public/assets/native-extracted/Hitarea`;
the selected palette-rendered mask is centered in control `1449`. The class
description comes from `0x40BFC6 -> 0x40BF56`, IMSG block
`classId + 0x15E`, and is drawn with native wrapping in control `1446`.

The traits text controls come from the original `0x1B`-byte class-growth
record. `0x4095C0` checks equipment capability bytes `+9 + index*2`;
controls `1448/1447` use the original `剑/枪/弓/棍/炮车/扇/宝剑` and
`铠甲/衣服` label table, with `--` when no class capability is present.
`0x4095A0` supplies the five aptitude bytes `+2..+6`, rendered through
`地下/C/B/A/S` in controls `1140/1377/1009/1378/1379`. `0x40B8B0` supplies
class movement at record byte zero for control `1380`. The registered partial
`0x477B62` port produces these values; GDI image composition remains in the
Canvas drawing sink.

The status control uses `0x478A0F` directly, including status-mask order,
attribute modifiers, action-complete state, and its exact spaces. See
`unit-info-status-text.md`. Equipment effect text uses the verified
`0x40C812 -> 0x4621BB -> 0x461EF3 -> 0x462005` chain from
`equipment-effect-text.md`.

Opening and closing remain host behavior. Exact GDI stock-control metrics
remain an explicit host drawing boundary; dynamic status and equipment-effect
strings are no longer invented in the Canvas.
