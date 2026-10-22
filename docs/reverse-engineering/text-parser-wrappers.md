# Native printf parser helpers

The small printf parser helpers are registered directly:

- `0x47FD40` parses space, `#`, `+`, `-`, zero and `=` flags, then clears
  zero for `=`/`-` and space for `+`;
- `0x47FDFF` selects `F/N/h/l` length modes;
- `0x47FDA3` parses decimal field width and the `*` sentinel;
- `0x47FE3C` writes width zero-padding followed by source bytes;
- `0x47FE77` writes an optional character and the `0x20` space-flag byte.

The browser host supplies only the output-byte sink.
