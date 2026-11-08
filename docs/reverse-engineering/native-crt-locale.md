# Native CRT locale batch

`0x4848C0`, `0x484690`, `0x4848F0` and `0x484990` are now registered.

## Bounded length

`0x4848C0` returns the first NUL position bounded by the requested count. If
no NUL occurs before the limit, the limit itself is returned.

## LCMapString wrapper

`0x484690` caches the first wide/ANSI locale capability probe as mode 1 or 2.
ANSI mode calls the ANSI mapping sink directly.

Unicode mode preserves the two-call sequence:

1. `MultiByteToWideChar` size query and conversion;
2. `LCMapStringW` size query;
3. second `LCMapStringW` into a temporary wide buffer;
4. optional output buffer preflight, then `WideCharToMultiByte`.

The `0x400` direct-wide flag bypasses the temporary mapping buffer and uses the
native output-size checks. Both temporary buffers are released on success and
all failure paths.

## Character-map type

`0x4848F0` reads the single-byte character map for values through `0xFF`.
Multi-byte values consult the lead-byte table to select one or two input bytes
and then call `0x484990` with type `1`, the default locale/code page and strict
conversion flag `1`, masking the result to the requested 16-bit flags.

Windows code pages, `LCMapString`, allocation and character-map calls remain
host adapters. Locale probing order, input length, mode cache, calls, output
checks and cleanup order stay native.

`tests/unit/crt-locale.test.ts` covers bounded lengths, both locale modes, the
Unicode two-pass path, cleanup order and both character-type branches.

## GetStringType wrapper

`0x484990` keeps a capability cache separate from the `0x484690`
`LCMapString` cache. The first call probes wide support, then ANSI support, and
stores mode `1` or `2`; failure of both probes returns zero without a cached
mode.

ANSI mode substitutes `DAT_004BCCC0` when the caller supplies locale zero and
dispatches the original type, bytes, length and `LPWORD` destination to
`GetStringTypeA`.

Unicode mode substitutes `DAT_004BCCD0` when the caller supplies code page
zero. It then performs the native sequence:

1. `MultiByteToWideChar` size query with flags `1` or `9`;
2. zero-filled allocation through `0x484E30`;
3. a second `MultiByteToWideChar` conversion with flag `1`;
4. `GetStringTypeW` using the second conversion's returned length;
5. release through `0x482940` before returning.

Allocation and conversion failures still execute the trailing release with a
null pointer, matching the native cleanup order.

The unit suite also covers Unicode probing and conversion order, default ANSI
locale substitution, total probe failure and null-pointer release after an
allocation failure.

Both locale wrappers preserve cleanup order across success and failure paths.
`0x484690` releases the converted wide input before the optional mapped buffer;
`0x484990` always reaches its trailing release, including null-pointer cases.
