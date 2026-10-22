# Native E5 container port

Evidence:

- `docs/native-main/pseudocode/0041fb35.c`
- `docs/native-main/pseudocode/0041fc89.c`
- `docs/native-main/pseudocode/0041fbd7.c`
- `docs/native-main/pseudocode/0041faba.c`
- `docs/native-main/pseudocode/0041fa24.c`
- `docs/native-main/pseudocode/0041f9b0.c`
- `docs/reverse-engineering/tool-sources/extract_e5.py`

## Control flow

`0x41FB35` initializes a resource container by reading 256 bytes at file
offset `0x10` into the dictionary. `0x41FC89` then reads the 12-byte
big-endian index entry at `0x110 + index * 12`:

| Field | Meaning |
|---|---|
| `+0` | compressed byte count |
| `+4` | declared output byte count, also the function result |
| `+8` | resource file offset |

When the compressed and output counts match, the native function copies the
resource directly. Otherwise it positions the file cursor at the resource and
uses the shared bit reader.

`0x41F9B0` supplies bytes, `0x41FA24` reads bits most-significant first, and
`0x41FABA` reconstructs the prefix/width integer used by both dictionary
tokens and back-reference lengths. `0x41FBD7` maps tokens below `0x100`
through the native dictionary. Larger tokens encode distance
`token - 0x100`; the next integer plus three is the copy length.

## Host boundary

The native functions use Win32 `CreateFileA`, `ReadFile` and
`SetFilePointer`. `NativeE5ContainerHost` supplies the complete byte source
to `0x41FB35`; no gameplay or decoding decision is moved into the host.
Malformed streams throw an explicit range error rather than entering the
native unchecked loop.

## Validation

`tests/unit/e5-container.test.ts` checks the bit/prefix reader against a
hand-constructed stream and decodes the original `Data.e5` when the sibling
native copy is present. All ten `DATA.E5` outputs match
`public/assets/native-extracted/Data/resource_0000.bin` through
`resource_0009.bin` byte-for-byte.
