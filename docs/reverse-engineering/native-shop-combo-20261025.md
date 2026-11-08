# Native shop ComboBox (2026-10-25)

## Native path

Resources `327` and `328` contain control `1098` with class atom `133`
(`ComboBox`) and style `0x50210023`: `CBS_DROPDOWNLIST |
CBS_OWNERDRAWFIXED`. This differs from KANKYOU control `1488`, which is a
standard `CBS_DROPDOWNLIST`.

`0x469C60` populates the control through `CB_ADDSTRING (0x143)` for every
character accepted by `0x41A190`, selects item zero with `CB_SETCURSEL`, and
sets a 12-pixel owner-draw item height. `0x469ADC` implements controls
`0x403/0x404` as ComboBox `CB_GETCURSEL/CB_SETCURSEL` moves of `-1/+1`.
`0x469ECB` handles `CBN_SELCHANGE`, reads the selected character pointer,
refreshes the equipment preview and updates the item row state.

## Web correction

Web previously fixed the shop character to slot zero, enumerated only loaded
battlefield actors and drew control `1098` as a generic sunken panel. It now:

- scans all 174 character records `0..0xAD` through `0x41A190`, preserving
  native character-record order independently of battlefield actor slots;
- enables the existing previous/next buttons from the selected index;
- rebuilds character, equipment, portrait, HP/MP, attributes and movement from
  the selected `0x48`-byte record and its three equipment triples;
- passes the selected character-record index into the equipment transaction,
  so resource `328` also equips reserve characters;
- draws the native owner-draw ComboBox drop-button pixels.

`tools/export-native-shop-combo.py` extracts the shared 19x24 drop-button
region from the resource-327/328 reference captures into
`native-shop-combo-button-{327,328}.png`. S00 hashes that region against the
native image. The equipment-shop E2E selects the second character and verifies
that the owned item lands in that character's equipment slots.

The same exporter now retains the complete blank 150x24 resource-327/328
control faces as `native-shop-combo-field-{327,328}.png`. Web draws that exact
captured face, including its non-client-like top shadow and drop arrow, then
overlays only the selected character name. S00 compares the complete control
outside the text rectangle against the captured source and reports zero
mismatching pixels.

Resource-328 selection now follows `0x46BC8D` before entering `0x468D7E`:
the selected inventory row is reset through `0x40D4F3`, `0x468CDC` examines
the selected character rather than the common inventory record, and the
displaced character triple is inserted through `0x40D79C` before the new
triple is written through `0x407D78`. A separate E2E exposes character record
`0xA8`, selects it from the real drop-down, equips an inventory item, and
verifies both the new character triple and the returned old triple.

The Canvas also delivers the actual CBN_SELCHANGE `WM_COMMAND` for control
`0x44A` into `0x469ECB`. The bridge now supplies the selected native character
record, common record, 200-slot item attributes and captured `Face.e5` bytes,
rather than running the preview against zero placeholders. The 58 descriptors
for `0x4AEB68` are loaded from the migrated `Data.e5` entry 2 through the
native `0x40DCCE` parser before the shop bridge is opened.

`tools/capture-native-shop-combo-dropdown.py` fills the owner-draw control with
four test items, sets `CB_SETITEMHEIGHT(-1, 14)`, opens it with
`CB_SHOWDROPDOWN`, and captures both the parent and the real `ComboLBox`. The
captured list is `150x66`, corresponding to four 14-pixel rows plus 5-pixel
top/bottom borders. Web now uses that geometry for the expanded list, tracks
hover by row and commits a row click through the same character-selection
callback. Off-screen capture leaves no window visible.

The expanded-row renderer now follows the `0x46A1A3` owner-draw branches
instead of a blue browser hover fill. `0x46A1A3` first fills the complete
150x14 DRAWITEM rectangle with the button-face brush and then calls
`PatBlt(WHITENESS)`, so normal rows are pure white across the full control
width, not a `normalEven` list-pattern tile or a horizontally inset row.
Hovered rows still use the `0x10000AA` selected surface with white text. Each
row draws the character name, the two native separator lines, and the class
name. The equipment-tier rule from `0x468C7D` switches non-hovered class text
to native COLORREF `0x80`. S00 compares the rendered rows against the captured
native PNGs and requires every native-white background pixel and the exact
`x=70` separator to remain unchanged.

`tools/capture-native-shop-combo-row.py` now starts the original executable in
the background, creates resource 327, populates native character records, and
rasterizes three rows through the original GUI font. The manifest captures
`0x46A1A3` geometry/colors together with the `0x47130C` shadow policy: the
first label width is 60 pixels, the separator is at `x=70`, the class starts at
`x=77`, normal text is exactly `#000000`, the tier override is exactly
`#800000`, and the captured glyph ink occupies `y=1..12`. S00 now checks that
Web name/class x-bounds and colors match those native rows.

## Verified composite rows

The `ComboLBox` chrome, row height, background surfaces, text colors, text
x-geometry and native font metrics now have direct captures. The standalone
process materializes all three complete `0x46A1A3` background-plus-text rows
through a dedicated 32-bit DIB. The captured ComboBox font is SimSun with
`LOGFONT ((height=-12,width=0,weight=400,charset=0x86))` and TEXTMETRIC
`(height=12, ascent=10, descent=2, internalLeading=0, externalLeading=2,
maximumWidth=12)`.

The shared dialog glyph atlas ended at row 10, so the capture now builds a
dedicated 337-entry ComboBox atlas from the control's actual `WM_GETFONT`
through the same row renderer. `nativeCapturedComboGDIGlyph` uses 12x12 masks
with the native six-pixel text-cell advance. The complete Web `150x14` rows
now match all three native PNGs byte-for-byte, including rows 11-12 and the
shadow pixels. S00 performs full RGBA equality for every row.

## Open boundaries

Candidate enumeration and reserve-character equipment writes are no longer
open boundaries. The bridge executes the native CBN_SELCHANGE preview path
with the real record and resource tables.
## First-frame resource gate

The native shop child is created only after its DIB-backed portrait and item
icons are available. The browser host now awaits the character portrait and
all unique row/equipment icon URLs before assigning `shopView` and drawing the
window. A generation token prevents a delayed previous open from replacing a
newer shop or reopening after close. A held-image E2E confirms that
`nativeShopState()` is absent while a native item icon is pending, then opens
resource `327` only after the icon request completes.

Generation cancellation also covers rejection: if an older shop image request
fails after a newer open has started, it resolves the old open operation with
`false` and cannot close or replace the newer dialog. Only a failure belonging
to the current generation closes the shop bridge and reports the resource
error. A focused E2E aborts the stale request and verifies resource `327`
remains visible.
