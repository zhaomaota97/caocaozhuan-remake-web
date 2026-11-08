#!/usr/bin/env python3
"""Extract and classify call edges from Rizin's analyzed PE functions.

Rizin reports the memory operand of `call dword [slot]` as a CALL target.
Those entries are not direct call targets: they reach a function pointer loaded
at runtime. Read each call-site instruction so the inventory can distinguish a
real direct edge from a delay-load/IAT or register dispatch instead of silently
counting the slot address as an unresolved function.
"""
import csv
import json
import re
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[3]
game_root = root.parent / "sanguozhi"
rizin = r"C:\Program Files\Rizin\bin\rizin.exe"
dlls = sorted(game_root.glob("*.dll"))
out = root / "analysis" / "dll-calls.csv"
ansi = re.compile(r"\x1b\[[0-9;?]*[A-Za-z]")


def call_kind(
    site_bytes: str,
    callee: str,
    caller: int | None,
    caller_size: int,
    import_by_plt: dict[str, str],
) -> str:
    if callee.lower() in import_by_plt:
        return "imported"
    if not site_bytes:
        return "unresolved"
    if site_bytes.startswith("e8"):
        target = int(callee, 16)
        if caller is not None and caller <= target < caller + caller_size:
            return "direct-local"
        return "direct"
    if site_bytes.startswith("ff"):
        modrm = int(site_bytes[2:4], 16)
        if (modrm & 0x38) == 0x10:
            return "indirect-memory"
        if (modrm & 0x38) == 0x18:
            return "indirect-register"
    return "unresolved"


edges = []
for dll in dlls:
    cmd = [rizin, "-q", "-c", "aaa", "-c", "aflj", str(dll)]
    p = subprocess.run(cmd, capture_output=True, text=True, check=True)
    funcs = json.loads(p.stdout or "[]")
    imports_cmd = [rizin, "-q", "-c", "iij", str(dll)]
    imports_result = subprocess.run(
        imports_cmd, capture_output=True, text=True, check=True
    )
    imports = json.loads(imports_result.stdout or "[]")
    import_by_plt = {
        f"0x{entry['plt']:x}".lower(): f"{entry['libname']}!{entry['name']}"
        for entry in imports
        if entry.get("plt") is not None
    }

    refs = []
    for fn in funcs:
        caller = fn.get("offset")
        for ref in fn.get("callrefs", []):
            if ref.get("type") == "CALL" and ref.get("to") is not None:
                refs.append((caller, fn.get("size", 0), ref.get("from"), ref["to"]))

    # One Rizin process resolves every call-site opcode; this keeps the pass
    # bounded to one analyzed process per module.
    byte_cmd = [rizin, "-q", "-c", "aaa"]
    sites = sorted({site for _, _, site, _ in refs if site is not None})
    for site in sites:
        byte_cmd.extend(["-c", f"p8 8 @ 0x{site:x}"])
    byte_cmd.append(str(dll))
    raw = subprocess.run(
        byte_cmd, capture_output=True, text=True, encoding="utf-8",
        errors="replace", check=True,
    ).stdout
    lines = [ansi.sub("", line).strip() for line in raw.splitlines()]
    encodings = [line.lower() for line in lines if line and re.fullmatch(r"[0-9a-f]+", line)]
    if len(encodings) != len(sites):
        raise RuntimeError(
            f"{dll.name}: expected {len(sites)} call-site encodings, got {len(encodings)}"
        )
    encoding_by_site = dict(zip(sites, encodings))

    for caller, caller_size, site, target in refs:
        callee = f"0x{target:x}"
        encoding = encoding_by_site.get(site, "") if site is not None else ""
        kind = call_kind(encoding, callee, caller, caller_size, import_by_plt)
        edges.append((
            dll.name,
            f"0x{caller:x}" if caller is not None else "",
            f"0x{site:x}" if site is not None else "",
            callee,
            import_by_plt.get(callee.lower(), ""),
            kind,
        ))

with out.open("w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["dll", "caller", "callSite", "callee", "calleeSymbol", "callKind"])
    w.writerows(edges)
print(f"wrote {out} ({len(edges)} classified call edges)")
