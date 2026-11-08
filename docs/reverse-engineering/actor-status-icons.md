# Native status icon rendering

Original renderer `0x43EB1F` now has 512 captured cases crossing actor flags
0/6, status bytes 0..31 and phases 0..7. Tile provider, actor draw, icon draw
and resource-buffer lookup are controlled; original phase/flag/status branches
and indexed color transforms execute. The probe records 16x16 icon draw
coordinates/resource offsets and the final actor pixel buffer prefix.
Web icon selection and composed actor pixels match every captured case.

Single statuses 2/4/8 select resource-buffer offsets 0x1A4C0/0x1A3C0/0x1A2C0
and alternate x=4/28 with phase parity. Multiple states display one icon per
phase, not a row: status mask 6 alternates offsets 0x1A3C0/0x1A4C0; mask 10
alternates 0x1A4C0/0x1A2C0; mask 12 alternates 0x1A3C0/0x1A2C0; mask 14
alternates 0x1A4C0/0x1A2C0. Their x positions are 28/4. All use y=0 and
draw mode 4, relative to actor tile top-left. This explicit native priority
must not be replaced with an invented all-status icon layout.

This also supplies dynamic renderer evidence for the status-bit-16 phase
color gate and darken-before-status composition. Native icon image extraction
and live Web overlay sprites remain unfinished. The controlled resource-buffer
query proves offsets, not which original archive entries populate them.

Reproduce: `python tools/capture_actor_status_icons_native.py` in reverse
workspace. Evidence: `native-actor-status-icons.json`.

Resource loading is now identified: native `0x42BA29` reads raw `Mark.e5`
from file offset zero for exactly 0x1C7E0 bytes into the shared marker buffer.
The file has that exact length; each recorded icon offset therefore resolves
directly to 256 original pixel bytes. All three extracted source-color sets
match across the 58 Spalet records. `status-icon-art.json` records source
offsets and pixel SHA-256; the browser uses original 16x16 transparent images.

Live overlays follow the verified phase selection and tile-relative positions,
hide for absent status/dead/deferred actors, and are suppressed while actors
are in movement/attack presentation. This supersedes the earlier extraction
and overlay integration gap. Ordinary idle overlays are covered by browser
position/resource tests; exact full presentation overlay visibility still
needs native presentation-specific traces. Actual icon bytes are hash-checked
against the independently migrated raw MARK file. Export tool:
`python tools/export_status_icon_art.py` in reverse workspace.

## Runtime palette and full-field closure (2026-11-03)

The browser mapping now also carries the original 16x16 Mark indices through
`data/mappings/status-icon-art.json`; `npm run export:status-icons` refreshes
them from `Mark.e5`. `nativeStatusIconImage` composites those indices through
the live B/R/G native scene palette and is invalidated when the scene palette
changes, rather than relying only on the Spalet-31 precolored PNG.

`tools/probe-native-status-icon-render.py` executes the original `0x43EB1F`
with real `Mark.e5` bytes and records 256 status/phase resource-selection rows
and their `0x451913` icon calls in
`analysis/native-status-icon-render-20261103.json`. The probe deliberately does
not claim destination pixels: injecting a synthetic current-surface pointer
crashed the native process, so that remains an explicit boundary.

Reading the original 1552x928 indexed range surface exposed the mask-8 error:
both phases use resource `0x1A2C0`, with x=4 for even phases and x=28 for odd
phases. Web had used `0x1A3C0` for even phases and the opposite x branch.
After correction the three full 960x752 selection fields are exactly
`0/721,920` RGB pixels. The former `8,971`-pixel differential and its icon
crops are superseded by
`analysis/native-slot0-range-surface-diff-20261103-closed.json`.

The live Canvas E2E now checks all seven nonzero `status & 14` masks in both
phase parities against all 58 captured Spalet records. It renders each of the
`58 * 14 = 812` cases twice on the same real actor: once with the icon sink
suppressed and once with the selected icon. This isolates the icon from the
status-bit-2 idle-frame change. All `812/812` composed 48x16 actor rows match
exactly. The matrix also exposed a destination-coordinate bug:
`drawNativeUnitCell(unit,x,y)` moved the actor to `(x,y)` but recomputed icon
position from `unit.x/y`; the icon now uses the same destination origin.
