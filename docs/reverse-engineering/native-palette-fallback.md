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

## Palette upload

`0x47E867` is ported as `nativeUploadDisplayPalette`. It preserves the native
four-entry offset outside render mode `7`, the byte-based source adjustment
when the resulting start is below index `10`, and the exclusive upper limit
`0xF6` (index `245`).

The channel order follows the existing native uploader corpus covering 173
real `Pmpalet.e5`/`Spalet.e5` resources and two pixel contexts:

- DIB entry: source bytes `0, 2, 1`;
- logical palette entry: source bytes `1, 2, 0`;
- the fourth byte is left unchanged.

Each channel is shifted by the current surface's native palette shift. The
function then selects or uploads the logical palette, submits the clipped
slice to `AnimatePalette`, and requests a redraw only when the native color
depth is greater than eight.

## Resource selection

`0x41E050` is ported as `nativeLoadPaletteResource`. Before opening any
container it sets pixel mode `7`. Modes `0`, `1` and `2` delegate to the host
for `Pmpalet.e5`, `Spalet.e5` and `Logo_p.e5`; the host also owns file
open/read/close and supplies the selected resource bytes.

The native state keeps all 768 palette bytes. A short resource overwrites its
prefix while leaving the preceding tail in memory; because every byte is then
shifted right by four, the resulting uncovered tail is also shifted rather than
preserved verbatim. The 4096-entry lookup is rebuilt only after the selected
container has been closed. Container-open failure exits after setting pixel
mode `7`.

Evidence: `docs/native-main/pseudocode/0047cd4f.c` and
`docs/native-main/pseudocode/0047f445.c`.

## System palette merge and refresh

`0x47F445` is now reconstructed directly in
`nativeCreateSystemPalette47f445`. It queries `GetDeviceCaps(0x18)`, clamps
the requested range to the Windows-reserved half-palette boundaries, preserves
the system entries outside the merged range, and converts the RGBQUAD source
bytes to `PALETTEENTRY` red/green/blue order with flag `PC_RESERVED (1)`.

`0x47C754` is reconstructed as `nativeRefreshSystemPalette47c754`. The old
palette is deleted first, the black-palette pass `0x47F56C` runs, the selected
range is rebuilt through `0x47F445`, the returned entries are copied back in
native channel order, every active DIB palette is updated, and the current
window DC selects and realizes the new palette before invalidation/update.
`0x41F80D` closes the media overlay before refreshing the complete
`0..0x100` range. Tests assert the reserved-range clamps, channel conversion,
DIB update loop, and palette select/realize ordering.
