# Native ABI baseline

The shipped `Ekd5.exe` is PE32 x86, image base `0x00400000`, GUI subsystem,
operating-system/subsystem version `4.0`, 2 MiB reserved stack, 4 KiB initial
stack, 1 MiB reserved heap and no dynamic-base, NX-compat, loader-flag or DLL
characteristic bits in its optional header. Its linker is version 5.10, matching
the Visual Studio 1998-era CRT fragments identified by Ghidra.

The reconstructed project therefore targets MSVC x86, static runtime, original
image base, original stack reservation and no modern security-header
characteristics. Modern linkers reject subsystem version 4.0, so
`tools/patch_pe_baseline.py` applies the original header values after linking.
This is a build artifact transform; it does not change source semantics.

The original entry control flow is:

```text
0x004817e0 CRT entry
  -> 0x004755b4 application start
    -> 0x00475264 register class and create main window
    -> 0x0042b941 post-startup application setup
    -> 0x00425fa8 destroy startup cursor table
```

At `0x00475264`, the main class uses style `0x100B`, background brush `6`,
resource menu `APPMENU`, window style `0x023F0000`, a minimum client size of
`640x392`, 16-pixel rounding and timer `999` with a 500 ms period. These values
are source constraints, not visual approximations.
