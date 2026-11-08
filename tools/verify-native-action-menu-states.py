"""Verify resource-279 normal, hover and pressed client states exactly."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops


ROOT=Path(__file__).resolve().parents[1]
NATIVE_DIR=ROOT/'analysis/live-startup-20261103-091101'
WEB_DIR=ROOT/'test-results'
CONTROLS=(2,1287,1288,1289,1291)
NATIVE_HASHES={
    'normal':'9aac0a1d00a66c625c4d911cbc166ebb927b7c5172a423f1d57df2169d90e157',
    2: {
        'hover':'9aac0a1d00a66c625c4d911cbc166ebb927b7c5172a423f1d57df2169d90e157',
        'pressed':'12f7daf32214ed799303849fe512ed39f799b210a5b3197c2c2d647c00b3e8f5',
    },
    1287: {
        'hover':'9aac0a1d00a66c625c4d911cbc166ebb927b7c5172a423f1d57df2169d90e157',
        'pressed':'eb09ca502b7d4d433e82bb0200e82e2d1ad164faef4a366ffbf9c31844d15f12',
    },
    1288: {
        'hover':'9aac0a1d00a66c625c4d911cbc166ebb927b7c5172a423f1d57df2169d90e157',
        'pressed':'30754aaa94464571f0492cd18a41b7cec7e9bf5432750de308e26c89155092cb',
    },
    1289: {
        'hover':'9aac0a1d00a66c625c4d911cbc166ebb927b7c5172a423f1d57df2169d90e157',
        'pressed':'a8d25e02f08b02b5ad1e263ee53205eb35d46cd146331ab643dbf328cc6c6fe8',
    },
    1291: {
        'hover':'9aac0a1d00a66c625c4d911cbc166ebb927b7c5172a423f1d57df2169d90e157',
        'pressed':'a32211f466d23fed960ba59c11b40c4d6e2f28522a02d7149c8af4d74b9e669e',
    },
}
ITEM_DISABLED_NATIVE=(
    ROOT/'analysis/live-startup-20261028-192532/native-action-menu-opened.png'
)
ITEM_DISABLED_SHA256='240f380561d0a34896686a22b8d3d2150383fdfc55260895894a2d08d4303923'


def sha256(path:Path)->str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def compare(native_path:Path,web_path:Path)->dict[str,object]:
    native=Image.open(native_path).convert('RGB')
    web=Image.open(web_path).convert('RGB')
    if native.size!=web.size:
        raise ValueError(f'size mismatch {native_path.name}: {native.size} != {web.size}')
    different=ImageChops.difference(native,web).getbbox() is not None
    pixels=[]
    if different:
        for y in range(native.height):
            for x in range(native.width):
                expected=native.getpixel((x,y))
                actual=web.getpixel((x,y))
                if expected!=actual:
                    pixels.append({
                        'x':x,'y':y,
                        'native':list(expected),'web':list(actual),
                    })
    return {
        'native':native_path.relative_to(ROOT).as_posix(),
        'web':web_path.relative_to(ROOT).as_posix(),
        'nativeSha256':sha256(native_path),
        'width':native.width,
        'height':native.height,
        'differentPixels':len(pixels),
        'totalPixels':native.width*native.height,
        'pixels':pixels,
    }


def main()->None:
    parser=argparse.ArgumentParser()
    parser.add_argument('--report',type=Path)
    args=parser.parse_args()
    states=[]

    normal_native=NATIVE_DIR/'native-action-menu-button-1288-normal.png'
    if sha256(normal_native)!=NATIVE_HASHES['normal']:
        raise SystemExit('native normal oracle hash mismatch')
    states.append({
        'control':1288,'state':'normal',
        **compare(normal_native,WEB_DIR/'native-action-menu-client-web.png'),
    })
    if sha256(ITEM_DISABLED_NATIVE)!=ITEM_DISABLED_SHA256:
        raise SystemExit('native item-disabled oracle hash mismatch')
    states.append({
        'control':1289,'state':'normal-item-disabled',
        **compare(
            ITEM_DISABLED_NATIVE,
            WEB_DIR/'native-action-menu-client-item-disabled-web.png',
        ),
    })

    for control in CONTROLS:
        for state in ('hover','pressed'):
            native_path=NATIVE_DIR/f'native-action-menu-button-{control}-{state}.png'
            expected_hash=NATIVE_HASHES[control][state]
            if sha256(native_path)!=expected_hash:
                raise SystemExit(
                    f'native oracle hash mismatch: {native_path.name}'
                )
            web_path=WEB_DIR/f'native-action-menu-client-{state}-{control}-web.png'
            states.append({
                'control':control,'state':state,
                **compare(native_path,web_path),
            })

    report={
        'source':'analysis/live-startup-20261103-091101',
        'legacySource':(
            'analysis/live-startup-20261028-192532/'
            'native-action-menu-opened.png'
        ),
        'controlledState':{
            '0x507':{'enabled':False},
            '0x508':{'enabled':True},
            '0x509':{'enabled':True},
            '0x50b':{'enabled':True},
            '2':{'enabled':True},
        },
        'normalHoverInvariant':True,
        'states':states,
        'differentPixels':sum(int(row['differentPixels']) for row in states),
        'totalPixels':sum(int(row['totalPixels']) for row in states),
    }
    rendered=json.dumps(report,indent=2)
    print(rendered)
    if args.report:
        args.report.parent.mkdir(parents=True,exist_ok=True)
        args.report.write_text(rendered+'\n',encoding='utf-8')
    if report['differentPixels']!=0:
        raise SystemExit(
            f"action-menu state diff {report['differentPixels']}/"
            f"{report['totalPixels']}"
        )


if __name__=='__main__':
    main()
