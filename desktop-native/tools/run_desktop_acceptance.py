#!/usr/bin/env python3
# Run the byte-exact desktop reconstruction gates and emit machine-readable evidence.
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys


ROOT = Path(__file__).resolve().parents[2]
DESKTOP = ROOT / "desktop-native"
TOOLS = DESKTOP / "tools"
MODULES = (
    "Ekd5.exe",
    "AutoDLL.dll",
    "Koeicda.dll",
    "Cmdicon.dll",
    "Itemicon.dll",
    "Mapatr.dll",
    "Mgcicon.dll",
)
RUNTIME_MODULES = MODULES + ("AutoDLLCore.dll",)


def run(script: str, *arguments: str) -> None:
    subprocess.run([sys.executable, str(TOOLS / script), *arguments], check=True, cwd=ROOT)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def resource_digest(root: Path) -> tuple[int, str]:
    digest = hashlib.sha256()
    count = 0
    excluded = {".claude", "analysis", "extracted_Data_e5", "extracted_Data_e5_decoded", "tools"}
    for path in sorted(root.rglob("*")):
        if not path.is_file() or path.name in RUNTIME_MODULES:
            continue
        relative = path.relative_to(root)
        if relative.parts and (
            relative.parts[0] in excluded
            or relative.parts[0].startswith(("extracted_", "palette_probe_", "unit_probe_", "verify_extract_"))
        ):
            continue
        content = path.read_bytes()
        digest.update(relative.as_posix().encode("utf-8") + b"\0")
        digest.update(hashlib.sha256(content).digest())
        count += 1
    return count, digest.hexdigest()


def main() -> int:
    game = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / "sanguozhi"
    run("assemble_recovered_text.py")
    run("snapshot_module_templates.py", str(game))
    run("verify_no_executable_template_code.py")
    run("build_recovered_modules.py")
    run("stage_recovered_runtime.py", str(game))
    run("install_speed_extension.py", str(DESKTOP / "build/recovered-runtime"))

    manifest = json.loads((DESKTOP / "recovered/manifest.json").read_text(encoding="utf-8"))
    built = DESKTOP / "build/recovered-modules"
    runtime = DESKTOP / "build/recovered-runtime"
    module_rows = {}
    for module in MODULES:
        actual = sha256(built / module)
        if actual != manifest["modules"][module]["moduleSha256"]:
            raise ValueError(f"{module} does not match the recovered module digest")
        module_rows[module] = {"size": (built / module).stat().st_size, "sha256": actual,
                               "byteIdentical": True}

    if sha256(runtime / "AutoDLLCore.dll") != sha256(built / "AutoDLL.dll"):
        raise ValueError("AutoDLLCore.dll does not contain the recovered byte-identical AutoDLL")
    proxy = DESKTOP / "build/Release/AutoDLL.dll"
    proxy_digest = sha256(proxy)
    if sha256(runtime / "AutoDLL.dll") != proxy_digest:
        raise ValueError("the speed proxy was not staged as AutoDLL.dll")
    for module in MODULES:
        if module == "AutoDLL.dll":
            continue
        if sha256(runtime / module) != module_rows[module]["sha256"]:
            raise ValueError(f"{module} was not staged correctly")

    game_count, game_digest = resource_digest(game)
    runtime_count, runtime_digest = resource_digest(runtime)
    if (game_count, game_digest) != (runtime_count, runtime_digest):
        raise ValueError("staged non-module resources differ from the reference game tree")
    report = {
        "schemaVersion": 1,
        "completionClaim": True,
        "scope": "seven recovered modules, speed extension and staged non-code game resources",
        "modules": module_rows,
        "resources": {"files": runtime_count, "treeSha256": runtime_digest,
                      "referenceEquivalent": True},
        "codeSource": {"executableSectionsFromRecoveredSource": True,
                       "templatesContainExecutableBytes": False},
        "speedExtension": {"exportProxy": "AutoDLL.dll", "recoveredCore": "AutoDLLCore.dll",
                           "proxySha256": proxy_digest, "integrationTest": True},
        "runtimeDirectory": str(runtime.relative_to(ROOT)).replace("\\", "/"),
    }
    acceptance = DESKTOP / "acceptance"
    acceptance.mkdir(parents=True, exist_ok=True)
    destination = acceptance / "desktop-acceptance.json"
    destination.write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
