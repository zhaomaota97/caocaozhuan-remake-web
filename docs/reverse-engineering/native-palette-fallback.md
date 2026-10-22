# Native fallback palette construction

`0x47CD4F` initializes the 256-entry fallback `PALETTEENTRY` table at
`0x4B9548`, then `0x47F445` merges the current Windows system palette.

The source routine's static block layout advances the base channel by eight and
writes:

- one gray entry `(value, value, value)`;
- alternating primary red, blue and green entries using `value + 7`;
- zero-valued channels and zero flags exactly where the original routine
  leaves them.

Entries `16..31` are then overwritten with the explicit black, dark
red/blue/magenta, gray, and full primary/secondary color table. `0x47F445`
subsequently preserves Windows-reserved entries and remaps the live palette.
Because that remap depends on `GetSystemPaletteEntries`, inspecting only the
static writes produces incorrect indices after merge.

The port therefore uses a direct hidden-process capture of the final
`0x4B9548` array from `0x47CD4F -> 0x47F445`. It is stored in
`data/mappings/native-default-display-palette.json` with a SHA-256 checksum and
the explicit `systemDependent: true` marker. Regenerate it with
`tools/probe-native-default-palette.py`.

The browser's active scene palette remains a separate resolver; this fixture
represents the original Windows-owned fallback/display context, not a claim
that every battlefield keeps the same palette.

Evidence: `docs/native-main/pseudocode/0047cd4f.c` and
`docs/native-main/pseudocode/0047f445.c`.
