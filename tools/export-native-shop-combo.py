"""Export the native owner-draw shop ComboBox drop-button chrome."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image


ROOT=Path(__file__).resolve().parents[1]
CAPTURE=ROOT / 'docs' / 'reverse-engineering' / 'native-dialog-references'
OUTPUT=ROOT / 'public' / 'assets' / 'ui'
MANIFEST=ROOT / 'data' / 'mappings' / 'native-shop-combo.json'


def button_crop(resource:str) -> Image.Image:
    return Image.open(CAPTURE/f'{resource}.png').convert('RGBA').crop(
        (8+380+131,31+9,8+380+150,31+9+24)
    )


def field_crop(resource:str) -> Image.Image:
    return Image.open(CAPTURE/f'{resource}.png').convert('RGBA').crop(
        (8+380,31+9,8+380+150,31+9+24)
    )


def main() -> None:
    captures={}
    fields={}
    for resource in ('327','328'):
        target=OUTPUT/f'native-shop-combo-button-{resource}.png'
        button_crop(resource).save(target)
        captures[resource]={
            'url':f'/assets/ui/{target.name}',
            'sha256':hashlib.sha256(target.read_bytes()).hexdigest()
        }
        field=OUTPUT/f'native-shop-combo-field-{resource}.png'
        field_crop(resource).save(field)
        fields[resource]={
            'url':f'/assets/ui/{field.name}',
            'sha256':hashlib.sha256(field.read_bytes()).hexdigest()
        }
    MANIFEST.write_text(json.dumps({
        'source':'native resource 327/328 ComboBox control 1098',
        'capture':['native-dialog-references/327.png',
          'native-dialog-references/328.png'],
        'controlStyle':'CBS_OWNERDRAWFIXED 0x50210023',
        'comboRect':[380,9,150,24],
        'buttonRect':[131,0,150,24],
        'captures':captures,
        'fields':fields
    },indent=2)+'\n',encoding='utf-8')
    print(f'Exported native shop ComboBox buttons to {OUTPUT}')


if __name__=='__main__':
    main()
