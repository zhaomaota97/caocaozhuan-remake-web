# Native target-resource detail-panel probe (2026-10-30)

## Purpose

The compact `0x450984` branch was already covered by the effect-10 browser
E2E. The remaining presentation branch is selected when target battle-record
byte `+5 == 0` and calls the full `0x450036` unit detail panel. This probe
captures that path from the shipped native executable instead of reconstructing
the panel from an isolated screenshot.

## Reproduction

The probe runs the isolated original copy on its private desktop, keeps all
windows off-screen, and starts the repository audio-mute watcher:

```powershell
python docs/reverse-engineering/tool-sources/observe_live_game.py `
  --load-slot 8 --confirm-load --complete-load-rpc --background `
  --seconds 45 --invoke-target-resource-panel --window-capture print
```

Once the loaded battle actor table is live, the Frida RPC:

1. selects a live actor;
2. temporarily writes target byte `+5 = 0` so the native
   `0x43FF54` branch reaches `0x450036`;
3. calls native `0x450984(slot, 0, 1, 0, 0, 0, 0, 0)` with the native
   `__cdecl` signature;
4. captures twenty window frames at 30 ms intervals;
5. restores byte `+5` and the original HP/MP values;
6. verifies the complete 36-byte actor record is unchanged (`changed=false`).

## Evidence

The visible sequence is `analysis/live-startup-20261030-155259`. The
work-surface capture is `analysis/live-startup-20261030-155458`; the runtime
palette and final bank capture are `analysis/live-startup-20261030-155846`.

| Artifact | Observation | SHA-256 |
| --- | --- | --- |
| `target-resource-panel-00.png` | Native detail panel visible over the loaded battlefield | `C38CE832A8E7AB2FC061FD1415C3D9BC399B8197B558FDEFED494723D8FCF561` |
| `resource-bank-surface-target-panel.bin` | Live 281,600-byte `0x4AE4C8` surface bank after the call | `2AF4529E375E6B3314C0DD2819D4FC557121876070CF12DD6BDBD02B5E90D3BC` |
| `resource-bank-palette-target-panel.bin` | Live 160,000-byte `0x4AEB50` template bank after the call | `B756EE17646A5DD4D7403EA6E040F704A12CC90C5BB56D248BAB0354A4BFF66E` |
| `target-panel-runtime-palette.bin` | Live 1,024-byte display palette read from `0x4B9548` | `200B8F42ADD61A5B4FF2A09D9230828AB74BB7DD8E55F717BF206ED76A37E926` |
| `target-panel-background-6900.bin` | `0x47E251` work-surface bytes captured at the exact `0x450036` capture call | `4CE1C9E3A54D5A1EECA05C4875CE9C9ECBBED194E157BD9A5946D2605E666036` |

The visible logical panel is 152x104 pixels. Its composition follows the
pseudocode order:

- `0x453C17` captures, palette-darkens and restores the complete 4x3
  battlefield cell frame, then applies the native 0x1D..0x1F right/bottom and
  0x18 top/left edges. There is no separate opaque panel rectangle.
- `0x450036` copies the rectangle at `outer + (0x30, 0x20)` into `0x6900` as a
  restoration buffer, then draws name, class, level, item slots and calls
  `0x45119F` for HP, MP and status.
- `0x450036` rolls HP/MP/status over five frames and item growth over four
  frames, then waits `4` or `8` ticks before restoring the pending view.

The restored upper `0x98x0x48` rectangle corresponds to the three value rows.
The lower `0x98x0x20` rectangle starts at `outer + 0x68` and restores the item
row. The icon calls use `local_24 + 0x20` and advance by `0x18`; icons start at
`local_34*8 + 8`, not at the text origin. `0x45119F` additionally converts its
y argument through `(y*8+0x40)>>3`, so the painted bars land eight pixels below
the icon origins. The Web renderer previously shared the icon y with the bars,
placing the bars eight pixels too high, and placed the status icons eight
pixels too far left.

The loaded slot-8 actors do not naturally have `+5 == 0`, so the byte override
is only a branch probe. Actor HP, MP and the entire record are restored before
the RPC returns. This evidence does not by itself claim the Web renderer is
complete; it establishes the native target for the next renderer conversion.

## Exported render masks

`tools/export-native-target-resource-icons.mjs` consumes the checked-in
`tests/fixtures/native-target-resource-panel/resource-bank-palette.bin` and
exports the three 24x24 status icons, two 16x16 item icons and three 8x8 bar
tiles as one byte per pixel. These are complete display-palette indices, not
4-bit masks and not offsets to add to `paletteBase`. The generated mapping keeps
`paletteBase` only as the captured ramp anchor (`0x20/0x10/0x50` for status
icons, `0x40/0x50` for item icons and `0x50/0x40/0x70` for bar tiles).

The verifier compares every nonzero icon byte with the corresponding native
indexed-frame pixel: `1,320/1,320` match. It also compares the three unclipped
bar-tile prefixes with the native frame: `768/768` match. The previous 4-bit
interpretation produced the now-removed striped hearts and bars.

The exact `0x6900` bytes are retained as evidence for the capture/restore
rectangle, not as a reusable panel bitmap. At RPC time they can contain the
underlying battlefield or a preceding banner because drawing is completed by
the native message/render loop. The Web renderer therefore performs the
`0x453C17 -> 0x430480` indexed darkening directly over the displayed 4x3
rectangle and draws the original masks on top.

## Logical indexed-frame oracle

Run `analysis/live-startup-20261030-162152` adds a scale-independent panel
oracle. During `0x450036`, hooks on `0x41E5DB/0x41E5F6` track native frame
depth and capture the completed outer frame from the current 8-bit surface.
The surface is vertically flipped; its row is `height-y+0xf`, matching the
`0x47D308` address calculation. `0x47E251` supplies the panel capture origin,
whose 4x3 frame top is exactly `0x28` pixels above the restore rectangle.

The first static frame is a 192x144 indexed image. Decoding it with the live
`0x4B9548` palette produces:

| Artifact | SHA-256 |
| --- | --- |
| `target-panel-indexed-00.bin` | `38CBF2E0D7D1EC8F26B299FAD870369F3B0EF69FA0E2F0EF46A7936484986396` |
| `target-panel-indexed-00.png` | `80130DD88777E7F5E764005752556DCA027382AB18E25C22359514239F9CF2AA` |

`npm run verify:target-resource-panel` loads the same slot-8 save in Web,
requests the same static panel state, and compares it with this frame. It
checks the native red-name, white-header and HP-value ink bounds, plus the
HP/MP/status colored-row centroids and counts. These checks now match exactly.
The load order matches `applyNativeSaveBundle`: common data and character
records, then awaited battle-save/map reload, then the scenario object. The
verifier also recreates the captured hover at cell `(12,7)` and the native even
idle phase; omitting either presentation input makes the comparison
nondeterministic.

The pre-dark battlefield, the `0x430480` darkened battlefield and the complete
static panel are all pixel-identical at `0/27,648` with `0` total channel delta.
The verifier now fails on any nonzero static-frame difference. Name, header and
HP ink bounds, all three bar centroids/counts, `1,320` icon indices and `768`
bar-tile indices are checked independently of the full-frame result.

Run `analysis/live-startup-20261030-164756` separately captures the pre-dark and
post-dark 192x144 screen indices around `0x430480`. All 104 nonzero input colors
map deterministically, and the current `nativeDarkenedColorPixel` implementation
reproduces all `104/104` native index mappings. The renderer uses
`nativeScenePalette`/`nativePaletteLookup` for index arithmetic and the converted
`scenePalette` only for RGB output; using the display palette for both selected
the wrong nearest index. The native `0x40F548` digit-table branch is selected
before GDI lookup and uses a 16-row mask with no dialog vertical inset. Both
corrections bring the darkened background to zero difference.

The indexed frame also corrected rules that the scaled window capture obscured:

- `0x45119F` transforms its y argument through `(y*8+0x40)>>3`, moving each bar
  eight pixels below the corresponding icon origin. The Web bars therefore use
  `panelY+0x28/+0x40/+0x58`, while icons remain at `panelY+0x20/...`.
- The panel uses the native 16px GDI glyph source, not the 12px dialog glyph
  source. Native and Web header ink now span rows 8..23.
- Status-bar text uses three native columns: the current value is right-aligned
  at `x+0x38`, the slash is fixed at `x+0x40`, and the maximum is right-aligned
  at `x+0x68`. Centering the combined string shifted short MP/status values.

The item row now keeps two separate values: `param_6/param_7` from `0x450984`
control whether the four item-animation frames run, while the displayed item
growth values come from the character record's `+0x30/+0x33` bytes. The prior
Web path incorrectly rendered the supplied score as an item value.

The final close wait is selected only by `param_8`:
`(-(param_8 != 0) & 4) + 4`. Several Web call sites previously supplied
`param_7` as the wait flag. Attack summary, strategy result, manual-item and
counter-item paths now pass the actual eighth argument, restoring the native
4/8-tick close distinction.

## Dynamic five-value and four-item frames

The target-panel probe now forwards `objectId`, HP/MP/status deltas, both item
growth arguments and the final flag into `0x450984`. The dynamic capture
`analysis/live-startup-20261030-182452` used:

```text
hpChange=20 mpChange=8 statusChange=8
itemGrowth0=4 itemGrowth1=4 finalFlag=1
```

Filtering `0x41E5DB/0x41E5F6` at `baseDepth + 1` yields eleven top-level frames:
five HP/MP/status frames (`indexed-01..05`) and four item frames
`(indexed-06..09)`. The values are `252/60/60`, `247/58/62`, `242/56/64`,
`237/54/66`, `232/52/68`, followed by item values `61/43` through `64/46`.
The item frames only retain the restored lower-right rectangle and item1 icon;
item0 at x=0x18 is outside that restore rectangle.

Web now keeps separate pre-dark and darkened surfaces, switches the captured
phase-0/phase-1 alternation, draws only the phase-specific rectangle and applies
the four item offsets. `npm run verify:target-resource-animation` compares each
dynamic frame against the native indexed capture. All nine panel-controlled
regions are exact; the item rows, bar rows, text, borders and phase alternation
have zero differences. Full-frame comparison still reports a `98/27,648`
residual in the half-open rectangle `(16,43)-(40,48)` in the first value frame. The source-mask shape
there does not match the HP icon, so it is retained as an explicit underlying
scene/buffer transient rather than overpainted. Independent same-parameter
runs `analysis/live-startup-20261030-182319` and
`analysis/live-startup-20261030-182705` do not contain that band; comparing
the three first value frames isolates the delta to exactly this region. The verifier passes only the
panel-controlled mask and always reports this full-frame residual separately;
`verify:parity-closure` now includes it.

## 2026-11-01 digit-mask precedence correction

A regression in the shared `drawNativeFontText` path selected the general GDI
metrics before checking the `0x40F548` digit table. Digits were therefore
rendered through the dialog mask's vertical inset even though the native digit
table is a 16-row mask with no dialog inset. The static panel had drifted to
950 differing pixels while its background, icons and bar tiles remained exact.

The mask selection now follows native precedence: ASCII digit masks are used
directly and cannot inherit dialog vertical metrics. After the correction the
static panel is again `0/27,648` pixels with `0` total channel delta. The same
change preserves the already captured zero-difference clients for resource
279, resource 282 and KANKYOU. The nine dynamic panel frames retain zero
panel-controlled differences; the 98-pixel first-frame scene transient remains
outside the panel mask.

## 2026-11-02 battlefield-origin correction

The apparent counter-item background regression was not a palette failure.
`0x454003` subtracts the view origin at `0x4B4250 + 0x40` (`0x38`) from the
pointer Y, and `0x44FA7E` uses the same origin for cell projection. The Web
renderer had instead drawn the map at the `0x427A94` internal-surface
displacement (`0x28`), shifting the client map and every map-aligned cell layer
16 pixels above native.

The client render path now uses `0x38` consistently for the map, terrain
markers, range hatch, hover cursor, unit sprites and the `0x450036` frame
origin. `nativeExactCanvasRegion` also maps screen pixels through the same
`0x38` origin. The static verifier is back to `0/27,648` pixels with zero
channel delta for the pre-dark frame, darkened frame and complete panel. All
nine dynamic panel-controlled frames remain exact. The only full-frame residue
is the previously isolated 98-pixel `(16,43)-(40,48)` scene transient in native
frame 1, outside the panel-controlled mask.

## 2026-11-06 second-actor controlled panel

`analysis/live-startup-20261106-080426` repeats the full native `0x450984`
presentation for active slot 3, character 23 (`贾诩`, level 23, HP/MP
`163/90`, status `25`) at client frame `(432,104)`. The isolated background
observer muted audio and used its private desktop. The probe restored the
complete 36-byte actor record after the call.

The load replay must initialize the native character-source table before the
D-partition overlay. `0x409188` does not serialize the name field, so omitting
the startup source initialization leaves the record name empty and makes the
detail panel draw only `Lv23 幻术士`. With the native startup order restored,
the Web and native name are both `贾诩`.

The captured full panel is native frame 5. Its controlled pixels are the
`3269` cells that differ from the frame-0 panel shell. Web matches all `3269`
controlled pixels with zero channel delta. The name mask is exactly
`(8,8)-(39,23)` with `238` pixels in both renderers; all three bar centroids and
pixel counts (HP `51/510`, MP `75/560`, status `100/256`), the `1320` icon
mask indices and the `768` bar-pattern indices also match. This capture did not
record a matching `before-dark/after-dark` surface pair, so it does not claim
full-frame background parity. Run `npm run verify:target-resource-slot3` to
reproduce the controlled-layer gate and
`analysis/target-resource-panel-slot3-validation.json` for the report.

The same run contains interleaved `0x41E5DB/0x41E5F6` subframes inside the
value and item loops. Those intermediate surfaces are retained as raw evidence,
but are not promoted to full dynamic-frame parity because a work-surface
capture can land after only one of the three `0x45119F` calls. Full dynamic
parity remains defined by the earlier complete slot-0 sequence.

An attempted safer boundary at the `0x42C4E0` entry crashed the original
process at `0x42C4E3` in two consecutive isolated runs, so that hook was
removed rather than weakening exception handling. Complete second-actor
dynamic capture therefore remains an explicit probe-tooling boundary; no
unstable observer was left in the repository.
