# Desktop native source reconstruction

This tree is the Windows-only source reconstruction of `Ekd5.exe` and its
runtime DLLs. It is not a remake and it does not share game logic with the Web
implementation.

## Acceptance target

The canonical reference is the untouched game directory. A completed rebuild
must run without loading executable code from `Ekd5.exe`, `AutoDLL.dll` or
`Koeicda.dll`, while remaining indistinguishable from the reference under the
same Windows version, locale, DPI, display mode, audio devices and input trace.

Variable names and source file organisation need not match the lost original
source. Machine-level behaviour, memory layout, call order, Win32/GDI state,
rendering surface, audio commands, timing and observable window behaviour do.

## Reconstruction policy

- The shipped binary is the only authority for behaviour.
- Each recovered function is tracked by its original image base address.
- A function may remain an assembly implementation while its semantics are
  being recovered. It may not be replaced by an invented higher-level model.
- A function advances from `untranslated` to `assembly-source` and then to
  `cxx-source` only when its differential checks pass.
- External resources remain byte-identical to the shipped game unless a
  documented source reconstruction artifact replaces them exactly.
- The original executables are test oracles only, never shipped runtime
  dependencies of the rebuilt executable.

## First baseline

Generate or verify the immutable reference inventory from the repository root:

```powershell
python desktop-native/tools/build_reference_baseline.py
python desktop-native/tools/build_reference_baseline.py --check
```

The command writes:

```text
desktop-native/manifests/reference-modules.json
desktop-native/manifests/function-ledger.json
desktop-native/manifests/baseline-summary.json
```

## Recovered module source

The exact assembly-source baseline is documented in
`docs/desktop-port/mechanical-source-baseline.md`. Its reproducible pipeline is:

```powershell
python desktop-native/tools/recover_module_sources.py
python desktop-native/tools/assemble_recovered_text.py
python desktop-native/tools/snapshot_module_templates.py
python desktop-native/tools/verify_no_executable_template_code.py
python desktop-native/tools/build_recovered_modules.py
python desktop-native/tools/stage_recovered_runtime.py
```

The last command stages a runnable copy at
`desktop-native/build/recovered-runtime/` using only rebuilt modules and the
game's non-code resources.

Run every source, template, module and resource gate with:

```powershell
python desktop-native/tools/run_desktop_acceptance.py
```

## Global speed menu

The native runtime includes a source-built `AutoDLL.dll` proxy. It preserves the
recovered `ASave` and `dummy` exports, loads the byte-identical recovered module
as `AutoDLLCore.dll`, and adds a fourth top-level speed menu with `1x`, `2x`,
`3x` and `5x` options. The implementation and verification contract are in
`docs/desktop-port/speed-extension.md`.

