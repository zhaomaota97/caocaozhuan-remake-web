# Native table destruction port

`0x4814E0` is the shared reverse array-destruction loop. It decrements the
count to zero, calls the supplied record destructor once per element from the
last element toward the first, then runs the native cleanup tail
`0x481559`.

`0x481020` is registered as the common non-null heap-release forwarder used
by object destructors. Browser allocation ownership is the host sink; null
pointers produce no call.

The browser port receives a callback RVA and record address through
`NativeArrayLifecycleHost`. All table geometry stays native:

| Address | Base | Stride | Count | Element callback |
| --- | ---: | ---: | ---: | ---: |
| `0x42B0F0` | `0x4A1B68` | `0x48` | `0x200` | `0x42B4D0` |
| `0x42B149` | `0x4A1140` | `0x19` | `0x68` | `0x42B510` |
| `0x42B19F` | `0x4AF4C0` | `0x46` | `0x44` | `0x42B510` |
| `0x42B1F5` | `0x4ABFA0` | `0x1B` | `0x35` | `0x42B510` |
| `0x42B24B` | `0x4AE4E0` | `0x3C` | `0x1B` | `0x42B510` |
| `0x42B2A1` | `0x4AEB68` | `0x28` | `0x3A` | `0x42B510` |
| `0x43E4BE` | `0x4B2C50` | `0x24` | `0x73` | `0x42B510` |
| `0x4267BE` | `0x49CEF8` | `0x0E` | `8` | `0x42B510` |
| `0x426856` | `0x49CF68` | `0x40` | `0x81` | `0x42B510` |

`0x42B510` is an empty destructor and `0x42B4D0` only forwards to it.
`tests/unit/array-lifecycle.test.ts` verifies reverse order, callback RVAs,
record counts and the final cleanup call.

The adjacent fixed-global resource wrappers are also preserved:

| Address | Operation |
| --- | --- |
| `0x42B401` | initialize handle record `0x4AC538` |
| `0x42B422` | close handle record `0x4AC538` through `0x4032D0` |
| `0x42B440` | initialize handle record `0x4AC640` |
| `0x42B461` | close handle record `0x4AC640` through `0x4032D0` |
| `0x42B47F` | clear first dword at `0x4AE4BC` |
| `0x42B4A0` | close record `0x4AE4BC` through `0x418F49` |

## Construction pair

`0x481440` is the forward counterpart to `0x4814E0`. It invokes the record
constructor from the first element through the last, then runs `0x4814B8`.
The following entries use the same bases and record geometry:

| Address | Constructor callback |
| --- | ---: |
| `0x42678F` | `0x42A970` |
| `0x464994` | `0x40ACBC` |
| `0x46A693` | `0x40ACBC` |
| `0x426824` | `0x42AAF0` |
| `0x42B0BE` | `0x42B4B0` |
| `0x42B11A` | `0x42B4F0` |
| `0x42B170` | `0x42B4F0` |
| `0x42B1C6` | `0x45F710` |
| `0x42B21C` | `0x45F710` |
| `0x42B272` | `0x45F710` |
| `0x43E48F` | `0x4430B0` |

The constructor callback bodies remain explicit host/resource boundaries, so
these entries retain partial status while iteration, geometry and callback
order are native.

The UI-side wrappers retain their original `0x10C` record stride and four/two
element counts: `0x464994` uses base `0x4B6168`, and `0x46A693` uses base
`0x4B66A8`. Both invoke constructor RVA `0x40ACBC` from the first record
through the last before `0x4814E0`'s native tail.

`0x43E410` specializes the `0x40E250` list-object constructor with vtable
`0x486738` and clears dword `+0x50`. `0x43E480` runs the actor-table
constructor `0x43E48F` before the fixed `0x43E4AC` cleanup call.

`0x43E340` builds its base object through `0x40E3E0`, constructs the embedded
`0x43E410` list at `+0x24`, and publishes vtable `0x486710`. Its paired
destructor `0x43E3A0` destroys that embedded list through `0x475790` before
running the `0x40E460` owner destructor.
