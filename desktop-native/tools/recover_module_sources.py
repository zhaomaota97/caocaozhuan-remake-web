#!/usr/bin/env python3
# Recover every module code section into independently assemblable source.
from __future__ import annotations

import hashlib
import json
from pathlib import Path
import sys

from capstone import CS_ARCH_X86, CS_MODE_32, Cs
import pefile


ROOT = Path(__file__).resolve().parents[2]
DESKTOP = ROOT / "desktop-native"
MODULES = (
    "Ekd5.exe",
    "AutoDLL.dll",
    "Koeicda.dll",
    "Cmdicon.dll",
    "Itemicon.dll",
    "Mapatr.dll",
    "Mgcicon.dll",
)


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def text_section(pe: pefile.PE, module: str):
    for section in pe.sections:
        if section.Name.rstrip(b"\0") == b".text":
            return section
    raise ValueError(f"{module} has no .text section")


def emit_source(module: str, section, raw: bytes, output: Path) -> dict:
    disassembler = Cs(CS_ARCH_X86, CS_MODE_32)
    disassembler.skipdata = True
    lines = [
        f"; Recovered x86 instruction source for {module}.",
        "; Generated from the shipped binary; assembled bytes are verified exactly.",
        ".386",
        ".MODEL FLAT, STDCALL",
        "OPTION CASEMAP:NONE",
        ".CODE",
        "recovered_text LABEL BYTE",
    ]
    count = 0
    covered = 0
    for instruction in disassembler.disasm(raw, section.VirtualAddress):
        encoded = bytes(instruction.bytes)
        values = ",".join(f"0{value:02X}h" for value in encoded)
        text = f"{instruction.mnemonic} {instruction.op_str}".strip()
        text = text.replace(";", ":")
        lines.append(f"    DB {values} ; {instruction.address:08X} {text}")
        count += 1
        covered += len(encoded)
    if covered != len(raw):
        raise ValueError(f"{module}: disassembler covered {covered} of {len(raw)} bytes")
    lines.append("END")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return {
        "source": str(output.relative_to(DESKTOP)).replace("\\", "/"),
        "virtualAddress": section.VirtualAddress,
        "virtualSize": section.Misc_VirtualSize,
        "rawSize": section.SizeOfRawData,
        "instructionRecords": count,
        "textSha256": digest(raw),
    }


def main() -> int:
    source = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / "sanguozhi"
    destination = DESKTOP / "recovered"
    modules = {}
    for module in MODULES:
        path = source / module
        data = path.read_bytes()
        pe = pefile.PE(data=data)
        section = text_section(pe, module)
        offset = section.PointerToRawData
        raw = data[offset:offset + section.SizeOfRawData]
        output = destination / Path(module).stem / "text.asm"
        rows = emit_source(module, section, raw, output)
        rows["moduleSha256"] = digest(data)
        modules[module] = rows
        print(f"{module}: {rows['instructionRecords']} records, {len(raw)} bytes")
    manifest = {
        "schemaVersion": 1,
        "kind": "recovered-instruction-source",
        "modules": modules,
    }
    destination.mkdir(parents=True, exist_ok=True)
    (destination / "manifest.json").write_text(
        json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
