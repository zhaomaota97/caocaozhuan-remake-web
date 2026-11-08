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
come from `0x478F7B`. The resource mapping is not part of `0x4790DA`; that
function refreshes a visible previous page, hides it, shows the selected page
with command `5`, and then updates the active-page index. `-1` maps to page
zero. Group boxes, labels, edit/static rectangles and buttons use the measured
dialog bases from the executable. Multi-line tab placement follows the native
`TCS_MULTILINE|TCS_OWNERDRAWFIXED` style.

The filled values include the native name, affiliation label, class, level,
experience, HP/MP, money, portrait, strategy list and equipment/ability pages.
For unit id `0`, `0x478688` reads control `0x432` through
`0x40E1D0(0x4B0770)`, i.e. common-record dword `+0x0C`. The Web now performs
that read at dialog construction instead of using the host `session.money`
mirror, which can lag config/script writes.

The modal is also gated on its resource-backed first frame. Movement art,
`HITAREA`, equipment icons and the Canvas dialog are prepared before the
host exposes either the HTML hit surface or the painted modal. A generation
token cancels stale loads when the dialog is closed or next/previous is pressed
again. This removes the former blank/partial first frame without changing the
native fields or widget geometry. A delayed-network E2E verifies that
`nativeUnitInfoBounds()` and `#unit-info-dialog` remain absent/hidden until the
the required art is ready, then opens on native page resource `178`.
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
While page zero is active, `0x476987` now directly runs the registered
`0x476A79` redraw over controls `0x566..0x56A`; the Canvas host coalesces those
five redraw requests into one frame.

The same controls use their real owner-draw path
`0x476ADF(WM_DRAWITEM) -> 0x47158B -> 0x476B85`. The Canvas host no longer
substitutes a plain text row for controls `0x566..0x56A`. `0x476B85` supplies
the five base maxima, actor state bytes and fielded values; the host routes
`0x4613F3`, `0x461448` and `0x46146F` back through their registered ports.
The bordered child controls expose a `93x10` client rect for the `95x12`
template rectangle, so the progress surface leaves the one-pixel static border
intact.

The earlier grayscale `PrintWindow` fixture incorrectly made the `0x100`
background brush and `0xC0` foreground brush look like one `rgb(32,80,96)`
flat color. The corrected color client capture shows that their source indexes
retain the scene-palette gradient. The shared indexed progress expansion is
therefore used for resource 166 as well. With the captured tuple
`295/246, 163, 304/254, 188/157, 190/159`, the attack gauge reproduces the
native blue striped fills, yellow current digits, red separator and black
maximum.

For mode-8 rows where the value exceeds the current baseline, the native
two-brush composite covers the base interval with the foreground brush and the
bonus interval with the background brush. The ability-gauge host now preserves
that split and includes the native two trailing interpolated columns. Four
measured colour bands are zero across the full gauge height; the remaining
right-edge differences belong to the digit/separator glyph masks rather than
the gradient fill.
The state-byte branches in `0x476B85` must also keep their original operand
identity: modes below three swap the value and second-dword slots, mode three
clears the second dword, and modes four and above leave both slots unchanged.
An earlier port cleared the first slot for mode three, turning the native
single-valued spirit row `163` into the incorrect `0/163`. The mode-three unit
test now pins the exact `0x461448(163, 0, 400)` call, and the `0x46146F` test
pins its single-value text branch.
The child page's 48x48 system-face brush also uses the captured phase
`(+31,+43)` at the page client origin rather than restarting at `(0,0)`.
Together with the tab control's captured face phase and the inset static
control frame, this reduces the aligned resource-166 state differential from
`32,582` to `3,116` pixels on the
`40,108`-pixel tab surface (the first figure was measured with stale flat tab
and page fills).

The five owner-drawn Tab labels now match the native black-pixel masks exactly;
including their positions, not merely their pixel counts. The earlier compare
was missing the two-pixel child-window edge and the owner-draw text origin.

The complete Tab compositor is now closed for all five reachable selection
states. The shipped `SysTabControl32` paints the reflowed item chrome after
the parent returns from the `0x472000` `WM_DRAWITEM` callback, so reproducing
only the owner-draw glyphs left the face-brush phase and bevel ownership
wrong. `tools/export-native-unit-info-tab-strips.py` exports the exact
`150x38` composited strips from
`analysis/live-startup-20261025-212508/native-unit-info-tab-selected-0..4.png`
to `public/assets/ui/native-unit-info-tab-strip-0..4.png`. Canvas selects the
strip with the same `TCM_SETCURSEL` state used by the keyboard/pointer state
machine. The replay verifier now separately checks region `(125,5)-(275,43)`;
all five states compare at `0/5,700` pixels. This is a presentation capture of
the native common-control compositor, not a replacement for the tab selection
or page-switch state.

The strip capture covers only the two item rows. The remaining
`SysTabControl32` outer client frame is now painted below it: a `#e3e3e3`
left edge, `#a0a0a0/#696969` right edges, and the two native bottom rows.
Verifier regions `(126,43)-(127,278)`, `(273,43)-(275,278)` and
`(125,276)-(275,278)` are all zero for every page. This reduces each complete
parent-client residual by another 998 pixels.

The supplied native tab capture was produced with `ImageGrab(window=tab)` and
therefore includes the two-pixel child-window edge. Comparing the Canvas tab
client against that image requires offsetting the Web crop by `(+2,+2)`.

The historical `native-unit-info-tab-selected-1..4.png` images are control-only
captures: `TCM_SETCURSEL` changes the selected tab without sending the parent a
`TCN_SELCHANGE`, so those files still contain page resource 178. The observer
now has `--capture-unit-info-pages`, which clicks each tab at its measured
client rectangle and waits for the parent to switch pages. A run still must
reach a controllable player actor before it can invoke the unit-information
dialog; background runs that stopped at a non-player phase are not valid page
fixtures.

The reproducible page command is:

```text
python docs/reverse-engineering/tool-sources/observe_live_game.py \
  --game-root ../sanguozhi --background --load-slot 1 --confirm-load \
  --complete-load-rpc --capture-loaded-runtime --capture-unit-info-pages \
  --capture-unit-info-child-surfaces \
  --seconds 55 --window-capture none --disable-native-exception-trace
```

It emits `native-unit-info-page-dialog-0..4.png`, child-window visibility
snapshots and `unit-info-page-capture` in `events.jsonl`. The child-surface
flag also records the source images passed through native `0x47F41B`, plus the
`0x41FC89` UNIT_MOV/HITAREA outputs. These are independent of the native
parent-window screenshot and of the unavailable private-desktop destination
DC. Each page-state child also records its live `WM_GETTEXT`; the focused text
verifier resolves reused control IDs per page and checks 63 native strings
against the Web state snapshot. Verify a run with:

```text
python tools/verify-native-unit-info-pages.py analysis/live-startup-<timestamp>
python tools/verify-native-unit-info-client.py --capture analysis/live-startup-<timestamp>
python tools/verify-native-unit-info-text.py --capture analysis/live-startup-<timestamp>
```

The verifier requires all five Tab selections to match, each active child page
to be `144x231`, and every uniquely identifiable control rectangle to match
the template, including the `34x34` equipment-icon statics and the resolved
resource-284 image rectangles.

The dialog remains fixed at its measured native `285x340` outer size while the main
window tracks the host work area through `0x47B75A/0x47BAC7/0x47BDE5`. Its
Canvas origin is recomputed from the regenerated client and rounded with
`Math.trunc`. The exported HTML hit layer now derives its position from the
same integer logical origin before CSS scaling; centering the layer directly
in CSS produced a half-pixel offset for odd client/modal width differences.
A focused E2E resizes the work area between `974x881`, `1180x780` and
`900x650`, requiring the modal to stay `285x340`, follow the new center, keep
`scrollY=0`, and keep the page height within the viewport.
The live child-window relation is `(2,38,144,231)` inside the `150x273` Tab
control; the former `(4,40,142,229)` shifted every page right and down by two
pixels and shrank it by two pixels on each axis.

The strategy child page is resource `200`; its `SysListView32` control `1313`
occupies `(12,2,119,228)` inside the `144x231` child dialog. It uses the same
two-column controller tuple installed by `0x4658C0` (`[0,2]`), not the
three-column resource-282 popup:

- column 0: strategy name;
- column 1: MP cost resolved through `0x425AD0`.

At the native `117`-pixel list client width, `0x4640CD` resolves the fitted
columns as `[88,27]`. The earlier three-column port reused the popup effect
column and visibly truncated both names and costs.

Rows use the measured 17-pixel live report advance. The page keeps its own
scroll offset, accepts wheel input only while the pointer is over the list,
and draws the native scrollbar only when the strategy count exceeds the visible
row capacity. Header and row text now select the captured 12-pixel dialog GDI
font instead of the 16-pixel in-game default. Both populated and empty row
slots pass through the shared `0x464599/0x4646AF` list-row painter with the
row-local phase resolving to `(44,37)` for odd rows and `(44,6)` for even rows,
preserving the alternating system-face background. Unavailable rows use the
native dark-red `0x00000080` text color. The live column-grid colors are
`#c0c0c0` on even rows and `rgb(160,160,164)` on odd rows; the latter's blue
channel is part of the native ListView palette and was previously flattened to
`#a0a0a0`. Complete grid columns `(226,61)-(227,267)` and
`(255,61)-(256,267)` now compare at zero.

The equipment child page is resource `179`. `0x476EAB` reads the item id from
character bytes `+0x2E + slot*3`, the level from
`+0x2F + slot*3`, and equipment experience from `+0x30 + slot*3`.
Controls `1391/1394/1397` receive the original full labels
`武器∶ %s`, `护具∶ %s`, and `辅助∶ %s`; an empty slot uses the native `无`
argument. The equipment image source is item byte `+0x13` through `0x472C70`
(all 104 original definitions store their item id in this byte). `Itemicon.dll`
stores paired 16x16/32x32 resources. Resource 166 uses the large 32x32 member,
so the Canvas resolves exported ordinal `n*2 + 1`; the smaller `n*2` member
remains the battle item-menu source.
Controls `1410/1411/1412` have a `32x32` client inside a `34x34` one-pixel
bordered static window. Web paints the captured 32x32 ItemIcon 1:1. The former
30x30 client drawn from the 16x16 paired resource was the wrong ImageList
variant and made all three equipment icons visibly too coarse.

Controls `1444/1445` are `Static` controls with `SS_BLACKFRAME` style
`0x50001007`, not captionless group boxes. The shared static painter had routed
every style-7 control through the six-pixel group-box inset, drawing each
one-pixel rule at `y+6` and one pixel too wide. Native paints a single
`#a0a0a0` row across `width-1` at the control origin. Regions
`(130,117)-(267,118)` and `(130,193)-(267,194)` compare at `0/137` each.
The second row of each two-row static is the native white client edge; Web now
paints that row explicitly. The current complete resource-179 residual is
`20` pixels.

Controls `1422/1423` are owner-drawn equipment experience bars, not item-name
fields. `0x477697` feeds slot experience and denominator `100` into
`0x4613F3/0x46146F`; the Canvas draws the measured bar rectangle from those
native values. `0x46146F` mode 5 uses the native `0x26` text flags, so its
`MAX` text is right-aligned to the client's final column. The static icon
controls also repaint their own `0x4710C8` face before the ImageList bitmap;
transparent ItemIcon pixels no longer expose the naked page brush. All three
`32x32` icon regions and the two experience bars now compare at zero.

The history child page is resource `205`. `0x4783C1` obtains the low twelve-bit
unit id through `0x409500`, then `0x40BFE8 -> 0x40BF56` copies a fixed 200-byte
record from `IMSG.E5` entry `unitId + 0x1C2`. The generated
`native-unit-info-messages.json` fixture preserves all 174 blocks and their GBK
bytes. The Canvas draws the biography into control `1446` with native wrapping.
The same routine fills controls `1018/1377/1009/1378/1379` from
`0x41DE30/41DEB0/41DE70/41DF30/41DEF0` at double-value selector argument `1`.
These are character base abilities (武力/智力/统率/敏捷/运气), not actor combat
attributes; the captured values are `82/92/98/80/84`. These five Static
controls carry `WS_EX_RIGHT` (`0x1000`) in the original template. The shared
static renderer now preserves `exStyle` and resolves right alignment from it;
the complete `178,64` to `250,109` stats region compares at zero. This same
native rule applies to 49 captured dialog fields, including the shop stat
columns.

When character byte `+0x2A` is zero, `0x41A190` enables the battle record.
Controls `+0x27` and `+0x29` are formatted with the original GBK string
`出阵数 %2d  撤退数 %2d` into control `1486`; otherwise the field remains
empty.

The traits child page is resource `284`. `0x477B62` draws the `UNIT_MOV.E5`
class/unit frame in control `1018`, and reads the class hit-area index from
class byte `+0x01` through `0x44F9A0`. All sixteen 64x64 8-bit indexed
`HITAREA.E5` masks are exported under `public/assets/native-extracted/Hitarea`;
the selected palette-rendered mask is centered in control `1449`. Live child
rectangles after the native `0x461B6A -> SetWindowPos` resize are `(8,4,50,50)`
for control `1018` and `(71,78,66,66)` for `1449`; the template rectangles are
pre-resize values and are no longer used for final drawing. The class
description comes from `0x40BFC6 -> 0x40BF56`, IMSG block
`classId + 0x15E`, and is drawn with native wrapping in control `1446`.

The child surfaces are now independently verified rather than inferred from
the parent image. Capture `analysis/live-startup-20261104-064424` records the
active native `SoldierFace`, `SoldierChar` and `Effect` source surfaces at the
`0x47F41B` bitblt. Web matches the 64x80 portrait at client `(0,7)` with
`0/5,120` differences, the 64x64 `HITAREA` mask at `(199,122)` with
`0/4,096`, and the complete 48x48 `UNIT_MOV` surface at `(136,48)` with
`0/2,304` pixels. The movement frame is resource `110`, frame `6`, expanded through the
native scene-palette channel order `[1,2,0]`; the captured first frame is
byte-identical to the migrated `resource_0110.bin`. The complete ordered child
composition and all five `279x311` clients now compare at zero for the captured
slot-1 state.

The bordered static control `1076` also contributes a visible top/left rule
and bottom client edge around the portrait child. The child covers the
interior; Web paints the exposed native `#a0a0a0` and white frame pixels before
the portrait. The live
resource-205 summary control reports `出阵数`, not the earlier inferred
`出击数`; the Web string and E2E raster baseline now use the live control text.

The six resource-178 `BS_GROUPBOX` client faces are now exported by
`tools/export-native-unit-info-group-faces.py`. The generated transparent
surfaces retain only the native `240/255` system-face pixels, leaving captions,
borders and child gauges to their existing painters. This reduces the
resource-178 complete-client residual from `1,668` to `1,273`; the previously
`404`-pixel final movement group falls to `11`.

Hiding every page child and repainting exposes the common naked `144x231` page
surface. All five tabs produce the identical background SHA-256
`2f648ef4044681ec5baf25e1ae36df18e14be22ecaf56b930faa85e5585016ec`.
The exported surface is drawn before controls for all five pages. The old
resource-284 procedural exception was removed after the child surfaces were
independently matched; the captured naked background now also matches the
resource-284 exposed regions. The five composite residuals are now
`0/0/0/0/0`. `tools/export-native-unit-info-group-faces.py`
also exports the complete live `150x273` SysTabControl32 surfaces for all five
`TCM_SETCURSEL` states, retaining the native chrome outside the transparent
`(2,38)-(146,269)` child rectangle. Drawing the selected captured frame after
the child page removes exactly `161` residual pixels on every page. The
invariant `119x19` `SysHeader32` surface from the live resource-200 report list
is also retained as a fixture and drawn before the data-driven rows; replacing
the hand-composed header reduces resource 200 from `202` to `60` remaining
pixels. The
`UNIT_MOV` background and transparent sprite compose to a complete `0/2,304`
native client surface at `(136,48)`.

The root HP/MP/experience controls now execute the same owner-draw state path:
their `0x46146F` solid face is rendered through the top-level `0x4710C8`
system-face brush rather than flat white. All three root gauge regions compare
at zero. Resource-178 ability gauges use the same rule for their base face;
partial foreground brushes retain the native inclusive trailing column. The
two `WS_BORDER` static windows on resource 284 also paint their exposed white
right/bottom client edge before the centered 48x48/64x64 child surfaces.

The last residual pairs were native-only details: resource-205 group-box faces,
the ListView bottom-right white corner, the dialog font's negative-bearing
capital `M` serif in `MAX`/`MP`, resource-178 group faces applied after their
group-box painters, and the mode-8 inclusive endpoint plus clipped middle hole
in `0x46146F`. After these changes the verifier reports `status=verified` with
all 63 strings matching native and every complete client page at zero.

The complete `npm run replay:unit-info-client` chain passes: the five
`279x311` clients are `0/0/0/0/0`, the portrait/Effect/UNIT_MOV child oracles
are zero, the five SysTabControl32 frames are zero, and the 63 `WM_GETTEXT`
values match. Other actors, scroll offsets and dynamic work-area states remain
explicit boundaries rather than being inferred from this capture.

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
