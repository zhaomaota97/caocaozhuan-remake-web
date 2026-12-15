#!/usr/bin/env python3
# Build and verify the immutable desktop reconstruction reference inventory.
from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path

import pefile

ROOT = Path(__file__).resolve().parents[2]
MANIFESTS = ROOT / 'desktop-native' / 'manifests'
MODULES = ('Ekd5.exe', 'AutoDLL.dll', 'Koeicda.dll', 'Cmdicon.dll',
           'Itemicon.dll', 'Mapatr.dll', 'Mgcicon.dll')
LOGIC = {'Ekd5.exe', 'AutoDLL.dll', 'Koeicda.dll'}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(block)
    return digest.hexdigest()


def imports(pe: pefile.PE):
    rows = []
    for desc in getattr(pe, 'DIRECTORY_ENTRY_IMPORT', []):
        symbols = [s.name.decode('ascii', 'replace') if s.name else f'ordinal:{s.ordinal}'
                   for s in desc.imports]
        rows.append({'dll': desc.dll.decode('ascii', 'replace'), 'symbols': symbols})
    return rows


def exports(pe: pefile.PE):
    return [{'ordinal': s.ordinal,
             'name': s.name.decode('ascii', 'replace') if s.name else None,
             'rva': s.address}
            for s in getattr(getattr(pe, 'DIRECTORY_ENTRY_EXPORT', None), 'symbols', [])]


def resources(pe: pefile.PE):
    rows = []
    def walk(node, path):
        for entry in node.entries:
            key = entry.name.string.decode('utf-8', 'replace') if entry.name else str(entry.id)
            if hasattr(entry, 'directory'):
                walk(entry.directory, path + [key])
            else:
                data = entry.data.struct
                payload = pe.get_data(data.OffsetToData, data.Size)
                rows.append({'path': path + [key], 'size': len(payload),
                             'sha256': hashlib.sha256(payload).hexdigest()})
    if hasattr(pe, 'DIRECTORY_ENTRY_RESOURCE'):
        walk(pe.DIRECTORY_ENTRY_RESOURCE, [])
    return rows


def inspect(path: Path):
    pe = pefile.PE(str(path), fast_load=False)
    try:
        sections = [{'name': s.Name.rstrip(b'\0').decode('ascii', 'replace'),
                     'virtualAddress': s.VirtualAddress,
                     'virtualSize': s.Misc_VirtualSize,
                     'rawSize': s.SizeOfRawData,
                     'executable': bool(s.Characteristics & 0x20000000),
                     'readable': bool(s.Characteristics & 0x40000000),
                     'writable': bool(s.Characteristics & 0x80000000)}
                    for s in pe.sections]
        return {'file': path.name, 'size': path.stat().st_size,
                'sha256': sha256(path), 'machine': pe.FILE_HEADER.Machine,
                'timestamp': pe.FILE_HEADER.TimeDateStamp,
                'imageBase': pe.OPTIONAL_HEADER.ImageBase,
                'entryRva': pe.OPTIONAL_HEADER.AddressOfEntryPoint,
                'subsystem': pe.OPTIONAL_HEADER.Subsystem,
                'reconstructionClass': 'game-logic' if path.name in LOGIC else 'resource-module',
                'sections': sections, 'imports': imports(pe),
                'exports': exports(pe), 'resources': resources(pe)}
    finally:
        pe.close()


def load(path: Path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def ledger():
    index = load(ROOT / 'data/native/function-index.json')
    dlls = load(ROOT / 'analysis/dll-rizin-inventory.json')
    coverage = load(ROOT / 'data/native/native-code-region-audit.json')
    main = [{'address': f['address'], 'name': f['name'], 'bytes': f['bytes'],
             'calleeCount': len(f.get('callees', [])),
             'decompileStatus': f.get('decompileStatus', 'unknown'),
             'desktopState': 'untranslated', 'desktopSource': None}
            for f in index['functions']]
    modules = [{'module': d['file'],
                'functions': [{'address': '0x{:08x}'.format(f['address']),
                               'name': f.get('name') or 'sub_{:08x}'.format(f['address']),
                               'bytes': f.get('size', 0),
                               'desktopState': 'resource-or-crt' if d['file'] not in LOGIC else 'untranslated',
                               'desktopSource': None}
                              for f in d['functions']]}
               for d in dlls]
    open_gaps = [gap for gap in coverage['gaps'] if not gap.get('fill')]
    return {'schemaVersion': 1,
            'mainModule': {'module': 'Ekd5.exe', 'functionCount': len(main), 'functions': main},
            'dllModules': modules,
            'codeRegionAudit': {
                'scope': coverage['scope'],
                'summary': coverage['codeCoverage'],
                'openGapCount': len(open_gaps),
                'openGaps': open_gaps}}


def build(source: Path):
    missing = [name for name in MODULES if not (source / name).is_file()]
    if missing:
        raise FileNotFoundError(f'Missing canonical modules: {missing}')
    modules = [inspect(source / name) for name in MODULES]
    functions = ledger()
    summary = {'schemaVersion': 1, 'moduleCount': len(modules),
               'gameLogicModuleCount': len(LOGIC),
               'resourceModuleCount': len(MODULES) - len(LOGIC),
               'mainFunctionCount': functions['mainModule']['functionCount'],
               'dllFunctionCount': sum(len(m['functions']) for m in functions['dllModules']),
               'codeCoveragePercent': functions['codeRegionAudit']['summary']['coveragePercent'],
               'unassignedCodeGapCount': functions['codeRegionAudit']['openGapCount'],
               'verifiedFunctionCount': 0, 'completionClaim': False,
               'inputDigests': {
                   'data/native/function-index.json': sha256(ROOT / 'data/native/function-index.json'),
                   'data/native/native-code-region-audit.json': sha256(ROOT / 'data/native/native-code-region-audit.json'),
                   'analysis/dll-rizin-inventory.json': sha256(ROOT / 'analysis/dll-rizin-inventory.json')}}
    reference = {'schemaVersion': 1, 'canonicalSource': 'shipped-game-modules', 'modules': modules}
    return {'reference-modules.json': reference,
            'function-ledger.json': functions,
            'baseline-summary.json': summary}


def text(value):
    return json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + '\n'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--source', type=Path, default=ROOT.parent / 'sanguozhi')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    outputs = build(args.source)
    if args.check:
        stale = [name for name, value in outputs.items()
                 if not (MANIFESTS / name).is_file()
                 or (MANIFESTS / name).read_text(encoding='utf-8') != text(value)]
        if stale:
            print('Stale baseline manifests: ' + ', '.join(stale), file=sys.stderr)
            return 1
    else:
        MANIFESTS.mkdir(parents=True, exist_ok=True)
        for name, value in outputs.items():
            (MANIFESTS / name).write_text(text(value), encoding='utf-8')
    summary = outputs['baseline-summary.json']
    print('Desktop baseline: {} modules, {} main functions, {} DLL functions.'.format(
          summary['moduleCount'], summary['mainFunctionCount'], summary['dllFunctionCount']))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())

