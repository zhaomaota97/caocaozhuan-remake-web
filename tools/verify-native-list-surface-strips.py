import base64
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
PATTERN_PATH = ROOT / 'data/mappings/native-system-face-pattern.json'
NATIVE_DIR = (
    ROOT / 'docs/reverse-engineering/native-live-ui-states-20261025'
)
SURFACES = {
    'normalEven': {
        20: (255, 255, 255), 21: (244, 244, 244), 22: (224, 224, 224)
    },
    'normalOdd': {
        20: (226, 226, 226), 21: (209, 209, 209), 22: (192, 192, 192)
    },
    'selected': {
        20: (18, 113, 170), 21: (17, 104, 157), 22: (16, 96, 144)
    },
    'unavailableSelected': {
        20: (245, 245, 245), 21: (226, 226, 226), 22: (208, 208, 208)
    },
}
LIST_STATES = ('hover', 'pressed', 'selected', 'scrolled', 'disabled')
FULL_DIALOG_LIST_STATES = (
    Path('native-dialog-1457-list-{state}.png')
)
TERRAIN_HEADER_LABELS=(
    '\u5730\u5f62','\u541b\u4e3b','\u6b65\u5175','\u5f13\u5175',
    '\u9a91\u5175','\u5f13\u9a91','\u70ae\u8f66','\u6b66\u672f',
    '\u8d3c\u5175','\u7b56\u58eb','\u98ce\u6c34','\u9053\u58eb',
    '\u9a91\u7b56','\u821e\u5a18'
)
TERRAIN_HEADER_WIDTHS=(105,)+((34,)*13)


def packed_header_cell(
    image:Image.Image,left:int,width:int
)->tuple[str,int,list[int]|None]:
    row_bytes=(width+7)//8
    packed=bytearray(row_bytes*16)
    points=[]
    for y in range(16):
        for x in range(width):
            if image.getpixel((left+x,28+y))!=(0,0,0):
                continue
            packed[y*row_bytes+x//8]|=1<<(7-x%8)
            points.append((x,y))
    if not points:return packed.hex(),0,None
    return packed.hex(),len(points),[
        min(x for x,_ in points),min(y for _,y in points),
        max(x for x,_ in points),max(y for _,y in points)
    ]


def load_pattern():
    document = json.loads(PATTERN_PATH.read_text(encoding='utf-8'))
    pattern = base64.b64decode(document['indicesBase64'])
    assert len(pattern) == 48 * 48
    return pattern


def verify_strip(image, pattern, kind):
    shades = SURFACES[kind]
    best = (-1, 0, 0)
    for top in range(32, 160, 16):
        for left in range(3, 416):
            matches = 0
            for row in range(15):
                for column in range(48):
                    x = left + column
                    y = top + row
                    index = pattern[(y % 48) * 48 + x % 48]
                    if image.getpixel((x, y)) == shades[index]:
                        matches += 1
            if matches > best[0]:
                best = (matches, left, top)
    assert best[0] == 720, (kind, best)
    return {'matches': best[0], 'left': best[1], 'top': best[2]}


def main():
    pattern = load_pattern()
    normal = Image.open(
        NATIVE_DIR / 'native-dialog-1457-list-normal.png'
    )
    selected = Image.open(
        NATIVE_DIR / 'native-dialog-1457-list-selected.png'
    )
    unavailable = Image.open(
        NATIVE_DIR / 'native-dialog-1457-list-selected-unavailable.png'
    )
    results = {
        'normalEven': verify_strip(normal, pattern, 'normalEven'),
        'normalOdd': verify_strip(normal, pattern, 'normalOdd'),
        'selected': verify_strip(selected, pattern, 'selected'),
        'unavailableSelected': verify_strip(
            unavailable, pattern, 'unavailableSelected'
        ),
    }
    list_crop=(3,23,464,260)
    state_images={}
    for state in ('normal',)+LIST_STATES:
        image=Image.open(
            NATIVE_DIR/f'native-dialog-1457-list-{state}.png'
        ).convert('RGB')
        state_images[state]=image.crop(list_crop)
    selected=state_images['selected']
    state_results={}
    for state in LIST_STATES:
        image=state_images[state]
        state_results[state]={
            'equalsSelected':image.tobytes()==selected.tobytes(),
            'equalsNormal':image.tobytes()==state_images['normal'].tobytes(),
        }
    expected={
        'hover':{'equalsSelected':True,'equalsNormal':False},
        'pressed':{'equalsSelected':True,'equalsNormal':False},
        'selected':{'equalsSelected':True,'equalsNormal':False},
        'scrolled':{'equalsSelected':True,'equalsNormal':False},
        'disabled':{'equalsSelected':True,'equalsNormal':False},
    }
    assert state_results==expected, state_results
    results['listStateEquivalence']={
        'crop':list(list_crop),
        'states':state_results,
    }
    terrain_image=Image.open(
        NATIVE_DIR/'terrain-list-normal.png'
    ).convert('RGB')
    left=14
    header_columns=[]
    for label,width in zip(TERRAIN_HEADER_LABELS,TERRAIN_HEADER_WIDTHS):
        mask,ink_count,bounds=packed_header_cell(terrain_image,left,width)
        header_columns.append({
            'label':label,'left':left,'width':width,'height':16,
            'rowBytes':(width+7)//8,'maskHex':mask,
            'inkCount':ink_count,'inkBounds':bounds,
        })
        left+=width
    header_document={
        'source':
            'resource-335 live ListView header final composited pixels; '
            'DrawTextExA text/metrics plus native LVM_GETSTRINGWIDTH geometry',
        'capture':(
            NATIVE_DIR/'terrain-list-normal.png'
        ).relative_to(ROOT).as_posix(),
        'clientHeaderRect':[14,28,563,44],
        'height':16,
        'columns':header_columns,
    }
    header_output=ROOT/'data/mappings/native-terrain-header-glyphs.json'
    header_output.write_text(
        json.dumps(header_document,indent=2)+'\n',encoding='utf-8'
    )
    results['terrainHeaderGlyphs']={
        'output':header_output.relative_to(ROOT).as_posix(),
        'columns':len(header_columns),
        'inkCounts':[column['inkCount'] for column in header_columns],
    }
    roster_names=(
        'normal','hover','pressed','selected','scrolled','disabled'
    )
    roster_images={
        state:Image.open(
            NATIVE_DIR/f'roster-list-{state}.png'
        ).convert('RGB')
        for state in roster_names
    }
    roster_normal=roster_images['normal']
    assert all(
        image.tobytes()==roster_normal.tobytes()
        for image in roster_images.values()
    )
    roster_separators=[]
    for x in range(roster_normal.width):
        matches=sum(
            1 for y in range(4,20)
            if roster_normal.getpixel((x,y))==(160,160,160)
        )
        if matches>=12:roster_separators.append(x)
    assert roster_separators==[
        6,91,161,189,222,283,344,386,428,470,512,554
    ], roster_separators
    text_rows=[]
    for y in range(4,230):
        matches=sum(
            1 for x in range(100,140)
            if sum(roster_normal.getpixel((x,y)))<450
        )
        if matches>=2:text_rows.append(y)
    runs=[]
    for y in text_rows:
        if not runs or y>runs[-1][-1]+1:runs.append([y])
        else:runs[-1].append(y)
    row_runs=[run for run in runs if len(run)>=10][1:]
    assert len(row_runs)==15, row_runs
    assert all(run[0]==22+index*14 for index,run in enumerate(row_runs))
    results['campaignRoster']={
        'capture':(
            NATIVE_DIR/'roster-list-normal.png'
        ).relative_to(ROOT).as_posix(),
        'stateHashesEqual':True,
        'rowCount':len(row_runs),
        'rowHeight':14,
        'firstRowTextTop':row_runs[0][0],
        'outerBorder':roster_separators[0],
        'headerSeparators':roster_separators[1:],
    }
    print(json.dumps(results, indent=2))


if __name__ == '__main__':
    main()
