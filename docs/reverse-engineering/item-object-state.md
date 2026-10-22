# Native item-object state helpers

The `0x40E` item-dialog base objects are implemented in
`src/native/functions/itemObjectState.ts`.

| Address | Preserved behavior |
| --- | --- |
| `0x40E3A0` | base vtable `0x486590`, fields `+0x04=0`, `+0x08=1` |
| `0x40E410` | control lifecycle init, vtable `0x4865E0`, three zero fields at `+0x0C..+0x14` |
| `0x40E3E0` | base init + embedded control at `+0x0C`, vtable `0x4865B8` |
| `0x40E290` | control lifecycle init, vtable `0x486580` |
| `0x40E1F0` | control lifecycle destroy and field writeback |
| `0x40EAB7` | dialog state defaults and ten-byte tail clear |
| `0x40E2C0` | virtual callback `+0x04` dispatch |
| `0x40E2F0` | `EndDialog(...,0xFF)` |
| `0x40E310/340/370` | system background/frame/frame-extra draw forwarding |

`0x40E410` and `0x40E290` reuse the existing `0x462765` control lifecycle
port. `0x40E1F0` reuses `0x46279F`; window removal and registry teardown remain
host sinks. Constructors publish their vtable only after the nested lifecycle
constructor returns, matching the native order.

The aggregate hierarchy is now also complete:

- `0x472820` initializes the embedded control extension and vtable
  `0x486F78`.
- `0x463BAD` builds the static item-list control, initializes extension
  `+0x40`, and initializes fields through `+0x4C`.
- `0x40E250/40E210` publish list vtables `0x486528/0x4864D0` and copy
  fields `+0x28/+0x30` to `+0x2C/+0x34`.
- `0x40E0B0` builds the outer object plus subobjects at `+0x14` and `+0x6A8`.
- `0x40E120` tears down `+0x6A8` before the toolbar control at `+0x14`.
- `0x40E460` destroys the menu-owner object embedded at `+0x0C`.

The action-dialog wrappers are also complete:

- `0x45F6B0` calls the `0x45F710` identity accessor for subobject `+0x24`,
  builds the `0x40E3E0` object/control hierarchy, then publishes vtable
  `0x4867C8`.
- `0x45F720` publishes the same vtable before destroying the owner at `+0x0C`
  through `0x40E460`, then performs the base release.
