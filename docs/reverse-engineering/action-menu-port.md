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

## Remaining boundaries

- Strategy remains disabled by writing `0` to `+0x38` until the effect
  controller, target selection and resource request chain can execute a real
  native strategy action.
- `0x45B930` cell-position calculation and `0x45B9BB` modal placement remain
  explicit UI boundaries.
- Painting and hover color selection behind `0x45BD05` remain browser host
  work.
