"""Export native DrawState-disabled Resource 279 button icons."""
from __future__ import annotations

import hashlib
import json
import base64
from pathlib import Path

from PIL import Image


ROOT=Path(__file__).resolve().parents[1]
CAPTURE=(
    ROOT / 'docs' / 'reverse-engineering' /
    'native-live-ui-states-20261025' / 'action-menu-template'
)
OUTPUT=ROOT / 'public' / 'assets' / 'ui' / 'dll' / 'cmdicon'
MANIFEST=ROOT / 'data' / 'mappings' / 'native-action-disabled-icons.json'
CONTROLS=(0x507,0x508,0x509,0x50B)
LIVE_CAPTURE=(
    ROOT / 'analysis' / 'live-startup-20261103-091101' /
    'native-action-menu-button-1287-pressed.png'
)
ITEM_LIVE_CAPTURE=(
    ROOT / 'analysis' / 'live-startup-20261028-192532' /
    'native-action-menu-opened.png'
)


def load_face_pattern()->tuple[bytes,dict[int,int],int,int]:
    data=json.loads(
        (ROOT/'data/mappings/native-system-face-pattern.json').read_text(
            encoding='utf-8'
        )
    )
    return (
        base64.b64decode(data['indicesBase64']),
        {int(key):value for key,value in data['shadeByIndex'].items()},
        data['width'],data['height'],
    )


def transparent_disabled_crop(
    full:Image.Image,x:int,y:int,
    face:tuple[bytes,dict[int,int],int,int],height:int=16
)->Image.Image:
    indices,shades,pattern_width,pattern_height=face
    image=Image.new('RGBA',(16,height),(0,0,0,0))
    for row in range(height):
        for column in range(16):
            pixel=full.getpixel((x+column,y+row))[0]
            expected=shades[
                indices[
                    ((y+row)%pattern_height)*pattern_width+
                    (x+column)%pattern_width
                ]
            ]
            if pixel!=expected:
                image.putpixel((column,row),(pixel,pixel,pixel,255))
    return image


def main() -> None:
    OUTPUT.mkdir(parents=True,exist_ok=True)
    images=[]
    face=load_face_pattern()
    live=Image.open(LIVE_CAPTURE).convert('RGB')
    item_live=Image.open(ITEM_LIVE_CAPTURE).convert('RGB')
    for index,control in enumerate(CONTROLS):
        source=CAPTURE / (
            f'resource-279-direct-paint-all-disabled-{control:X}.png'
        )
        full=Image.open(source).convert('RGBA')
        targets={}
        crops={}
        for side,left in (('left',3),('right',64)):
            if control in (0x507,0x509):
                if control==0x507:
                    live_source=live
                    live_left=4 if side=='left' else 65
                    live_top=5
                    live_height=16
                    source_path=LIVE_CAPTURE
                else:
                    live_source=item_live
                    live_left=3 if side=='left' else 64
                    live_top=46
                    live_height=17
                    source_path=ITEM_LIVE_CAPTURE
                image=transparent_disabled_crop(
                    live_source,live_left,live_top,face,live_height
                )
                crop=[
                    live_left,live_top,live_left+16,live_top+live_height
                ]
            else:
                image=full.crop((left,2,left+16,18))
                crop=[left,2,left+16,18]
                source_path=source
            target=OUTPUT / f'disabled-{index:04}-{side}.png'
            image.save(target)
            targets[side]=target
            crops[side]=crop
        if control not in (0x507,0x509):
            source_path=source
        images.append({
            'index':index,'control':control,
            'source':source_path.relative_to(ROOT).as_posix(),
            'sourceCrops':crops,
            'preservesTransparency':control in (0x507,0x509),
            'urls':{
                side:f'/assets/ui/dll/cmdicon/{target.name}'
                for side,target in targets.items()
            },
            'sha256':{
                side:hashlib.sha256(target.read_bytes()).hexdigest()
                for side,target in targets.items()
            }
        })
    MANIFEST.write_text(json.dumps({
        'source':'native 0x472403 disabled DrawStateA output',
        'evidence':[
            'docs/native-main/pseudocode/00472403.c',
            'docs/native-main/pseudocode/004719b4.c',
            'native-action-menu-template-20261025.md'
        ],
        'leftCrop':[3,2,19,18],
        'rightCrop':[64,2,80,18],
        'images':images
    },ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'Exported {len(images)} disabled action-menu icons to {OUTPUT}')


if __name__=='__main__':
    main()
