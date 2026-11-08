# Native UI controller batches

This batch closes the remaining value-level UI controllers around the native
list, rich-edit, menu and unit-information dialogs.

The identified `0x00460000..0x0047FFFF` native function region now has no
unregistered entries. This is a registration/dependency milestone; the
resource-specific presentation checks and the `partial` host boundaries listed
below remain tracked separately.

## Dialog and list controllers

| Address | Port | Evidence |
| --- | --- | --- |
| `0x461CB0` | `nativeRunItemDialog461cb0` | `00461cb0.c` |
| `0x461D18` | `nativeRunUiDialog461d18` | `00461d18.c` |
| `0x4632B1` | `nativeImageControlWindowProc4632b1` | `004632b1.c` |
| `0x463442` | `nativeImageControlWindowProc463442` | `00463442.c` |
| `0x463691` | `nativeListItemWindowProc463691` | `00463691.c` |
| `0x463811` | `nativeRichEditMouseProc463811` | `00463811.c` |
| `0x4638F9` | `nativeHitTestRichEdit4638f9` | `004638f9.c` |
| `0x4639D7` | `nativeFormatRichEditParagraphs4639d7` | `004639d7.c` |
| `0x463A66` | `nativeDrawRichEditItem463a66` | `00463a66.c` |
| `0x4644A6` | `nativeHitTestListCursor4644a6` | `004644a6.c` |
| `0x464599` | `nativeSetListRowColor464599` | `00464599.c` |
| `0x4649AF` | `nativePaintListRows4649af` | `004649af.c` |
| `0x464A97` | `nativeSaveListDialogProc464a97` | `00464a97.c` |
| `0x464E90` | `nativeActivateListMouse464e90` | `00464e90.c` |
| `0x465053` | `nativeListParentProc465053` | `00465053.c` |
| `0x4651F7` | `nativePaintListSeparators4651f7` | `004651f7.c` |
| `0x465225` | `nativeListCapturedMove465225` | `00465225.c` |
| `0x4652B9` | `nativeRouteListMouse4652b9` | `004652b9.c` |
| `0x465839` | `nativeOpenListPopup465839` | `00465839.c` |
| `0x466340` | `nativeConfirmListSelection466340` | `00466340.c` |
| `0x466388` | `nativeRefreshListSelection466388` | `00466388.c` |
| `0x4670B5` | `nativePaintSelectedListItem4670b5` | `004670b5.c` |
| `0x467721` | `nativeOpenSelectedListItem467721` | `00467721.c` |

The native list notification codes `-0x6C`, `-0x65` and `-8`, search-item
state message `0x102C`, selected-state request `0x102B`, control IDs
`0x564/0x566..0x569`, and mouse/capture branch order are retained.

`0x4644A6` is registered as partial because its successful return is the
unassigned native stack slot `[ebp-0x24]`; a live capture is required. Failure
branches still return `-1`, and all cursor/list side effects are preserved.

## Item dialog controllers

| Address | Port | Evidence |
| --- | --- | --- |
| `0x467E57` | `nativeLayoutItemColumns467e57` | `00467e57.c` |
| `0x467EF5` | `nativeConfirmItemRecord467ef5` | `00467ef5.c` |
| `0x467F2E` | `nativeLayoutItemColumns467f2e` | `00467f2e.c` |
| `0x468028` | `nativeLayoutItemColumns468028` | `00468028.c` |
| `0x4683EF` | `nativeSelectItemDetail4683ef` | `004683ef.c` |
| `0x4684CC` | `nativeAdjustItemQuantity4684cc` | `004684cc.c` |
| `0x46878A` | `nativeLayoutItemColumns46878a` | `0046878a.c` |
| `0x468834` | `nativeHandleSelectedItem468834` | `00468834.c` |
| `0x4688EB` | `nativePromptItemQuantity4688eb` | `004688eb.c` |
| `0x468B3E` | `nativeLayoutItemColumns468b3e` | `00468b3e.c` |
| `0x468BD1` | `nativeChangeSelectedItemQuantity468bd1` | `00468bd1.c` |
| `0x468D7E` | `nativeConsumeOwnedItem468d7e` | `00468d7e.c` |

The column arrays, selection replacement, quantity maximum
`99-current-count`, item-table stride `0x19`, list message `0x1015`, dialog
value `0x475`, and purchase/consume writeback order remain native.

## Menu viewport

`0x473C61`, `0x473E33`, `0x4740E5`, `0x4741DF` and `0x47371D` are now
ported. The ports retain the 16-pixel scrollbar strip, 8-pixel centered
text arithmetic, `0x14` row height, `0x13/0x11` border passes, press/release
capture, row-drag scan, page scroll and `0x42C600` wait calls.

## Treasure catalog controls

`0x470036/470103/47018C/47026D/47072D/4708F1/470C62/470DF3` are registered
for the treasure grid. The ports preserve dialog reparenting, the `0x415`
title controller, the `0x565` color pane, item mouse capture/release,
three-column/six-row grid construction, all eight rectangle expansion
directions, scroll-range clamping, `0x32 / columns` page arithmetic and
scrollbar command mapping.

`0x4684CC/4688EB` preserve the selected-item quantity limits and list
visibility updates. Item definitions remain resource data; the host does not
select item semantics or inventory decisions. The `0x4688EB` three-read
quote is shared with the application adapter, so resource `327` shows the
same `(99 - held) / money` purchase limit that the native controller later
enforces. Confirming the resource-320 dialog executes `0x4688EB` for stock and
cash writes; a browser E2E buys two item 87 records for `200` cash and checks
stock `0 -> 2`, cash `500 -> 300`.

The generic numeric presentation is now hosted from original resource `320`.
The Canvas uses the measured `226x119` outer and `210x80` client rectangles,
draws controls `1436/1437/1438/1/2`, and stores the selected value in the same
`NativeMenuController` bytes initialized by `0x46DD57`. Input updates call
`0x46DE9C -> 0x46E1AC`; accepted results go through `0x46E32E`. The modal
transaction now executes `0x46DD57 -> 0x46DC1C -> 0x46DFA0`, with Canvas
supplying only the dialog creation, control-message and window sinks. The
Win32 modal return remains represented by
`BattleCanvas.showNativeNumericDialog(): Promise` so item and shop commands
can remain asynchronous event-driven callers.

The title/menu dialog resource `193` is also hosted directly from its measured
`219x182` outer and `203x143` client rectangles. Controls `1027/1028/1058/1059`
map to new game, load progress, environment settings and end game. Canvas
pointer dispatch returns those original command IDs to the application host;
no replacement HTML menu is used in the normal presentation path.

The shop resources `327`, `328` and `329` are now hosted from their measured
`606x380`, `606x377` and `492x380` outer rectangles and `590x341`, `590x338`
and `476x341` client rectangles. Canvas draws the original control IDs,
labels, money field, portrait/equipment controls, single tab/list surfaces,
buttons `2/1027/1028`, and native item columns. Buy uses column types
`0/4/5/11/9`, equipment uses `0/3/1/2/5/8`, and sell uses `0/5/11/9`;
headers, row values, colors, selection and scrollbar rendering go through the
ported `0x466548`/`0x46776A` item-column host contracts.
Resource `328` no longer substitutes the complete 104-item catalog. Its rows
are enumerated from the native 200-slot three-byte inventory at common-record
`+0x13`, excluding `0xFF` slots and consumable categories `>= 0x3F`; level and
experience come from the selected triple. A browser E2E seeds two equipment
entries plus one consumable and verifies that the equipment page contains only
the two equipment rows.

Selecting an equipment row now executes the registered
`0x468D7E -> 0x407907 -> 0x40C6EA -> 0x468CDC -> 0x407D78` chain. The class
eligibility gate and item-slot class come from the native item-table record;
the displaced equipment is retained in the 200-slot pool before the selected
triple is written to common-record equipment offset `+0x2E`. A browser E2E
places a level-3 weapon in inventory and verifies that clicking the equipment
row writes `{itemId:0, level:3, experience:10}` to the player weapon slot.
Resource `327` equipment purchases use `0x4684CC` for the native price prompt
and `0x40DC23` cash subtraction, followed by `0x40D79C` insertion into the
200-slot pool. A browser E2E buys the first equipment row with cash
`1000 -> 500` and verifies one level-1 item record is inserted.

Presentation is not the complete shop transaction chain. The `329` consumable
sale path opens the native resource-320 quantity editor and executes
`0x46B479`; its stock decrement, row/count branches and `0x40DBED` cash write
are covered by a browser E2E. Resource `327` consumable purchase now executes
`0x4688EB`, including the native quantity quote, stock increment and
`0x40DC23` cash subtraction. Resource `327` equipment purchase executes
`0x4684CC` and inserts through `0x40D79C`; resource `328` equipment selection
executes `0x468D7E`. The Canvas host now instantiates `46CE1C`, `46CEA9` and
`46CF36` for resources `327/328/329`. Opening sends `WM_INITDIALOG`, Escape
and close send `WM_COMMAND(2)`, teardown sends `WM_DESTROY`, and list page
notifications are forwarded through `46AA02`/`46B7CE`. The remaining boundary
is the concrete child-controller behavior behind those registered procedures'
virtual slots and notification payloads.

Shop and strategy-detail keyboard cancellation now follows Win32 dialog
semantics: `Escape` is delivered as `IDCANCEL/WM_COMMAND(2)` through the
existing modal close path. A browser E2E opens both resource `329` and resource
`285`, presses `Escape`, and verifies both view states are removed.

Shop list keyboard selection follows native ListView navigation: `ArrowUp`,
`ArrowDown`, `PageUp`, `PageDown`, `Home` and `End` move the selected row and
keep it inside the visible scroll window; `Enter` dispatches the selected row
through the same action callback as a mouse click.

Strategy detail resource `285` is now hosted at its measured `269x222` outer
and `263x216` client rectangles. The name, effect label, MP, icon and
description come from the same 70-byte effect definition and IMSG magic block
used by `0x46FA85`; `HITAREA.E5` and the newly exported `EFFAREA.E5` supply
the two shape previews through the native `0x41C330/0x425B50` indices.
Right-clicking a strategy row opens this detail over the strategy menu and
closing it restores the list. The entry now executes the native bounded
selector `0x47008D` and resource dispatch `0x46D098`; the Canvas implements
their `dialogBox(0x11D, parent)` host sink. The `0x46FA85` data controller also
runs through a headless host adapter: it populates the original controller
offsets, decompresses both E5 containers, writes the 4 KiB HitArea/EffArea
buffers, and emits the name/effect/MP/description controls consumed by Canvas.
The `0x46D0F8` WindowProc now defers to the registered `0x46D22E`
object-message dispatcher for initialization, cancellation, control colors,
paint, owner draw, window-position, refresh, `WM_COMMAND` and `WM_DESTROY`.
The dispatcher preserves the native `0x46F9BA -> 0x46FA85` initialization
order and keeps the `0x40E2F0` EndDialog result distinct from the `0x470036`
hide/reparent/destroy callback.
The detail object is now built by the native `0x472960` descriptor constructor
and destroyed through `0x4729C0`; this includes the embedded image controller
at `+0x2028`, its `0x486F10` lifecycle vtable and the shared subclass-registry
binding. Canvas supplies the paint/refresh sinks, while the detail controller
supplies the initialization sink. The item-detail host now executes
`0x46F9BA` cursor/owner placement, routes `WM_COMMAND(2)` through
`0x40E2F0`, executes `0x470036` on `WM_DESTROY`, calls `0x46E81F` for
drag/set-cursor messages and `0x47252B` for temporary-surface refresh. GDI
text, control painting and the confirm-button hit surface remain browser
drawing/input sinks. Construction, subtree binding, outer routing, entry and
close command flow are no longer placeholder host state.

## Auxiliary UI thread

`0x47C2AA/47C2FF/47C5B4/47C647/47C66B` are registered for auxiliary UI thread
creation, priority setting, `47C32A` wait pumping, the `0x384000` resource
load and the fatal `42B5F0(1)` branches. The ports now use the native dword
state at `+0/+4/+8/+18/+20`, the registered `0x47C32A/47C39A` predicates and
the same local file-state identity through `0x403320/418F5C/419167/4192C5/
418F49`. Thread, file and buffer operations remain explicit platform sinks,
without a remaining `partial` boundary.

## Unit information and object lifecycle

`0x476ADF/476B85/47753D/4775C6/477697/477794/4782E6/478553/478641` are
registered as partial unit-window procedures. `0x479954/4799B0` now preserve
the native 0x200-entry dword roster table, leading-slot reset and reuse path
without a partial boundary; `0x479BD9/479BF1` also preserve the roster-hide,
toolbar-recreate and three-window close sequence. The `0x47AFF0` through
`0x47B230` nested object constructors/destructors preserve section offsets
`+0x18/+0x4C/+0x50/+0x80/+0xB4/+0xE0/+0xF8` and their original teardown order.

The final value-region entries include application-window creation
`0x475264`, toolbar child updates `0x475E67/475FC7/476029`, terrain overview
initialization `0x46C53B`, treasure-grid layout `0x470E93`, and palette-layer
reset `0x47CF49`. Their platform, resource and indexed-surface sinks remain
host-owned; all registration addresses and native branch order are present.

## Verification

The batch is covered by:

- `tests/unit/ui-window-controller-bootstrap.test.ts`
- `tests/unit/ui-lifecycle.test.ts`
- `tests/unit/ui-object-lifecycle.test.ts`
- `tests/unit/menu-viewport.test.ts`
- `tests/unit/unit-info-window-procs.test.ts`
- `tests/unit/treasure-window-procs.test.ts`
- `tests/unit/thread-ui.test.ts`
