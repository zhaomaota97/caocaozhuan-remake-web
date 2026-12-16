#!/usr/bin/env python3
# Build, test and install the Win32 speed extension around the recovered AutoDLL.
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

import lief


ROOT = Path(__file__).resolve().parents[2]
DESKTOP = ROOT / "desktop-native"
BUILD = DESKTOP / "build"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def find_cmake() -> Path:
    configured = os.environ.get("CMAKE_EXE")
    if configured:
        return Path(configured)
    found = shutil.which("cmake")
    if found:
        return Path(found)
    roots = (
        Path(r"C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools"),
        Path(r"C:\Program Files\Microsoft Visual Studio\2022"),
    )
    candidates = []
    for root in roots:
        candidates.extend(root.glob("**/CMake/bin/cmake.exe"))
    if not candidates:
        raise FileNotFoundError("cmake.exe was not found")
    return sorted(candidates, key=lambda path: len(path.parts), reverse=True)[0]


def verify_proxy(proxy: Path) -> None:
    module = lief.parse(str(proxy))
    if getattr(module.header.machine, "name", "") != "I386":
        raise ValueError("AutoDLL proxy is not x86")
    exports = {item.name for item in module.exported_functions}
    if exports != {"ASave", "dummy"}:
        raise ValueError(f"AutoDLL proxy exports are {sorted(exports)}, expected ASave and dummy")


def main() -> int:
    runtime = Path(sys.argv[1]) if len(sys.argv) > 1 else BUILD / "recovered-runtime"
    core_source = BUILD / "recovered-modules/AutoDLL.dll"
    if not core_source.is_file():
        raise FileNotFoundError("build the recovered modules before installing the speed extension")

    cmake = find_cmake()
    subprocess.run(
        [str(cmake), "-S", str(DESKTOP), "-B", str(BUILD), "-G", "Visual Studio 17 2022", "-A", "Win32"],
        check=True,
        cwd=ROOT,
    )
    subprocess.run(
        [str(cmake), "--build", str(BUILD), "--config", "Release", "--target",
         "AutoDLLProxy", "AutoDLLProxyTestCore", "AutoDLLProxyTest"],
        check=True,
        cwd=ROOT,
    )

    release = BUILD / "Release"
    proxy = release / "AutoDLL.dll"
    verify_proxy(proxy)
    subprocess.run([str(release / "AutoDLLProxyTest.exe")], check=True, cwd=release)

    extension = BUILD / "speed-extension"
    extension.mkdir(parents=True, exist_ok=True)
    extension_core = extension / "AutoDLLCore.dll"
    extension_proxy = extension / "AutoDLL.dll"
    shutil.copy2(core_source, extension_core)
    shutil.copy2(proxy, extension_proxy)

    runtime.mkdir(parents=True, exist_ok=True)
    shutil.copy2(extension_core, runtime / "AutoDLLCore.dll")
    shutil.copy2(extension_proxy, runtime / "AutoDLL.dll")

    report = {
        "schemaVersion": 1,
        "proxy": {"size": extension_proxy.stat().st_size, "sha256": sha256(extension_proxy)},
        "core": {"size": extension_core.stat().st_size, "sha256": sha256(extension_core),
                 "sourceEquivalent": sha256(extension_core) == sha256(core_source)},
        "exports": ["ASave", "dummy"],
        "menu": {"label": "\u500d\u901f", "items": ["1x", "2x", "3x", "5x"], "default": "1x"},
        "editor": {
            "label": "\u7f16\u8f91\u5668",
            "classCount": 53,
            "rangeShapeField": {"tableRva": "0x000abfa0", "recordSize": "0x1b", "offset": "0x01"},
            "rangeShapeValues": [0, 31],
            "editsActiveProcessOnly": True,
            "evidence": [
                "docs/native-main/pseudocode/0043f8be.c",
                "docs/reverse-engineering/data-initialization-port.md",
                "docs/reverse-engineering/native-class-names.md",
            ],
        },
        "timingHooks": ["GetTickCount", "Sleep", "SetTimer", "KillTimer"],
        "integrationTest": True,
        "runtime": str(runtime.resolve().relative_to(ROOT)).replace("\\", "/")
        if runtime.resolve().is_relative_to(ROOT) else str(runtime.resolve()),
    }
    acceptance = DESKTOP / "acceptance"
    acceptance.mkdir(parents=True, exist_ok=True)
    (acceptance / "speed-extension.json").write_text(
        json.dumps(report, ensure_ascii=True, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    print(json.dumps(report, ensure_ascii=True, indent=2, sort_keys=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
