# Native frame and resource helpers

- `0x47FA40` preserves the unsigned requested-size clamp, view modes `1/2/4`,
  base-pointer offset and mode-2 allocation delegation. The `0x47F9E2`
  allocator remains an explicit host boundary.
- `0x47FCFD` preserves the native argument contract: parameter 1 is the
  source, parameter 2 is the destination and parameter 3 is the byte count.
  The underlying `0x4819E0` overlap-safe copy order is represented by staging
  the requested bytes before writing the destination.
- `0x41E5DB` increments the byte-sized global nesting depth before beginning a
  presentation layer. `0x41E5F6` ends a layer only when the byte is non-zero,
  then decrements it. `0x47EBA5` decrements its overlay counter, and when it
  reaches zero blits the active `0x47C966` surface, clears that display
  rectangle and restores the saved origin from the native backup arrays.
- `0x4192C5` closes a non-zero resource handle, writes zero only after a
  successful host close, and returns the native success flag. `0x418F49`
  preserves its direct wrapper call order.
- `0x4032D0` is the second direct close-handle wrapper and preserves the same
  zero-on-success behavior.

The unit matrix covers integer clamping, all resource-view modes, copy bounds
and the native byte wrap around depth `255`.
