"""Summarize the classified Rizin DLL call-edge extraction."""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
rows = list(csv.DictReader((ROOT / "analysis/dll-calls.csv").open(encoding="utf-8-sig")))
inv = {
    x["file"]: x
    for x in json.loads(
        (ROOT / "analysis/dll-rizin-inventory.json").read_text(encoding="utf-8")
    )
}
stats = {}
for module in sorted(inv):
    module_rows = [x for x in rows if x["dll"] == module]
    callers = {x["caller"] for x in module_rows}
    callees = {x["calleeSymbol"] or x["callee"] for x in module_rows}
    known = {f'0x{f["address"]:x}' for f in inv[module]["functions"]}
    internal = sum(
        1 for x in module_rows
        if x.get("callKind") == "direct" and x["callee"].lower() in known
    )
    local = sum(1 for x in module_rows if x.get("callKind") == "direct-local")
    imported = sum(1 for x in module_rows if x.get("callKind") == "imported")
    indirect_memory = sum(
        1 for x in module_rows if x.get("callKind") == "indirect-memory"
    )
    indirect_register = sum(
        1 for x in module_rows if x.get("callKind") == "indirect-register"
    )
    unresolved = sum(1 for x in module_rows if x.get("callKind") == "unresolved")
    stats[module] = {
        "functions": inv[module]["function_count"],
        "edges": len(module_rows),
        "callers": len(callers),
        "callees": len(callees),
        "internalEdges": internal,
        "localEdges": local,
        "importedEdges": imported,
        "indirectMemoryEdges": indirect_memory,
        "indirectRegisterEdges": indirect_register,
        "unresolvedEdges": unresolved,
    }
(ROOT / "analysis/dll-callgraph-summary.json").write_text(
    json.dumps(stats, indent=2) + "\n", encoding="utf-8"
)
lines = [
    "# DLL static callgraph summary",
    "",
    "Source: `analysis/dll-calls.csv` generated from Rizin disassembly. Addresses are module virtual addresses.",
    "",
    "| Module | Functions | Edges | Caller nodes | Callee nodes | Internal | Local helper | Imported API | Indirect memory | Indirect register | Unresolved |",
    "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
]
for name, row in stats.items():
    lines.append(
        f"| `{name}` | {row['functions']} | {row['edges']} | {row['callers']} | "
        f"{row['callees']} | {row['internalEdges']} | {row['localEdges']} | {row['importedEdges']} | "
        f"{row['indirectMemoryEdges']} | {row['indirectRegisterEdges']} | "
        f"{row['unresolvedEdges']} |"
    )
lines += [
    "",
    "## Interpretation",
    "",
    "- The four icon/map DLLs share identical `.text` and are resource variants; their repeated edges are common loader/window code.",
    "- `AutoDLL.dll` has an independent 108-function graph and the exported `ASave` jump bridge documented separately.",
    "- `Koeicda.dll` has its own exported audio wrapper surface; the CSV is a static edge inventory, not proof of playback timing.",
    "- Imported edges are resolved through the PE import table to `library!function`.",
    "- `direct-local` edges target a helper block inside the caller's analyzed function extent; Rizin does not split that helper into a separate function.",
    "- `indirect-memory` edges execute the function pointer stored at the reported callee slot. Rizin's slot operand is not a function address, so these rows are no longer mislabeled as unresolved direct targets.",
    "- `indirect-register` edges dispatch through runtime-computed registers. Imported API behavior and callback targets reached through these edges remain outside the static direct-call claim.",
]
(ROOT / "analysis/dll-callgraph-summary.md").write_text(
    "\n".join(lines) + "\n", encoding="utf-8"
)
print(f"Summarized {len(stats)} DLL graphs, {len(rows)} edges")
