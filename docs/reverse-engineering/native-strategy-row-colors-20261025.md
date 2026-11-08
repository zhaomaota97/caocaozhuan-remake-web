# Native strategy/list row colors (2026-10-25)

## State construction

`0x463BAD` initializes the strategy popup controller dwords used by the list
row painter:

| Offset | Value | Role |
| ---: | ---: | --- |
| `+0x28` | `0x1000013` | even-row background |
| `+0x2C` | `0x1000015` | odd-row background |
| `+0x30` | `0x100001E` | even-row text |
| `+0x34` | `0` | odd-row text |
| `+0x38` | `0x10000AA` | selected background |

`0x464599` reads the ListView selected state with `LVM_GETITEMSTATE(index, 2)`.
The controller's availability query controls the unavailable branch:

- selected and available: white text, `+0x38` background;
- selected and unavailable: `0x1000018` text, `0x1000014` background;
- unselected and available: alternating `+0x30/+0x34` text and
  `+0x28/+0x2C` background;
- unselected and unavailable: `0x1000018` text with the alternating
  background.

`0x4646AF` then selects the brush, fills the row and draws a white top edge
plus the native column separators. Odd rows use the `0xA4A0A0` separator;
other rows use `0xC0C0C0`.

## Palette resolution

The PMPALET loader copies the high nibble of each resource component into
`DAT_00497770`. `0x40AA39` then expands that byte with `value << 4`. For index
`0xAA` the extracted resource bytes are `9D 11 60`, so the runtime entries are
`9 1 6` and the expanded request is `#901060`, not `#D01000`. All 115 extracted
UI palette resources have the same high-nibble values for these entries:

| Index | RGB |
| ---: | --- |
| `0x13` | `#E0E0E0` |
| `0x15` | `#C0C0C0` |
| `0x1E` | `#202020` |
| `0xAA` | `#901060` (pre-brush request) |
| `0x14` | `#D0D0D0` |
| `0x18` | `#909090` |

The odd-row text value is the literal COLORREF `0`, not palette index zero, so
it remains black. Run `npm run verify:ui-list-palette` to validate the
resource corpus and expected colors.

## Web alignment

`0x40AA39` does not paint the request color directly. It first remaps the
48x48 indexed brush, and `0x40AD27` tiles the result. A live native resource
325 capture measured the output. With `DAT_00497770[0xAA] = 09 01 06`, the
selected brush shades are `#1271AA/#11689D/#106090`; the palette request
`#901060` and the former `#D01000` assumption are not final row pixels.

`0x4646AF` owns four global tile objects, including `DAT_004b6168` for normal
even rows, `DAT_004b6274` for normal odd rows and `DAT_004b6380` for selected
`0x10000AA` rows. Strategy, roster and resource-325 list controllers therefore
share the same three brush surfaces when they pass these color values. Canvas
now invokes the native row state selector and paints the full captured surface.
E2E checks final canvas pixels; unit tests cover selected/unavailable/even/odd
branches and every source index in the 2,304-pixel pattern.

The live Strategy command trace
`analysis/live-startup-20261028-220358/events.jsonl` records the resource-282
ListView immediately after command `1288`: `selectedItem=-1`, `focusedItem=-1`
and `itemStates=[0]`. The first row therefore opens with the normal even brush,
not the selected brush. Arrow/Home/End navigation selects a row only after the
user moves the list cursor. The row/background phase is anchored in dialog
client coordinates, while the SysHeader32 face uses the separate 48x48 system
face (`#FFFFFF/#F0F0F0`), not the list's `#FFFFFF/#F4F4F4/#E0E0E0` brush.

MgcIcon image-list entries are the DLL resources `100 + index * 2` for the
16px list and `101 + index * 2` for the 32px list. The strategy byte `+0x10`
is the image-list index itself. Resource 282 and resource 285 therefore use
separate small/large maps; multiplying the record byte by two again selected
the next strategy icon.

## Shop/equipment-list hover

The separate `0x46A1A3` shop list row callback starts with
`background=0x1000013` and `text=0x100001E`. It tests the cursor with
`LVM_HITTEST` and, only while the pointer is over the row, switches to
`0x10000AA` (`#901060` before brush remap) with white text. `LVS_SELECTED` is
not consulted in this
callback.

The callback initializes the same two-by-five tile objects (`DAT_004b66a8` and
`DAT_004b67b4`) and calls `0x40AD27` with the same normal/selected colors.
Canvas now paints those tiled surfaces, clears the pointer state on leave and
retains selection only as a controller/result state. The E2E covers normal,
hover, pointer-leave and selected-then-leave states and stores
`s00-shop-row-hover.png`.

The same callback reads no ListView pressed or focused item state. Pressed and
focused therefore add no distinct face unless the pointer hit-test selects the
hover branch. For scrolling, `0x46A1A3` passes `topIndex * itemHeight` as the
vertical tile origin to `0x40AD27`, while the horizontal origin remains
ListView-local. Web uses the control-local `DRAWITEMSTRUCT.rcItem` phase
`(0, itemIndex * 16)`, not Dialog `borderX/borderY`. S00 checks both the first
visible row and the final scroll-extreme row.

## Roster list

`0x479C45` constructs the resource-186 controller by calling `0x463BAD`, then
installs vtable `0x487700`. In that table, `+0x18 -> 0x464599`, `+0x20 ->
0x472DC0` (`item >= 0`) and `+0x2C -> 0x47A64F`.

`0x47A64F` queries `LVM_GETITEMSTATE(item, LVIS_SELECTED)`, calls the shared
row-background routine, then formats the eleven roster cells. Selected rows
therefore use the same captured selected brush as the strategy list, with white
text; normal rows use its alternating even/odd brush. Special cell colors
`0x80` and COLORREF `0xFF0000` are preserved as dark red and blue instead of
being discarded.

Canvas now tracks `rosterSelectedRow`, updates it on a row click, resets it on
group/sort refresh, and renders through the native row selector and roster-row
painter. E2E checks the selected roster brush and stores
`s00-roster-selected-row.png`.

## Item overview

`0x475620` creates the two resource-325 subcontrollers. Their vtable is
`0x487580`; `+0x18 -> 0x464599`, `+0x20 -> 0x472DC0` and `+0x2C -> 0x46C7A0`.
The row painter therefore uses the same native background selector before it
draws the item icon, name and twelve item columns.

Canvas now keeps a tab-local `itemSelectedRow`, resets it when switching
weapons/items, updates it on a list-row click, and uses the native row selector.
Live resource-325 captures provide the actual brush result. Normal even rows
use pattern colors `#FFFFFF/#F4F4F4/#E0E0E0`; odd rows use
`#E2E2E2/#D1D1D1/#C0C0C0`; selected rows use
`#1271AA/#11689D/#106090`. These are tiled with the captured 48x48
system-face indices at the row origin. Pressed is identical to selected, and
disabled does not change the selection face. Special cell colors still override
the row text color. Run `python tools/verify-native-list-surface-strips.py` to
compare a complete 48x15-clean interior strip of every surface against the
native captures; its sixteenth row is the native separator. The same verifier
compares the complete `461x237` ListView crop and proves that hover, pressed,
selected, scrolled and disabled captures are byte-identical, while differing
from normal.

E2E checks the selected pattern pixel, then verifies that switching tabs clears
the selection. The Web capture is `s00-item-overview-selected.png`; the native
oracle images are `native-dialog-1457-list-*.png` in
`native-live-ui-states-20261025/`.

## Battle item menu

Resource 242 is opened by `0x46EBA9 -> 0x46D098`. The earlier claim that its
controller dispatches rows to `0x46A1A3` was incorrect: the only static callers
of `0x46A1A3` are the shop controllers. Resource 242 instead routes
`WM_DRAWITEM` through generic list controller `0x464A97` to row painter
`0x46776A`. The configured column types are `[0, 4, 11]`: image plus item name,
item category and stock. The vtable's `0x4670B5` wrapper applies the shared
`0x464599/0x4646AF` selected/even/odd background before the three text columns.
The 18-pixel row advance is therefore intentional.

`tools/capture-native-item-menu.py` populates the native template and records
normal, selected and pointer-hover fixtures. The template-only fixtures share
one hash and show that the system control itself has no hot-hover color.
`0x46776A` likewise contains no pointer-hover branch; it reads
`LVIS_SELECTED` and availability before drawing. Canvas now draws the native
three-column row with a 16x16 item icon, name, category and stock at an
18-pixel advance. Pointer hover remains an input state without changing row
pixels. The browser E2E verifies pixels before, during and after hover and
stores `s00-item-menu-hover.png`.

The controller-list differential also found and corrected two row-painter
defects. Row text was two pixels above the native `0x464D62` origin, and the
stock column ignored `0x46776A`'s `right = left - 5 + columnWidth` geometry.
Non-selected text now uses the parity colors selected by `0x464599`
(`0x100001E` for even rows and zero for odd rows) instead of a fixed black
color. With the native three-row stocks `3/2/1`, all 27 name/effect/stock
foreground ink masks match at zero differing positions. The focused-selected
row uses the shared native row painter as well; its white name/effect/stock
foreground masks also match at zero differing positions.
`npm run verify:item-menu-rows` pins the native controller-list hash and
per-cell bounds. The controller capture is not a full background RGB oracle
because its probe-process palette differs from the battle palette, so shared
background surfaces remain covered by the live resource-325 capture.

The controller-less probe cannot establish the focused selected pixels, so
that remains an explicit boundary rather than being inferred from the fixture.

## Boundary

Resource 325 supplies the live final-pixel oracle. The shared global tile
objects and identical controller color inputs establish that strategy, roster,
shop and item-menu rows use the same normal/even/odd/selected surfaces. A
forced-unavailable native capture supplies the fourth `DAT_004b648c` surface:
pattern indices 20/21/22 become `#F5F5F5/#E2E2E2/#D0D0D0`. Direct live captures
of every popup geometry remain open, as do arbitrary row colors outside these
four captured controller inputs.
