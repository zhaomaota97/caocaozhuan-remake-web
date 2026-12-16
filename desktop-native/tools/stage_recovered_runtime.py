#!/usr/bin/env python3
# Stage rebuilt modules with the game's non-code resources for local execution.
from __future__ import annotations

from pathlib import Path
import shutil
import sys


ROOT = Path(__file__).resolve().parents[2]
DESKTOP = ROOT / "desktop-native"
MODULES = {
    "Ekd5.exe",
    "AutoDLL.dll",
    "Koeicda.dll",
    "Cmdicon.dll",
    "Itemicon.dll",
    "Mapatr.dll",
    "Mgcicon.dll",
}
EXCLUDED_DIRECTORIES = {
    ".claude",
    "analysis",
    "extracted_Data_e5",
    "extracted_Data_e5_decoded",
    "tools",
}


def place(source: Path, destination: Path) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    if destination.exists():
        destination.unlink()
    shutil.copy2(source, destination)


def main() -> int:
    game = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / "sanguozhi"
    built = DESKTOP / "build/recovered-modules"
    runtime = DESKTOP / "build/recovered-runtime"
    runtime.mkdir(parents=True, exist_ok=True)
    for module in MODULES:
        shutil.copy2(built / module, runtime / module)
    proxy = DESKTOP / "build/Release/AutoDLL.dll"
    if proxy.is_file():
        shutil.copy2(built / "AutoDLL.dll", runtime / "AutoDLLCore.dll")
        shutil.copy2(proxy, runtime / "AutoDLL.dll")
    for source in game.iterdir():
        if source.name in MODULES:
            continue
        if source.is_file():
            place(source, runtime / source.name)
            continue
        if not source.is_dir() or source.name in EXCLUDED_DIRECTORIES:
            continue
        if source.name.startswith("extracted_") or source.name.startswith("palette_probe_"):
            continue
        if source.name.startswith("unit_probe_") or source.name.startswith("verify_extract_"):
            continue
        for child in source.rglob("*"):
            if child.is_file():
                place(child, runtime / child.relative_to(game))
    print(f"Recovered runtime staged at {runtime}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
