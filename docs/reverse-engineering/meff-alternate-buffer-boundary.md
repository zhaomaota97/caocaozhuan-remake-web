# MEFF alternate-buffer integration

Native `0x40227F` selects the alternate buffer only when actor byte `+1` is
below `0x28`. It forwards that pointer to `0x43030E` in mode 0 and `0x430369`
in nonzero modes. The registered Web implementation in
`src/native/functions/resourceLayer.ts` preserves those predicates and argument
orders, and `tests/unit/resource-layer.test.ts` covers the three structural
branches.

The native caller is `0x401E5C`; its source calls `0x4017AF`, `0x4018BD`,
`0x40208B`, per-layer `0x402221`/`0x40227F`, the mouse and timing gates,
`0x4031E8`, `0x40205E`, and the unwind tail `0x40202D`. Production MEFF
playback routes every frame through this registered controller. Its
`0x40227F` sink invokes registered `nativeDrawCompositeResourceLayer`, which
selects the flat path, `0x43030E`, or `0x430369` from the source record.

The MEFF frame header maps to the native layer record as follows:

| MEFF field | Native layer field |
|---|---|
| `image` | byte `+0`, primary image-table index |
| `palette` | byte `+1`, `0x300` alternate-table index |
| `mask_or_blend` | byte `+2`, opacity/mask-table index |
| `strength` | byte `+3`, blend flag |
| `mask_mode` | dword `+4`, flat/composite mode |
| `x`, `y` | dwords `+8`, `+0xC` |
| `control` | byte `+0x10` |

The production adapter builds full image, mask, and alternate pointer tables
from the resource offsets. It does not index only the current frame, which was
the cause of the earlier frame-0/frame-10 mismatch. `0x43030E` uses the
registered `0x42FD5A` blend; `0x430369` uses registered `0x4300C8` and passes
the mask and alternate palette in native argument order.

The shipped MEFF resources contain mask tables but no palette entries, so the
alternate-index branch is structurally verified rather than exercised by a
shipped clip. A future `palette < 0x28` resource follows the same native table
lookup and branch. The focused Phoenix E2E verifies masked frames `0`/`10`,
flat frame `20`, and the final frame through the production controller.
