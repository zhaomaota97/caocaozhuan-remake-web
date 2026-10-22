# Native action-menu port

The battle action dialog uses the original command identifiers and enable-state
offsets:

| Command | Native control | Enable flag |
|---:|---:|---:|
| Attack | `0x507` | dialog object `+0x34` |
| Strategy | `0x508` | dialog object `+0x38` |
| Item | `0x509` | dialog object `+0x3C` |
| Wait | `0x50B` | dialog object `+0x40` |

`0x45BADB` initializes and positions the dialog, writes `1` to `+0x40`, then
enables controls in `0x507`, `0x508`, `0x509`, `0x50B` order. The Web port now
uses that function for enabled state instead of independently deciding which
buttons to unlock.

`0x45BC23` maps `WM_COMMAND` values to the native result stored at menu `+0x04`:
`0x507 -> 1`, `0x508 -> 2`, `0x509 -> 3`, `0x50B -> 4`. It then invokes the
base window procedure. `0x45BAB4` writes the result before calling
`EndDialog(dialog,0)`, so the EndDialog result argument is not the selected
action value.

The Web action buttons now pass through this command mapping. The attack,
item and wait handlers consume the native result byte from the action-menu
state.

`0x45B930` now computes the native `0x30`-pixel cell position, including the
`0xFF` sentinel fallback. `0x45B9BB` preserves the left/right anchor formula,
window-height subtraction, viewport clamp, parent client-to-screen conversion
and final position call. The browser host supplies measured window and viewport
rectangles only.

`0x45BC05` now owns the final `0x46D098` call for action-menu resource
`0x117`, and `0x45E69A` preserves its completion tail through global
configuration byte `+0x04`. The browser remains event-driven, so the Win32
modal `DialogBoxParamA` call itself remains a host adapter boundary.

Four additional modal entries retain their exact parent fields, resources and
native dialog procedures:

| Address | Parent field | Resource | Procedure |
| --- | ---: | ---: | ---: |
| `0x4680B2` | `+0x54` | `0x145` | `0x46D00B` |
| `0x46A9CD` | `+0x04` | `0x147` | `0x46CE1C` |
| `0x46B799` | `+0x04` | `0x149` | `0x46CEA9` |
| `0x46C030` | `+0x04` | `0x148` | `0x46CF36` |

Each wrapper writes the parent dword before invoking `DialogBoxParamA` with
the controller itself as `lParam`.

The Web action-menu refresh now invokes `0x45B930` and `0x45B9BB` directly.
The previous `+8/-24` positioning estimate has been removed. The hidden
DPI-unaware resource measurement gives `83x116` client and `89x122` window
pixels, with controls at `y=2/23/44/69/95` and a height of `21`. The
`110x144/116x150` figures from an earlier report came from a DPI-aware
measurement and are not the canonical game-process geometry.

`0x45B9BB` reads the battlefield viewport width/height at view fields
`+0x14/+0x18`. The browser now supplies `BATTLEFIELD_VIEW_W/H`; using the full
Canvas dimensions changed the left/right anchor branch and bottom clamp.

The browser also now passes the embedded menu record (`frame + 0x24`) to
`0x45B9BB`. Passing the whole frame made the function read unrelated zero
fields at `+8/+0xC`, so the menu always fell into the left/top fallback.

The surrounding menu dialog lifecycle is now registered as well:
`0x46D00B` owns the flash controller lifetime, `0x46D0C8/0x46D3D2` create
resource `0x159`, `0x46D3F9` restores/destroys the transient dialog,
`0x46D207` releases the associated controller and `0x46D96F` restores the
companion window's parent. HWND creation/destruction and message dispatch
remain host services.

Additional entries `0x46D1D5`, `0x46DB13`, `0x46DB60` and `0x46DBFC` now
cover controller lookup, primary-button dispatch, parent-centered placement
with anchor clamping, and activation mode `10`.

Menu close/numeric/item formatting entries are also registered:
`0x46DD05` selects sound `9/10` before `EndDialog(1)`, `0x46DD57` initializes
the numeric editor thresholds, `0x46DDE0` selects item quantity formats
`0x486D88/0x486D68`, and `0x46DCBB` bridges the native fixed formatter to the
text renderer.

The remaining shared menu flow is now registered with its native state layout:
`0x46D4D7` owns the `0x300`-millisecond timer, cursor entries `10/11`, mouse
button state, close-message gating and `TranslateMessage`/`DispatchMessageA`
order. `0x46DC1C` keeps the nested flash controller at outer record `+0x0C`
and the mode/cursor fields at `+0x3C/+0x38`. The numeric controller chain
`0x46DE9C -> 0x46E1AC`, initialization `0x46DFA0` and result commit
`0x46E32E` preserve dialog control IDs `0x59C/0x59D/0x59E`, value wrapping,
digit limits, item-format selection and locked-item activation order.

Win32 timer, cursor, message-queue, control-window and GDI text sinks remain
host adapters. The browser currently has no generic numeric-dialog host wired
to these functions, so registering this controller chain does not claim that
every campaign numeric prompt is reachable in the Web presentation yet.

`0x46D43A` now renders menu text lines on surface `20`, starting at y `0x1F`
with a `0x14` stride and stopping at y `0x5B` or the first null byte. The host
line sink returns the consumed GBK byte count used to advance the cursor.

Transparent HTML hit targets are now derived from resource `279`'s measured
`nativeRectPixels` plus `nativeClientOriginPixels`. Their CSS coordinates use
the same Canvas scale as rendering, removing the previous duplicated
hand-positioned control rectangles.

The same resource-driven layout now applies to item popup `242` and strategy
popup `282`: list control `1313` and cancel control `2` receive their measured
client rectangles at runtime, including Canvas scaling.

Strategy-list columns now use `0x465453` rather than fixed host widths. Types
zero/one/two measure the native `0x486C28/0x486C38/0x486C44` strings and add
`0x16/0x0C/0x0C` pixels before `0x4640CD` distributes the `1313` client width
right-to-left. Rendering uses the native three-pixel text inset.
`0x4654E1` now preserves the column-type text/flag writes, width fit and
first-row activation order; unknown column types remain an explicit boundary.
`0x4659F9` now gates strategy rows by slot validity and current MP, so the
Canvas cost column and HTML activation use the same affordability result.
`0x4655E5` now owns strategy-row cell order, the 16px MgcIcon small-image
offset, `0x17`-pixel text advance, per-column `0x8024/0x8025/0x8026` styles
and palette-`0x80` unavailable MP color.
The unit-information strategy page now consumes the same `0x4655E5` row
painter and `0x4659F9` MP predicate as the battle strategy popup.
`0x465FF9` now preserves popup row sizing and final actor-relative placement:
at least five rows, at most 25 requested rows, a 16-pixel scrollbar width
deduction, right/left anchor selection and vertical viewport clamping.

Item popup Canvas and HTML geometry uses the `0x46D749` parent-client origin
`(0x10,0x38)`. Strategy popup starts there but then executes the final
`0x465FF9` actor-relative placement; Canvas and HTML consume the same resulting
window/list/cancel rectangles.

Browser E2E assertions compare both DOM rectangles against the resource-derived
layout and require zero logical delta for controls `1313` and `2` in each popup.

`0x45BD05` owner-draw dispatch is now ported. Controls `0x507`, `0x508`,
`0x509` and `0x50B` map to native resource indices `0`, `1`, `2` and `3`;
control `2` delegates directly to the common button painter. Unknown control
IDs remain an explicit unsupported boundary instead of passing an
uninitialized value. The canvas renderer loads dialog resource `279` and the
four original `CmdIcon.dll` images, while the transparent HTML controls only
provide pointer hit testing.

The action buttons pass extra-state flags `3` to `0x472403`, which places the
same icon at both horizontal ends using the native vertical-centering formula.
Canvas now draws both icons and keeps the label centered; the previous
left-only icon plus `+8` text offset was a host approximation.

`0x472403` is now registered as the icon-layout function itself. It preserves
the separate disabled DrawState dimensions (including the native asymmetry
between the two calls), enabled icon placement and the flags-bit-`2` right-side
draw. Canvas invokes this function with the pressed rectangle offset.

Disabled action icons now use cached white-highlight and gray-shadow
silhouettes corresponding to `DrawStateA(..., DSS_DISABLED)`, replacing the
previous uniform-alpha approximation.

`0x45BBA0` now performs the native action-menu reset before availability is
computed. It clears all four flags, writes the null dialog handle and `0xFF`
result into the embedded menu record, then calls the native cell-position
function `0x45B930`. The browser no longer resets those fields piecemeal.

Right-click handling retains the verified battle-input cancellation path:
the active action, item or strategy popup closes, selection is cleared and
sound `1` is requested. This is the terminal cancellation branch exercised by
the live input fixture; control-message delivery remains a Win32 host concern.

Item and strategy popup placement follows the tail of `0x46D749`. Both native
popups are positioned at parent-client `(0x10,0x38)`, rather than being centered
in the battle window. The browser applies that origin through the same native
coordinate-to-screen conversion used for the action menu.

## Remaining boundaries

- Strategy is enabled when the native class/level table yields a supported
  effect. The first-level class-0 list currently resolves and executes effect
  `10` through `0x425627 -> 0x42313E -> 0x43BFAA -> 0x4214BF -> 0x4224A8`.
- At class level 6, effect `39` executes through
  `0x425627 -> 0x42378D -> 0x4214BF -> 0x4224A8` on a native same-side slot.
- The shared controller framework now also executes `0x42335B`, `0x423549`,
  `0x423EDC`, `0x42423A`, `0x423D6C`, `0x423CC0`, `0x424513` and `0x424E9E`
  effects.
- `0x423B2F` weather strategies now execute through the browser session
  adapter. `0x424810` remains a partial presentation boundary.
- Exact GDI text rasterization and hover/pressed state transitions still need
  a dedicated native control-state host; the default unhovered/unpressed
  owner-draw state and original icon resources are implemented.
