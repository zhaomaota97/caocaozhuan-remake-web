# Native item descriptor lifecycle

The final `0x40D` record helpers are ported in
`src/native/functions/itemRecordLifecycle.ts`.

`0x40DCCE` consumes 36 input bytes and writes a 40-byte descriptor:

```text
source +0x00/+0x01 -> output dword +0x00
source +0x02/+0x03 -> output dword +0x04
source +0x04..0x13 -> output +0x08..0x17
source +0x14..0x23 -> output +0x18..0x27
```

The returned cursor is the original cursor plus `36`.

`0x40DF70` initializes the base object and writes vtable `0x486480`.
`0x40DEC0` calls that base constructor, initializes the embedded image object at
record `+0x2C`, then writes vtable `0x486458`. The matching
`0x40DF20` destructor destroys the image subobject before calling
`0x40DF90`, which delegates the base teardown to the host.

The four constructor/destructor functions are now fully ported. Allocation,
nested image construction/destruction and base-object teardown remain host
sinks; call order, offsets and vtable constants stay in the native functions.
