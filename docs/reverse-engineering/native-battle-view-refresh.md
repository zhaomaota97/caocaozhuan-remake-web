# Native battle view refresh

The pending battle-view refresh chain is ported in
`src/native/functions/battleView.ts`:

| Address | Behavior |
| --- | --- |
| `0x453E97` | read pending dword at view `+0x50` (existing record getter) |
| `0x453E81` | write pending dword at view `+0x50` (existing record setter) |
| `0x453B48` | draw using view bytes `+0x44..+0x47` |
| `0x453B13` | draw the full view using width/height divided by `0x30` |
| `0x453E32` | pending transaction wrapper |

`0x453E32` checks the pending flag first, begins the native drawing scope,
clears the flag, clears the battlefield with mode `0`, draws the byte-defined
view rectangle and ends the scope. A false pending flag causes no host calls.

The host boundary receives only the final battlefield draw sink and drawing
scope callbacks. It does not choose the view rectangle or pending state.

`0x43FCC9` is also ported. For active records (`status byte +0x0C == 2`) it
reads unit bytes `+0x06/+0x07`, subtracts the signed view cell origins from
`0x451A93/0x451AA4` divided by `0x30`, and requests a one-cell refresh through
the same draw sink. Other record states cause no host call.
