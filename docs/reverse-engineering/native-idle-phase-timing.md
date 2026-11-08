# Native idle phase cadence

Original idle wait controller `0x455CB2` was executed with deterministic
clock and input callbacks and rendering suppressed. Fifteen cases cross
initial phase 0/7/255 and input termination after 1/8/9/17/25 ticks. All
native phase updates, redraw timestamps and final timer deadlines match.
Original `0x406730`, `0x42C4CB` and deadline helpers execute normally.

This controller starts a wait of 4 through the doubling wrapper, giving
8 native 50ms ticks (400ms). Each expiration advances phase as `(phase+1)&7`,
redraws, and resets the deadline. Immediate input exit does not advance phase.
The Web idle cadence now uses this documented constant rather than reading
a hardcoded duration from the slot08 save export.

This is not proof of a universal global animation clock. Target-selection
loop `0x4541A9` additionally gates progression on viewport/input conditions;
attack and strategy controllers call the increment helper at explicit
presentation points. The Web idle interval now advances the same state byte on
the 400ms cadence, and the registered unit-selection, attack-preview,
strategy-presentation and victory paths call the same `0x406730` state write.

Terrain replacement 26 previously selected its `MARK.E5` fire frame from an
independent wall clock. It now reads `0x004B3D0D` directly through the same
`0x41C2D0` phase contract as native `0x452744`, so an event-driven `0x406730`
increment changes fire, idle units, markers and status overlays together.
`tools/audit-native-phase-writers.py` confirms the only direct phase-base
writers load `0x004B3D08` and call `0x406730` at `0x404708/0x40493B` inside
attack controller `0x4044E9`.

The probe does not establish real-time draw latency or full gameplay timing.
All seven status masks and both phase parities are exercised across all 58
captured Spalet records on one real Canvas actor. For each `58 * 14` case the
status bit-2 actor frame is rendered once with the icon sink suppressed, then
the same frame is rendered with the native icon so actor-frame changes cannot
be mistaken for icon changes. Other actor arts and presentation-time
visibility states remain open.

Reproduce: `python tools/verify_idle_phase_wait_native.py` in reverse
workspace. Evidence: `native-idle-phase-wait.json`.
