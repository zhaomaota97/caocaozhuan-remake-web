"""Locate native writes to the global animation phase byte."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from capstone import CS_ARCH_X86, CS_GRP_CALL, CS_MODE_32, CS_OP_IMM, Cs


ROOT=Path(__file__).resolve().parents[1]
IMAGE_SCN_MEM_EXECUTE=0x20000000
PHASE_BASE=0x004B3D08
PHASE_INCREMENT=0x00406730


def executable_sections(image:bytes):
    pe=int.from_bytes(image[0x3c:0x40],'little')
    count=int.from_bytes(image[pe+6:pe+8],'little')
    optional_size=int.from_bytes(image[pe+20:pe+22],'little')
    image_base=int.from_bytes(image[pe+24+28:pe+24+32],'little')
    table=pe+24+optional_size
    for index in range(count):
        offset=table+index*40
        virtual_address=int.from_bytes(image[offset+12:offset+16],'little')
        raw_size=int.from_bytes(image[offset+16:offset+20],'little')
        raw_offset=int.from_bytes(image[offset+20:offset+24],'little')
        characteristics=int.from_bytes(image[offset+36:offset+40],'little')
        if characteristics&IMAGE_SCN_MEM_EXECUTE:
            yield image_base+virtual_address,image[raw_offset:raw_offset+raw_size]


def main()->None:
    parser=argparse.ArgumentParser()
    parser.add_argument('--exe',type=Path,default=ROOT.parent/'sanguozhi/Ekd5.exe')
    parser.add_argument(
        '--report',type=Path,
        default=ROOT/'analysis/native-animation-phase-writers.json'
    )
    args=parser.parse_args()
    image=args.exe.read_bytes()
    disassembler=Cs(CS_ARCH_X86,CS_MODE_32)
    disassembler.detail=True
    base_loads=[]
    increment_calls=[]
    for address,code in executable_sections(image):
        for instruction in disassembler.disasm(code,address):
            if any(
                operand.type==CS_OP_IMM and operand.imm==PHASE_BASE
                for operand in instruction.operands
            ):
                base_loads.append(instruction.address)
            if (
                instruction.group(CS_GRP_CALL)
                and instruction.operands
                and instruction.operands[0].type==CS_OP_IMM
                and instruction.operands[0].imm==PHASE_INCREMENT
            ):
                increment_calls.append(instruction.address)
    report={
        'source':str(args.exe.relative_to(ROOT.parent)).replace('\\','/'),
        'phaseBase':hex(PHASE_BASE),
        'incrementFunction':hex(PHASE_INCREMENT),
        'incrementFunctionEvidence':'docs/native-main/pseudocode/00406730.c',
        'baseLoadSites':[hex(address) for address in base_loads],
        'incrementCallSites':[hex(address) for address in increment_calls],
        'containingController':'0x004044E9',
        'controllerEvidence':'docs/native-main/pseudocode/004044e9.c',
        'idleCadenceEvidence':'analysis/native-idle-phase-wait.json',
        'passed':len(base_loads)==2 and increment_calls==[
            0x00404708,0x0040493B
        ],
    }
    encoded=json.dumps(report,indent=2)+'\n'
    print(encoded,end='')
    args.report.parent.mkdir(parents=True,exist_ok=True)
    args.report.write_text(encoded,encoding='utf-8')
    if not report['passed']:
        raise SystemExit('Native animation phase writer sites changed')


if __name__=='__main__':
    main()
