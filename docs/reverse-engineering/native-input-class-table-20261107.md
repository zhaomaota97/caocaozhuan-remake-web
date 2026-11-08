# Native input-class table 0x48B9D8 (2026-11-07)

`0x427F04` reads a 256-byte static dispatch table at `DAT_0048B9D8`. The table
was read directly from the checked original executable at file offset
`0x8A3D8`.

The complete table SHA-256 is:

```text
6f3c60ebd9dfa1329276651f650f9731700abd0bfd24946924f4936cdc9aa14e
```

Its value ranges are:

- indexes `0x00..0x07` and `0x10..0x17` -> `1`;
- index `0xE0` -> `2`;
- index `0xEF` -> `1`;
- all other indexes -> `0xFF`.

`tests/unit/bitmap-index-ops.test.ts` now verifies the hash of the complete
reconstructed `NATIVE_INPUT_CLASS_TABLE_48B9D8`, replacing the previous
sample-only checks. This is static table parity, not evidence for arbitrary
runtime input streams built on top of it.
