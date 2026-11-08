# Native story presentation and party setup port

## Opcode 41/42 story actors

The fixed table at `0x4B2B98` contains eight 12-byte records:
`unitId`, `x`, and `y`. A new entry uses the first slot whose unit id is
`0xFFFF`; `0x4331BE` stores the requested y plus the native `0x28` offset.

Opcode 42 calls `0x432AF4`, which finds the record by unit id and walks it
toward `(targetX, targetY + 0x28)`. The port preserves the native quarter-step
distance calculation, per-axis truncation, overshoot clamps, and one-tick
commit per updated position.

The portrait shown for each story actor is selected by `0x4075A7` from the
character record and common state. The Web host renders the captured
64x80 `FACE.E5` pixel indices through captured `PMPALET` palette 0. Runtime
palette switching for scene variants remains a host-integration boundary.

Story portrait buffer transfer is now registered at function level.
`0x432E21` selects the `0x48C950` resource offset and blits a 64x80 portrait
through `0x47E09B` at the story record's `+0x04/+0x08` coordinates; `0x432E7D`
performs the reverse `0x47E251` surface read into the selected resource
buffer. Both preserve the slot-byte lookup and the native surface host
boundary. The earlier partial implementation treated the slot record as the
whole table and blitted at `(0,0)`; both details now follow the pseudocode.

`0x433070` is complete at the registered-function level. It finds the record
by unit id, runs sixteen registered `0x42FD5A` blend frames from opacity `0`
through `15`, alternates the `0x48C930` decoded portrait with the `0x48C950`
captured surface through work buffer `0x20800`, blits each frame at the record
coordinates through `0x47E09B`, waits one native tick, performs the final
`0x432E21` blit and clears the record to `0xFFFF,0,0`. Presentation nesting
uses `0x41E5DB/41E5F6` directly.

`0x432ED9` is also complete at the registered-function level. The read-back
target is `0x48C950`, the character portrait is decoded into the
`0x47FA40` pointer selected by the `0x48C930` slot value, the blend uses
`0x48C930` as source and `0x48C950` as destination, and the final static blit
reads `0x48C930`. Resource storage, indexed-resource reads, surface flush and
the clock/message-pump sink remain host adapters.

The two native slot tables are now retained explicitly as `0x48C930` decoded
portrait offsets `C800/DC00/.../15400` and `0x48C950` captured-scene offsets
`16800/17C00/.../1F400`. This exposed a host registration bug in `0x433070`:
the final `0x432E21` call had been given the C930 portrait table, so dismissal
restored the portrait rather than the saved background. It now consumes the
C950 capture table. The same audit corrected `0x432ED9`: its read-back call
must target C950, while its final static blit must read C930. The unit oracle
now pins the first load sequence `C950 -> workspace -> C950 -> C930` and the
last load as C930.

Web also no longer calls dismissal with empty placeholder resources. It
captures the indexed scene beneath the actor, executes the registered
`0x433070` sixteen-frame `0x42FD5A` sequence with the real scene palette and
lookup, performs the final C950 surface blit, waits one native tick per frame,
and only then removes the renderer actor. Movement follows `0x432AF4` by
updating the captured background at every step and running the `0x432ED9`
fifteen-frame portrait-over-background sequence before the final portrait blit.
The per-step presentation is invoked from inside the registered
`nativeMoveStoryActor` loop after each coordinate write, preserving the native
state-update/presentation ordering. Both create and move now call the same
registered `nativePresentStoryPortrait` implementation; there is no remaining
Web-side duplicate of the fifteen-frame blend loop.
Creation follows `0x4331BE`: the read-back surface is captured first, then the
same fifteen-frame presentation runs unless palette entry `0x3A` expands to
all-zero bytes, in which case the final portrait is drawn statically. This
presentation callback is now part of the registered `nativeCreateStoryActor`
contract rather than a second Web-side decision after the slot write.
The focused E2E `R_01 story portrait dismissal runs the native 0x433070 surface
path` observes all seventeen flushes, distinct dissolve frames, the 16 native
waits, record clear to `0xFFFF`, and zero RGB differences between the final
Canvas and the captured background.

## Opcode 44 story text

`0x417315` filters the string through `0x4179A5`, stopping at NUL or the
control boundary `\n&`, then passes the string and three normalized words to
`0x4327EF`. The host keeps the native text cursor origin at `(8, 368)`,
advances explicit lines by `0x18`, and uses the native message-speed delays
`5`, `10`, or `20` ticks when the wait flag is set.

`0x4327EF` sets color index `0x12` before drawing and renders into the native
`0x280`-wide text surface. Web now derives the color from the current scene
palette instead of the earlier hard-coded `#f4f0df`, limits text to the native
632-pixel available width from origin `x=8`, and keeps row origins at
`368 + row*24`. The focused E2E `story text follows the native 0x4327EF origin
width and color index` verifies `(8,376)/(8,400)`, max width `632`, and the
palette-expanded `0x12` color.

The cursor fields now follow `0x4327EF` rather than being inferred from the
array length. On a nonzero second word, Web first advances the native `+0x64`
row by `0x18`. It then clears to `(8,0x170)` when the first word is zero or
when that advanced row is greater than `0x1B7`. A string may still draw one
final line at row `0x1B8` because the boundary is tested before drawing, not
between newline-separated runs. Each display line retains its real row, and a
terminal newline does not create an extra row. The focused E2E `story text
preserves native 0x4327EF advance clear and row order` covers first-row origin,
the next `0x18` advance, an in-string newline at rows `0x1A0/0x1B8`, the next
call clearing back to `0x170`, and `first=0` taking priority after the advance.

The `+0x68` history-restore request is also now presented. On the first story
text call after `0x43327A`, Web snapshots the native `0x280x0x50` panel, emits
five `0x430480` frames with amounts `0..4` and a two-tick wait after each, and
retains amount `4` as the clearing surface. That darkened backdrop remains when
the text cursor clears; only clearing the story presentation resets it and
requests history restore again. The focused E2E `story text history restore
keeps the native darkened panel` verifies the brightness reduction, the exact
`640x80` retained backdrop, clearing text without restoring the bright panel,
and full story reset restoring the un-darkened scene.

The post-draw wait now follows `0x42C646` rather than a non-interruptible host
timeout. Web keeps a pending native mouse-action gate while pacing the `5`, `10`
or `20` configured ticks; a left-button pointer action on the main canvas ends
the wait immediately and consumes that action. The focused E2E `story text
pacing stops on the native mouse action gate` verifies an active 20-tick wait is
released by the same pointer gate before the timer expires.

When common word zero has bit `0x800`, the host now takes the alternate
`0x42C733` low-pixel branch instead of applying the configured tick count. It
starts bottom cursor mode `10`, toggles between `10/11` on each three-tick
window, exits on the same mouse-action gate, and restores cursor mode `0`.
`story text low-pixel mode toggles the native bottom cursor` verifies the
initial and toggled modes, pointer release, and final cursor reset.

The final story-text surface is also retained as a native `0x280x0x50` index
panel after the backdrop and glyph draws. The shared battlefield/effect
compositor overlays those indices as story pixels instead of recovering the
640x80 region from Canvas RGB. The focused history E2E verifies that all
`0x280*0x50` panel indices reach the shared indexed region unchanged.

## Opcode 6 party setup

`0x415B45` writes five forced identities at `0x4B09F0`, five excluded
identities at `0x4B0A04`, and the byte limit at `0x4B09EC`. A zero limit is
normalized to one. Mode zero closes the four native setup windows; any other
mode opens them.

The Web session keeps the same values and presents a four-slot party setup
panel. The failed-slot and exclusion arrays remain raw native words, including
the `0xFFFF` sentinel.
