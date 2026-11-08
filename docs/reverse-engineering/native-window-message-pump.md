# Native window message pump

The battle UI's shared `WndProc` dependency is now represented directly:

- `0x47EF5F` preserves the root message-range branches, immediate-return
  messages, fallthrough to `DefWindowProcA`, menu activation, paint handling,
  mouse-state bits, palette realization and command/keyboard handoff.
- `0x47F24B` preserves the virtual-key translation table, `0x70..0x79`
  digit branch and unmapped-key drop path.
- `0x47F210` preserves the low-byte command write into the native queue.
- `0x47F220` preserves the 16-entry keyboard FIFO and its `writeIndex & 0x0F`
  wraparound. The native capacity check drops writes after the queue is full.
- `0x47D107` preserves graphics, object and palette cleanup order.
- `0x47EAC4`, `0x47EA6A` and `0x47EA7B` preserve the message-pump gate,
  pending-input test and blocking FIFO read/decrement behavior.
- `0x47EABA` preserves assignment of the root paint callback.
- `0x42C733` preserves the low-pixel cursor loop: initial mode `10`, the
  runtime-dependent `0x28/0x38` client threshold, XOR toggle of the panel mode,
  and the final mode-zero cursor restoration.

Window handles, device contexts, palette handles and paint callbacks remain
host-owned. Their ordering and return values are asserted independently from
the Windows implementation.
