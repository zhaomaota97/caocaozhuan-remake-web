"""Export Tab glyphs from their live native owner-draw renders.

Resource 166 provides the five unit-info labels from the real game window.
Resource 325 provides the weapon/item labels through the same
``WM_DRAWITEM -> 0x471FDE -> 0x472000`` path in an off-screen probe. The
generic GDI font export remains the fallback for unobserved characters.
"""
from __future__ import annotations

import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
CAPTURE_ROOT = ROOT / 'docs/reverse-engineering/native-live-ui-states-20261025'
OUTPUT = ROOT / 'data/mappings/native-live-tab-glyphs.json'
VERTICAL_OFFSET = 4


def extract_mask(image:Image.Image,x:int,y:int,threshold:int) -> str:
    mask=bytearray(0x20)
    for row in range(12):
        for column in range(12):
            if image.getpixel((x+column,y+row))[0]>=threshold:
                continue
            source_row=row+VERTICAL_OFFSET
            mask[source_row*2+column//8]|=1<<(7-column%8)
    return mask.hex().upper()


def main() -> None:
    unit={
        selected:Image.open(
            CAPTURE_ROOT / f'native-unit-info-tab-live-selected-{selected}.png'
        ).convert('RGB')
        for selected in range(5)
    }
    item_weapons=Image.open(
        CAPTURE_ROOT / 'tab-325-owner-draw-selected-0.png'
    ).convert('RGB')
    item_items=Image.open(
        CAPTURE_ROOT / 'tab-325-owner-draw-selected-1.png'
    ).convert('RGB')
    generic_sources=(
        ('\u6b66\u5c06\u5217\u4f20',14,5,unit[2],1),
        ('\u90e8\u961f\u7279\u6027',87,5,unit[2],1),
        ('\u80fd\u529b',14,22,unit[2],1),
        ('\u88c5\u5907',63,22,unit[2],1),
        ('\u7b56\u7565',112,22,unit[0],1),
        ('\u6b66\u5668\u4e00\u89c8',13,33,item_items,128),
        ('\u9053\u5177\u4e00\u89c8',73,33,item_weapons,128),
    )
    glyphs=[]
    seen=set()
    for label,start_x,start_y,image,threshold in generic_sources:
        for index,character in enumerate(label):
            code=int.from_bytes(character.encode('gbk'),'big')
            if code in seen:
                continue
            seen.add(code)
            cell_x=start_x+index*12
            glyphs.append({
                'character':character,'code':code,'label':label,
                'cell':[cell_x,start_y],
                'maskHex':extract_mask(image,cell_x,start_y,threshold)
            })
    occurrence_sources=(
        (166,'inactive','\u6b66\u5c06\u5217\u4f20',14,5,unit[2],1),
        (166,'active','\u6b66\u5c06\u5217\u4f20',14,20,unit[3],1),
        (166,'inactive','\u90e8\u961f\u7279\u6027',87,5,unit[2],1),
        (166,'active','\u90e8\u961f\u7279\u6027',87,20,unit[4],1),
        (166,'inactive','\u80fd\u529b',14,22,unit[2],1),
        (166,'active','\u80fd\u529b',14,20,unit[0],1),
        (166,'inactive','\u88c5\u5907',63,22,unit[2],1),
        (166,'active','\u88c5\u5907',63,20,unit[1],1),
        (166,'inactive','\u7b56\u7565',112,22,unit[0],1),
        (166,'active','\u7b56\u7565',112,20,unit[2],1),
        (325,'inactive','\u6b66\u5668\u4e00\u89c8',13,33,item_items,128),
        (325,'active','\u6b66\u5668\u4e00\u89c8',13,31,item_weapons,128),
        (325,'inactive','\u9053\u5177\u4e00\u89c8',73,33,item_weapons,128),
        (325,'active','\u9053\u5177\u4e00\u89c8',73,31,item_items,128),
    )
    occurrences=[]
    for resource_id,state,label,start_x,start_y,image,threshold in occurrence_sources:
        for index,character in enumerate(label):
            occurrences.append({
                'resourceId':resource_id,'state':state,'label':label,
                'index':index,'character':character,
                'code':int.from_bytes(character.encode('gbk'),'big'),
                'cell':[start_x+index*12,start_y],
                'maskHex':extract_mask(
                    image,start_x+index*12,start_y,threshold
                )
            })
    payload={
        'source': 'live resource-166/325 SysTabControl32 ODT_TAB render',
        'layoutEvidence': (
            'docs/native-main/pseudocode/00472000.c; '
            'docs/native-main/pseudocode/00471411.c; '
            'native-tab-control-capture-20261025.md'
        ),
        'captures': [
            'native-unit-info-tab-live-selected-0.png',
            'native-unit-info-tab-live-selected-2.png',
            'tab-325-owner-draw-selected-0.png',
            'tab-325-owner-draw-selected-1.png',
        ],
        'glyphWidth': 12,
        'glyphHeight': 12,
        'advance': 12,
        'verticalOffset': VERTICAL_OFFSET,
        'glyphs': glyphs,
        'occurrences': occurrences,
    }
    OUTPUT.write_text(
        json.dumps(payload,ensure_ascii=False,indent=2) + '\n',
        encoding='utf-8',
    )
    print(f'Exported {len(glyphs)} live Tab glyphs to {OUTPUT}')


if __name__ == '__main__':
    main()
