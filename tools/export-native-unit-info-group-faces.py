# Export native BS_GROUPBOX system-face backgrounds as transparent surfaces.

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
from pathlib import Path

from PIL import Image


ROOT=Path(__file__).resolve().parents[1]
DEFAULT_CAPTURE=ROOT/'analysis/live-startup-20261104-081604'


def main()->None:
    parser=argparse.ArgumentParser()
    parser.add_argument('--capture',type=Path,default=DEFAULT_CAPTURE)
    parser.add_argument(
        '--output',type=Path,
        default=ROOT/'public/assets/ui/unit-info'
    )
    parser.add_argument(
        '--mapping',type=Path,
        default=ROOT/'data/mappings/native-unit-info-group-faces.json'
    )
    args=parser.parse_args()
    capture=args.capture.resolve()
    template=json.loads(
        (ROOT/'data/mappings/native-ui-templates.json').read_text(
            encoding='utf-8'
        )
    )
    dialog=next(row for row in template['dialogs']
        if row.get('resourceId')==178)
    parent_dialog=next(row for row in template['dialogs']
        if row.get('resourceId')==166)
    groups=[row for row in dialog['controls']
        if (row.get('style',0)&0xf)==7]
    paths=sorted(capture.glob('native-unit-info-groupbox-0-*-grab.png'))
    if len(paths)!=len(groups):
        raise SystemExit(
            f'group capture count {len(paths)} != template {len(groups)}'
        )
    args.output.mkdir(parents=True,exist_ok=True)
    records=[]
    for index,(path,control) in enumerate(zip(paths,groups)):
        source=Image.open(path).convert('RGB')
        width,height=source.size
        if (width,height)!=(control['nativeRectPixels'][2],
                            control['nativeRectPixels'][3]):
            raise SystemExit(f'group {index} size mismatch: {source.size}')
        surface=Image.new('RGBA',source.size,(0,0,0,0))
        source_pixels=source.load();target_pixels=surface.load()
        for y in range(height):
            for x in range(width):
                red,green,blue=source_pixels[x,y]
                if red==green==blue and red in (240,255):
                    target_pixels[x,y]=(red,red,red,255)
        name=f'group-face-{index}.png'
        destination=args.output/name
        surface.save(destination)
        records.append({
            'index':index,
            'rect':control['nativeRectPixels'],
            'url':f'/assets/ui/unit-info/{name}',
            'width':width,'height':height,
            'sha256':hashlib.sha256(destination.read_bytes()).hexdigest(),
        })
    root_page=Image.open(
        capture/'native-unit-info-page-dialog-2.png'
    ).convert('RGB')
    root_groups=[]
    for index,control in enumerate(row for row in parent_dialog['controls']
        if (row.get('style',0)&0xf)==7):
        left,top,width,height=control['nativeRectPixels']
        source=root_page.crop((left,top,left+width,top+height))
        surface=Image.new('RGBA',source.size,(0,0,0,0))
        source_pixels=source.load();target_pixels=surface.load()
        for y in range(height):
            for x in range(width):
                red,green,blue=source_pixels[x,y]
                if red==green==blue and red in (240,255):
                    target_pixels[x,y]=(red,red,red,255)
        name=f'root-group-face-{index}.png'
        destination=args.output/name
        surface.save(destination)
        root_groups.append({
            'index':index,
            'rect':[left,top,width,height],
            'url':f'/assets/ui/unit-info/{name}',
            'width':width,'height':height,
            'sha256':hashlib.sha256(destination.read_bytes()).hexdigest(),
        })
    additional_groups=[]
    page_tab=next(row for row in parent_dialog['controls']
        if row.get('id')==1029)
    page_origin_x=page_tab['nativeRectPixels'][0] \
        +page_tab['nativeTabDisplayRect'][0]
    page_origin_y=page_tab['nativeRectPixels'][1] \
        +page_tab['nativeTabDisplayRect'][1]
    for resource_id,page_index in ((205,3),):
        page_dialog=next(row for row in template['dialogs']
            if row.get('resourceId')==resource_id)
        page_source=Image.open(
            capture/f'native-unit-info-page-dialog-{page_index}.png'
        ).convert('RGB')
        for index,control in enumerate(row for row in page_dialog['controls']
            if (row.get('style',0)&0xf)==7):
            left,top,width,height=control['nativeRectPixels']
            source=page_source.crop((
                page_origin_x+left,page_origin_y+top,
                page_origin_x+left+width,page_origin_y+top+height,
            ))
            surface=Image.new('RGBA',source.size,(0,0,0,0))
            source_pixels=source.load();target_pixels=surface.load()
            for y in range(height):
                for x in range(width):
                    red,green,blue=source_pixels[x,y]
                    if red==green==blue and red in (240,255):
                        target_pixels[x,y]=(red,red,red,255)
            name=f'group-face-{resource_id}-{index}.png'
            destination=args.output/name
            surface.save(destination)
            additional_groups.append({
                'resourceId':resource_id,'page':page_index,'index':index,
                'rect':[left,top,width,height],
                'url':f'/assets/ui/unit-info/{name}',
                'width':width,'height':height,
                'sha256':hashlib.sha256(destination.read_bytes()).hexdigest(),
            })
    background_paths=[
        capture/f'native-unit-info-background-{index}-page.png'
        for index in range(5)
    ]
    if not all(path.is_file() for path in background_paths):
        raise SystemExit('missing isolated unit-info page backgrounds')
    background_hash=hashlib.sha256(background_paths[0].read_bytes()).hexdigest()
    if any(hashlib.sha256(path.read_bytes()).hexdigest()!=background_hash
           for path in background_paths[1:]):
        raise SystemExit('unit-info page backgrounds differ between tabs')
    background_destination=args.output/'page-background.png'
    shutil.copyfile(background_paths[0],background_destination)
    tab_control=next(row for row in parent_dialog['controls']
        if row.get('id')==1029)
    strategy_dialog=next(row for row in template['dialogs']
        if row.get('resourceId')==200)
    strategy_list=next(row for row in strategy_dialog['controls']
        if row.get('id')==1313)
    tab_x,tab_y,_,_=tab_control['nativeRectPixels']
    display_x,display_y,_,_=tab_control['nativeTabDisplayRect']
    list_x,list_y,list_width,_=strategy_list['nativeRectPixels']
    # SysHeader32 height includes the sunken ListView top edge, white face,
    # two separators/captions and the lower two-pixel bevel. This invariant
    # region is captured once; row content below it remains data-driven.
    strategy_header_rect=[
        tab_x+display_x+list_x,
        tab_y+display_y+list_y,
        list_width,
        19,
    ]
    strategy_page=Image.open(
        capture/'native-unit-info-page-dialog-2.png'
    ).convert('RGB')
    strategy_header=strategy_page.crop((
        strategy_header_rect[0],strategy_header_rect[1],
        strategy_header_rect[0]+strategy_header_rect[2],
        strategy_header_rect[1]+strategy_header_rect[3],
    ))
    strategy_header_destination=args.output/'strategy-header.png'
    strategy_header.save(strategy_header_destination)
    static_backgrounds=[]
    for page,resource_id in ((3,205),(4,284)):
        source=(capture/
            f'native-unit-info-static-background-{page}-1446.png')
        if not source.is_file():
            raise SystemExit(f'missing static 1446 background for page {page}')
        image=Image.open(source).convert('RGB')
        name=f'static-1446-background-{page}.png'
        destination=args.output/name
        shutil.copyfile(source,destination)
        static_backgrounds.append({
            'page':page,'resourceId':resource_id,'controlId':1446,
            'rect':[12,79 if page==3 else 154,
                    image.width,image.height],
            'url':f'/assets/ui/unit-info/{name}',
            'sha256':hashlib.sha256(destination.read_bytes()).hexdigest(),
        })
    movement_sources=[
        path for path in capture.glob(
            'native-unit-info-child-blit-*-tab4-SoldierChar.png'
        ) if Image.open(path).size==(48,48)
    ]
    if not movement_sources:
        raise SystemExit('missing 48x48 native movement background')
    movement_source=min(movement_sources,key=lambda path:path.stat().st_size)
    movement_destination=args.output/'movement-background-48x48.png'
    shutil.copyfile(movement_source,movement_destination)
    tab_frames=[]
    for index in range(5):
        source=capture/f'native-unit-info-tab-selected-{index}.png'
        if not source.is_file():
            raise SystemExit(f'missing native tab frame {index}')
        image=Image.open(source).convert('RGB')
        if image.size!=(150,273):
            raise SystemExit(f'tab frame {index} size mismatch: {image.size}')
        surface=Image.new('RGBA',image.size,(0,0,0,0))
        source_pixels=image.load();target_pixels=surface.load()
        for y in range(image.height):
            for x in range(image.width):
                if 2<=x<146 and 38<=y<269:
                    continue
                red,green,blue=source_pixels[x,y]
                target_pixels[x,y]=(red,green,blue,255)
        name=f'tab-frame-{index}.png'
        destination=args.output/name
        surface.save(destination)
        tab_frames.append({
            'index':index,'url':f'/assets/ui/unit-info/{name}',
            'width':150,'height':273,
            'sha256':hashlib.sha256(destination.read_bytes()).hexdigest(),
        })
    mapping={
        'resourceId':178,
        'capture':str(capture.relative_to(ROOT)).replace('\\','/'),
        'note':'Only native 240/255 system-face pixels are retained; text, '
               'borders, children and other controls remain transparent.',
        'groups':records,
        'rootGroups':root_groups,
        'additionalGroups':additional_groups,
        'pageBackground':{
            'url':'/assets/ui/unit-info/page-background.png',
            'width':144,'height':231,
            'sha256':hashlib.sha256(
                background_destination.read_bytes()
            ).hexdigest(),
        },
        'staticBackgrounds':static_backgrounds,
        'movementBackground':{
            'url':'/assets/ui/unit-info/movement-background-48x48.png',
            'source':movement_source.name,
            'width':48,'height':48,
            'sha256':hashlib.sha256(
                movement_destination.read_bytes()
            ).hexdigest(),
        },
        'strategyHeader':{
            'rect':strategy_header_rect,
            'url':'/assets/ui/unit-info/strategy-header.png',
            'width':strategy_header.width,'height':strategy_header.height,
            'sha256':hashlib.sha256(
                strategy_header_destination.read_bytes()
            ).hexdigest(),
        },
        'tabFrames':tab_frames,
    }
    args.mapping.parent.mkdir(parents=True,exist_ok=True)
    args.mapping.write_text(
        json.dumps(mapping,indent=2)+'\n',encoding='utf-8'
    )
    print(json.dumps(mapping,indent=2))


if __name__=='__main__':main()
