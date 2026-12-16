# Native speed extension

## Source boundary

The game kernel is the recovered instruction source under
`desktop-native/recovered/`, not the shipped original binary. `Ekd5.exe`,
`AutoDLL.dll`, `Koeicda.dll` and the resource DLLs are rebuilt from that source
and code-free PE templates. Their executable sections are accepted only when
their byte length and SHA-256 match the reference modules exactly.

The speed control is a new Win32 source module. It does not alter the recovered
`Ekd5.exe` control flow or require an external original executable at runtime.

## Runtime layout

The recovered `AutoDLL.dll` is installed as `AutoDLLCore.dll`. A source-built
proxy takes its place as `AutoDLL.dll` and preserves the original `ASave` and
`dummy` exports with naked x86 thunks. The proxy loads the recovered core and
adds the speed menu to the main game window.

The extension adds a fourth top-level item whose label is Unicode U+500D U+901F,
after the three original top-level menus. Its radio items are `1x`, `2x`, `3x`
and `5x`; `1x` is selected by default. Reloading `APPMENU` removes the dynamic
item, so the extension restores it whenever the menu is rebuilt.

## Timing contract

The following imports are redirected process-wide in recovered game modules:

- `KERNEL32!GetTickCount`
- `KERNEL32!Sleep`
- `USER32!SetTimer`
- `USER32!KillTimer`

The clock keeps a continuous virtual time base when the speed changes, `Sleep`
and timer periods are divided by the selected multiplier, and existing timers
are re-registered without shifting their virtual deadlines. At `1x`, every path
uses the native timing behaviour.

## Build and verification

Build the recovered modules first, then build, test and install the extension:

```powershell
python desktop-native/tools/build_recovered_modules.py
python desktop-native/tools/install_speed_extension.py desktop-native/build/recovered-runtime
```

The integration test verifies the menu labels, default selection, all four
speeds, clock scaling, menu restoration after `APPMENU` replacement, and the
`ASave`/`dummy` export thunks. Acceptance evidence is written to
`desktop-native/acceptance/speed-extension.json`.

Because Windows locks a loaded DLL, an already-running game must be restarted
once after replacing `AutoDLL.dll`; subsequent launches need no special step.
