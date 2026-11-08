# Audit checked APPMENU state reachability.
from __future__ import annotations

import hashlib
import json
from pathlib import Path

import pefile


ROOT=Path(__file__).resolve().parents[1]
EXE=ROOT.parent / 'sanguozhi' / 'analysis' / 'runtime-game' / 'Ekd5.exe'
APPMENU=ROOT / 'data' / 'mappings' / 'native-appmenu.json'
OUTPUT=ROOT / 'data' / 'mappings' / 'native-menu-state-message-audit.json'

STATE_MUTATORS={
    'CheckMenuItem',
    'SetMenuItemInfoA',
    'SetMenuItemInfoW',
    'ModifyMenuA',
    'ModifyMenuW',
    'CheckMenuRadioItem'
}


def main() -> None:
    executable=EXE.read_bytes()
    pe=pefile.PE(data=executable)
    imports=[]
    for entry in getattr(pe,'DIRECTORY_ENTRY_IMPORT',[]):
        for imported in entry.imports:
            name=imported.name.decode('ascii') if imported.name else None
            if name in STATE_MUTATORS:
                imports.append({
                    'dll':entry.dll.decode('ascii'),
                    'name':name
                })
    if imports!=[{'dll':'USER32.dll','name':'CheckMenuItem'}]:
        raise RuntimeError(
            'Expected only the native CheckMenuItem import for menu state'
        )

    menu=json.loads(APPMENU.read_text(encoding='utf-8'))
    rows=[
        *menu['roots'],
        *(
            item
            for popup in menu['popups']
            for item in popup['items']
        )
    ]
    states=sorted({row['state'] for row in rows})
    if 2 in states:
        raise RuntimeError('APPMENU contains a checked row')

    OUTPUT.write_text(json.dumps({
        'source':str(EXE),
        'sha256':hashlib.sha256(executable).hexdigest(),
        'imports':imports,
        'appMenuStates':states,
        'pseudocodeEvidence':[
            'docs/native-main/pseudocode/00475cea.c'
        ],
        'conclusion':'checked APPMENU items are unreachable'
    },indent=2)+'\n',encoding='utf-8')
    print(json.dumps({
        'imports':imports,
        'appMenuStates':states
    },indent=2))


if __name__=='__main__':
    main()
