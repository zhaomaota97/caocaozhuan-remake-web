"""Export enabled/disabled Resource 279 button-label glyph cells."""
from __future__ import annotations

import json
import base64
from pathlib import Path

from PIL import Image


ROOT=Path(__file__).resolve().parents[1]
CAPTURE=(
    ROOT / 'docs' / 'reverse-engineering' /
    'native-live-ui-states-20261025' / 'action-menu-template'
)
OUTPUT=ROOT / 'data' / 'mappings' / 'native-action-menu-glyphs.json'
CONTROLS=((0x507,'攻击'),(0x508,'策略'),(0x509,'道具'),(0x50B,'待命'))
VERTICAL_OFFSET=0
CANCEL_LABEL='\u53d6\u6d88'


def extract_mask(image:Image.Image,x:int,y:int,threshold:int) -> str:
    mask=bytearray(0x20)
    for row in range(12):
        for column in range(12):
            value=image.getpixel((x+column,y+row))[0]
            if value>=threshold:
                continue
            source_row=row+VERTICAL_OFFSET
            mask[source_row*2+column//8]|=1<<(7-column%8)
    return mask.hex().upper()


def main() -> None:
    occurrences=[]
    for state,prefix,threshold in (
        ('enabled','enabled',1),
        ('disabled','all-disabled',220),
    ):
        for control,label in CONTROLS:
            source=CAPTURE / (
                f'resource-279-direct-paint-{prefix}-{control:X}.png'
            )
            image=Image.open(source).convert('RGB')
            for index,character in enumerate(label):
                x=28+index*12
                occurrences.append({
                    'resourceId':279,'state':state,'label':label,
                    'index':index,'character':character,
                    'code':int.from_bytes(character.encode('gbk'),'big'),
                    'cell':[x,4],
                    'maskHex':extract_mask(image,x,4,threshold)
                })
    # Control 2 bypasses the icon-table argument and is painted by the same
    # 0x45BD05 -> 0x471981 path. Use the live inactive client capture to avoid
    # the direct resource composite's first-row focus dots.
    cancel=Image.open(
        CAPTURE/'resource-279-live-client-20261028.png'
    ).convert('RGB')
    for state in ('enabled','disabled'):
        for index,character in enumerate(CANCEL_LABEL):
            mask=bytearray.fromhex(extract_mask(cancel,28+index*12,99,128))
            occurrences.append({
                'resourceId':279,'state':state,'label':CANCEL_LABEL,
                'index':index,'character':character,
                'code':int.from_bytes(character.encode('gbk'),'big'),
                'cell':[28+index*12,99],
                'maskHex':mask.hex().upper()
            })
    face=json.loads((ROOT/'data/mappings/native-system-face-pattern.json').read_text(
        encoding='utf-8'
    ))
    face_indices=base64.b64decode(face['indicesBase64'])
    face_shades={int(key):value for key,value in face['shadeByIndex'].items()}
    background_masks=[]
    label=CONTROLS[2][1]
    width,height=24,13
    row_bytes=(width+7)//8
    mask=bytearray(row_bytes*height)
    for row in range(height):
        for column in range(width):
            x,y=28+column,48+row
            native=cancel.getpixel((x,y))[0]
            expected=face_shades[
                face_indices[(y%face['height'])*face['width']+x%face['width']]
            ]
            if native==255 and expected==240:
                mask[row*row_bytes+column//8]|=1<<(7-column%8)
    background_masks.append({
        'resourceId':279,'state':'disabled','label':label,
        'width':width,'height':height,'maskHex':mask.hex().upper()
    })
    OUTPUT.write_text(json.dumps({
        'source':(
            'native Resource 279 0x45BD05/0x4719B4 direct paint; '
            'control-2 label from resource-279-live-client-20261028.png'
        ),
        'evidence':[
            'docs/native-main/pseudocode/0045bd05.c',
            'docs/native-main/pseudocode/004719b4.c',
            'native-action-menu-template-20261025.md'
        ],
        'glyphWidth':12,'glyphHeight':12,'advance':12,
        'verticalOffset':VERTICAL_OFFSET,'occurrences':occurrences,
        'disabledBackgroundMasks':background_masks
    },ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'Exported {len(occurrences)} action-menu glyph cells to {OUTPUT}')


if __name__=='__main__':
    main()
