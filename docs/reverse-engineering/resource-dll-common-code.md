# Resource DLL common-code audit

Rizin finds 74 functions in each of `Cmdicon.dll`, `Itemicon.dll`,
`Mapatr.dll`, and `Mgcicon.dll`. They expose only module-entry resources, and
their `.text` SHA-256 is identical:

```text
e48333d5c7e7e1fc3e420d4070c8b94f25f258cf14be84d46582b9ecc3c002ff
```

The differences are resource sections: the icon, map, or menu image count
changes. The evidence supports treating them as four resource variants of one
common loader/window implementation, not four independent gameplay
controllers. Business semantics belong in the resource-ID mapping; the common
host code does not need to be analyzed four times.

Resource counts are `Cmdicon.dll` 4, `Itemicon.dll` 210, `Mapatr.dll` 28 and
`Mgcicon.dll` 62. All four use Windows resource type `2` (image).

The regenerated classified graph is in `analysis/dll-rizin-inventory.json`,
`analysis/dll-calls.csv`, `analysis/dll-function-inventory-audit.json`, and
`analysis/dll-callgraph-summary.md`. It contains 515 functions and 1,866
classified call sites across all six shipped DLLs: 1,373 direct module calls,
14 local helper calls, 459 resolved imports and 20 calls through runtime
function-pointer slots. `npm run inventory:dll` regenerates the inventory and
`npm run verify:dll-functions` checks it for staleness.

The runtime slots and imported API semantics remain explicit DLL boundaries;
their slot operands are no longer misclassified as unresolved function
addresses.
