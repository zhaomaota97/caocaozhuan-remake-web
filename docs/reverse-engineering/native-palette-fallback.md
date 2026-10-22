# Native fallback palette construction

`0x47CD4F` initializes the 256-entry fallback `PALETTEENTRY` table at
`0x4B9548` before `0x47F445` merges the Windows-reserved palette entries.

The port preserves the native 32-block layout. Each block advances the base
channel by eight and writes:

- one gray entry `(value, value, value)`;
- alternating primary red, blue and green entries using `value + 7`;
- zero-valued channels and zero flags exactly where the original routine
  leaves them.

Entries `16..31` are then overwritten with the explicit black, dark
red/blue/magenta, gray, and full primary/secondary color table from the native
routine. The resulting array is 1024 bytes (`256 × RGBA`).

`nativeBuildDefaultPalette` is marked partial because the subsequent
`0x47F445` operation depends on the live Windows system palette returned by
`GetSystemPaletteEntries`; that GDI-owned portion is not replaced by guessed
colors. The browser's active scene palette remains a separate resolver.

Evidence: `docs/native-main/pseudocode/0047cd4f.c` and
`docs/native-main/pseudocode/0047f445.c`.
