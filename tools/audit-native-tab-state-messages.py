"""Audit whether the shipped game can set individual tab-item state."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

import pefile


ROOT=Path(__file__).resolve().parents[1]
EXE=ROOT.parent / 'sanguozhi' / 'analysis' / 'runtime-game' / 'Ekd5.exe'
OUTPUT=ROOT / 'data' / 'mappings' / 'native-tab-state-message-audit.json'


def main() -> None:
    executable=EXE.read_bytes()
    pe=pefile.PE(data=executable,fast_load=True)
    messages={
        'insertItemA':0x1307,
        'setCurSel':0x130C,
        'setItemA':0x1306,
        'setItemW':0x133D
    }
    counts={}
    for name,value in messages.items():
        needle=value.to_bytes(4,'little')
        counts[name]={
            'message':value,
            'count':sum(section.get_data().count(needle) for section in pe.sections)
        }
    if counts['insertItemA']['count']==0 or counts['setCurSel']['count']==0:
        raise RuntimeError('Expected tab insert/select messages are absent')
    if counts['setItemA']['count'] or counts['setItemW']['count']:
        raise RuntimeError('Game contains a tab item-state write message')
    OUTPUT.write_text(json.dumps({
        'source':str(EXE),
        'sha256':hashlib.sha256(executable).hexdigest(),
        'messages':counts,
        'pseudocodeEvidence':[
            'docs/native-main/pseudocode/0046ec96.c',
            'docs/native-main/pseudocode/00478f7b.c',
            'docs/native-main/pseudocode/00472281.c'
        ],
        'conclusion':'individual tab disabled state is unreachable'
    },indent=2)+'\n',encoding='utf-8')
    print(json.dumps(counts,indent=2))


if __name__=='__main__':
    main()
