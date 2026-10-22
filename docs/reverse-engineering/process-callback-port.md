# Native process callback chains

The cleanup and atexit-style callback wrappers are ported in
`src/native/functions/processCallbacks.ts`.

| Address | Behavior |
| --- | --- |
| `0x481080` | append a callback pointer to the process callback vector |
| `0x481100` | return `0` when append succeeds and `-1` when allocation fails |
| `0x45E679` | register action-controller callback `0x45E68B` |
| `0x45E65B` | call `0x45E66A` before action-controller callback registration |
| `0x45F86E` | register event callback `0x45F880` |
| `0x45F850` | call `0x45F85F` before event callback registration |
| `0x45F8AD` | register alternate callback `0x45F8BF` |
| `0x45F88F` | call `0x45F89E` before alternate callback registration |

The callback vector capacity/growth operation remains a host allocation sink.
The native success test and zero/`-1` return semantics remain in
`0x481080/481100`. The three shutdown wrappers preserve destructor-before-
registration order.
