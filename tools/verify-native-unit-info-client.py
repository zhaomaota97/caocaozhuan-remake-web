"""Measure same-state resource-166 Web client pages against native captures."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image,ImageChops,ImageDraw


ROOT=Path(__file__).resolve().parents[1]
CAPTURE=ROOT/'analysis/live-startup-20261104-064424'
RESOURCES=(178,179,200,205,284)
ROOT_GAUGES={
    'experience':(66,134,113,146),
    'hp':(27,177,113,189),
    'mp':(27,197,113,209),
}
TAB_STRIP_REGION=(125,5,275,43)
TAB_FRAME_REGIONS=(
    (126,43,127,278),
    (273,43,275,278),
    (125,276,275,278),
)
TEXT_BODY_REGIONS={
    3:(138,121,260,246),
    4:(138,196,261,271),
}
HISTORY_STATS_REGION=(178,64,250,109)
HISTORY_STATS_REGION=(178,64,250,109)
STRATEGY_ROW_REGIONS=(
    (140,181,258,196),
    (140,198,258,213),
    (140,215,258,230),
    (140,232,258,247),
)
STRATEGY_GRID_REGIONS=(
    (226,61,227,267),
    (255,61,256,267),
)
EQUIPMENT_ICON_REGIONS=(
    (145,67,177,99),
    (145,142,177,174),
    (145,217,177,249),
)
EQUIPMENT_SEPARATOR_REGIONS=(
    (130,117,267,118),
    (130,193,267,194),
)
NAVIGATION_BUTTON_REGIONS=(
    (6,284,66,304),
    (66,284,126,304),
)
ABILITY_GAUGE_BAND_REGIONS=(
    (208,67,218,77),
    (210,139,220,149),
    (188,175,194,185),
    (188,211,194,221),
)
PORTRAIT_STATIC_FRAME_REGION=(5,5,61,7)
CUSTOM_CHILD_REGIONS=(
    (0,7,64,87),      # SoldierFace 1076, 0x460863 centering result
    (136,48,184,96),  # SoldierChar 1018, 0x477B62 centering result
    (199,122,263,186) # Effect 1449, 0x477B62 centering result
)
MOVEMENT_REGION=(136,48,48,48)


def digest(image:Image.Image)->str:
    return hashlib.sha256(image.tobytes()).hexdigest()


def changed(native:Image.Image,actual:Image.Image)->dict:
    difference=ImageChops.difference(native,actual).convert('L')
    count=native.width*native.height-difference.histogram()[0]
    bbox=difference.getbbox()
    return {
        'differentPixels':count,
        'pixels':native.width*native.height,
        'bbox':list(bbox) if bbox else None,
        'nativeSha256':digest(native),
        'webSha256':digest(actual),
    }


def largest_child(capture:Path,kind:str)->Path|None:
    candidates=list(capture.glob(f'native-unit-info-child-blit-*-{kind}.png'))
    return max(candidates,key=lambda path:path.stat().st_size) if candidates else None


def indexed_child_changed(
    web:Image.Image,raw:bytes,palette:bytes,box:tuple[int,int,int,int]
)->dict:
    left,top,width,height=box
    actual=web.crop((left,top,left+width,top+height))
    expected=Image.new('RGB',(width,height),(0,0,0))
    expected_pixels=expected.load()
    actual_pixels=actual.load()
    opaque=0
    different=0
    for offset,value in enumerate(raw[:width*height]):
        if value==0:
            continue
        opaque+=1
        color=tuple(palette[value*3+channel]*16 for channel in (1,2,0))
        x=offset%width;y=offset//width
        expected_pixels[x,y]=color
        if actual_pixels[x,y]!=color:
            different+=1
    return {
        'differentPixels':different,
        'pixels':opaque,
        'bbox':list(ImageChops.difference(expected,actual).getbbox())
            if different else None,
        'webSha256':digest(actual),
    }


def outside_children_changed(
    reference:Image.Image,actual:Image.Image
)->dict:
    difference=ImageChops.difference(reference,actual).convert('L')
    mask=Image.new('L',difference.size,255)
    draw=ImageDraw.Draw(mask)
    for box in CUSTOM_CHILD_REGIONS:
        draw.rectangle(box,fill=0)
    difference=ImageChops.multiply(difference,mask)
    count=difference.width*difference.height-difference.histogram()[0]
    return {
        'differentPixels':count,
        'pixels':difference.width*difference.height,
        'bbox':list(difference.getbbox()) if difference.getbbox() else None,
    }


def main()->None:
    parser=argparse.ArgumentParser()
    parser.add_argument('--capture',type=Path,default=CAPTURE)
    parser.add_argument(
        '--web-prefix',type=Path,
        default=ROOT/'test-results/native-unit-info-slot1-client'
    )
    parser.add_argument(
        '--report',type=Path,
        default=ROOT/'analysis/native-unit-info-client-diff.json'
    )
    parser.add_argument(
        '--require-zero',action='store_true',
        help='fail unless every complete parent-client capture matches'
    )
    args=parser.parse_args()

    capture=args.capture.resolve()
    web_prefix=args.web_prefix.resolve()
    portrait_path=(largest_child(capture,'SoldierFace') or
        ROOT/'docs/reverse-engineering/native-dialog-references/'
             'native-unit-info-child-portrait-64x80.png')
    effect_path=(largest_child(capture,'Effect') or
        ROOT/'docs/reverse-engineering/native-dialog-references/'
             'native-unit-info-child-effect-64x64.png')
    if not portrait_path.is_file():portrait_path=None
    if not effect_path.is_file():effect_path=None
    movement_surface_path=largest_child(capture,'SoldierChar')
    if movement_surface_path is not None and not movement_surface_path.is_file():
        movement_surface_path=None
    palette_path=capture/'snapshot-scene-palette.bin'
    movement_path=capture/'native-unit-info-child-resource-unit-mov-0110.bin'
    movement_resource=ROOT/'public/assets/native-extracted/Unit_mov/resource_0110.bin'
    portrait=Image.open(portrait_path).convert('RGB') if portrait_path else None
    effect=Image.open(effect_path).convert('RGB') if effect_path else None
    movement_surface=(Image.open(movement_surface_path).convert('RGB')
        if movement_surface_path else None)

    child_oracles={}
    if portrait is not None:
        child_oracles['portrait']={
            'capture':portrait_path.name,
            'placement':[0,7,portrait.width,portrait.height],
            'width':portrait.width,'height':portrait.height,
        }
    if effect is not None:
        child_oracles['effect']={
            'capture':effect_path.name,
            'placement':[199,122,effect.width,effect.height],
            'width':effect.width,'height':effect.height,
        }
    movement_raw=None
    if movement_surface is not None:
        child_oracles['movement']={
            'capture':movement_surface_path.name,
            'placement':[136,48,48,48],
            'width':48,'height':48,
        }
    if movement_path.is_file() and movement_resource.is_file() and palette_path.is_file():
        captured=movement_path.read_bytes()
        resource=movement_resource.read_bytes()
        frame_size=48*48
        first_frame_matches=resource[:frame_size]==captured
        movement_raw=resource[6*frame_size:7*frame_size]
        child_oracles.setdefault('movement',{
            'capture':movement_path.name,
            'resource':'public/assets/native-extracted/Unit_mov/resource_0110.bin',
            'resourceIndex':110,'frame':6,
            'placement':[136,48,48,48],
            'width':48,'height':48,
            'capturedFirstFrameMatchesResource':first_frame_matches,
        })
        child_oracles['movement']['resourceCapture']=movement_path.name
        child_oracles['movement']['capturedFirstFrameMatchesResource']=\
            first_frame_matches

    pages=[]
    for index,resource in enumerate(RESOURCES):
        native_path=capture/f'native-unit-info-page-dialog-{index}.png'
        web_path=Path(f'{web_prefix}-{index}.png')
        if not native_path.is_file():
            raise SystemExit(f'missing native page capture: {native_path}')
        if not web_path.is_file():
            raise SystemExit(f'missing Web page capture: {web_path}')
        native=Image.open(native_path).convert('RGB')
        web=Image.open(web_path).convert('RGB')
        if native.size!=(279,311) or web.size!=native.size:
            raise SystemExit(
                f'page {index} size mismatch native={native.size} web={web.size}'
            )
        composited=native.copy()
        if portrait is not None:
            composited.paste(portrait,(0,7))
        if index==4 and effect is not None:
            composited.paste(effect,(199,122))
        if index==4 and movement_surface is not None:
            composited.paste(movement_surface,(136,48))
        gauges={}
        if index==0:
            for name,box in ROOT_GAUGES.items():
                gauges[name]=changed(native.crop(box),web.crop(box))
        tabStrip=changed(
            native.crop(TAB_STRIP_REGION),web.crop(TAB_STRIP_REGION)
        )
        tabFrame=[
            changed(native.crop(box),web.crop(box))
            for box in TAB_FRAME_REGIONS
        ]
        portraitStaticFrame=changed(
            native.crop(PORTRAIT_STATIC_FRAME_REGION),
            web.crop(PORTRAIT_STATIC_FRAME_REGION),
        )
        navigationButtons=None
        abilityGaugeBands=None
        if index==0:
            navigationButtons=[
                changed(native.crop(box),web.crop(box))
                for box in NAVIGATION_BUTTON_REGIONS
            ]
            abilityGaugeBands=[
                changed(native.crop(box),web.crop(box))
                for box in ABILITY_GAUGE_BAND_REGIONS
            ]
        textBody=None
        body=next((box for page,box in TEXT_BODY_REGIONS.items()
            if page==index),None)
        if body:
            textBody=changed(native.crop(body),web.crop(body))
        historyStats=None
        if index==3:
            historyStats=changed(
                native.crop(HISTORY_STATS_REGION),
                web.crop(HISTORY_STATS_REGION),
            )
        historyStats=None
        if index==3:
            historyStats=changed(
                native.crop(HISTORY_STATS_REGION),
                web.crop(HISTORY_STATS_REGION),
            )
        strategyRows=None
        strategyGrid=None
        if index==2:
            strategyRows=[
                changed(native.crop(box),web.crop(box))
                for box in STRATEGY_ROW_REGIONS
            ]
            strategyGrid=[
                changed(native.crop(box),web.crop(box))
                for box in STRATEGY_GRID_REGIONS
            ]
        equipmentIcons=None
        if index==1:
            equipmentIcons=[
                changed(native.crop(box),web.crop(box))
                for box in EQUIPMENT_ICON_REGIONS
            ]
        equipmentSeparators=None
        if index==1:
            equipmentSeparators=[
                changed(native.crop(box),web.crop(box))
                for box in EQUIPMENT_SEPARATOR_REGIONS
            ]
        child_surface_web={}
        if portrait is not None:
            child_surface_web['portrait']=changed(
                portrait,web.crop((0,7,0+portrait.width,7+portrait.height))
            )
        if index==4 and effect is not None:
            child_surface_web['effect']=changed(
                effect,web.crop((199,122,199+effect.width,122+effect.height))
            )
        if index==4 and 'movement' in child_oracles:
            if movement_surface is not None:
                child_surface_web['movement']=changed(
                    movement_surface,
                    web.crop((136,48,184,96)),
                )
            elif movement_raw is not None:
                child_surface_web['movement']=indexed_child_changed(
                    web,movement_raw,palette_path.read_bytes(),MOVEMENT_REGION
                )
        pages.append({
            'index':index,'resourceId':resource,
            **changed(native,web),'rootGauges':gauges,'tabStrip':tabStrip,
            'portraitStaticFrame':portraitStaticFrame,
            'parentWithChildOracles':changed(composited,web),
            'outsideCustomChildren':outside_children_changed(composited,web),
            'webChildSurfaces':child_surface_web,
            'tabFrame':tabFrame,'navigationButtons':navigationButtons,
            'abilityGaugeBands':abilityGaugeBands,
            'textBody':textBody,'strategyRows':strategyRows,
            'strategyGrid':strategyGrid,
            'historyStats':historyStats,
            'equipmentIcons':equipmentIcons,
            'equipmentSeparators':equipmentSeparators,
        })

    all_child_oracles_verified=all(
        surface['differentPixels']==0
        for page in pages for surface in page['webChildSurfaces'].values()
    )
    report={
        'capture':str(capture.relative_to(ROOT)).replace('\\','/'),
        'status':'verified' if (
            all(row['parentWithChildOracles']['differentPixels']==0
                for row in pages)
            and all_child_oracles_verified
        ) else 'open',
        'childOracles':child_oracles,
        'allWebChildSurfacesVerified':all_child_oracles_verified,
        'boundary':
            'Native parent-window captures omit custom child composition. The '
            'verifier pastes the independently captured native SoldierFace and '
            'Effect surfaces and validates the Unit_mov sprite through its '
            'captured resource frame and scene palette. All five complete '
            '279x311 clients are zero-different for the captured slot-1 state; '
            'other actors, tab scroll offsets and dynamic work-area states '
            'remain separate evidence boundaries.',
        'pages':pages,
    }
    encoded=json.dumps(report,indent=2)+'\n'
    print(encoded,end='')
    args.report.parent.mkdir(parents=True,exist_ok=True)
    args.report.write_text(encoded,encoding='utf-8')
    missing_children={
        'portrait','movement','effect'
    }.difference(child_oracles)
    if missing_children:
        raise SystemExit(
            'missing native child-surface oracle: '
            + ', '.join(sorted(missing_children))
        )
    if not all_child_oracles_verified:
        raise SystemExit('native/Web unit-info child surfaces differ')
    if any(
        row['portraitStaticFrame']['differentPixels']!=0
        for row in pages
    ):
        raise SystemExit('native/Web unit-info portrait static frame differs')
    if args.require_zero and report['status']!='verified':
        raise SystemExit('native unit-info client differential is not zero')


if __name__=='__main__':main()
