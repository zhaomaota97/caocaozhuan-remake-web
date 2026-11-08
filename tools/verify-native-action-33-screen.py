"""Verify both captured unit-33 action frames against the complete field."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops


ROOT=Path(__file__).resolve().parents[1]
CAPTURE=ROOT/'analysis/live-startup-20261103-114504'
FIELD_CROP=(0,56,960,824)
ROWS=(
    {
        'action':5,'frame':1,'surfaceOffset':0,'firePhase':2,
        'native':'native-unit-action-33-5-001.png',
        'web':'test-results/native-action-33-5-native-order-web.png',
    },
    {
        'action':6,'frame':2,'surfaceOffset':0x3000,'firePhase':0,
        'native':'native-unit-action-33-6-002.png',
        'web':'test-results/native-action-33-6-native-order-web.png',
    },
)


def digest(image:Image.Image)->str:
    return hashlib.sha256(image.tobytes()).hexdigest()


def main()->None:
    parser=argparse.ArgumentParser()
    parser.add_argument('--report',type=Path)
    args=parser.parse_args()
    rows=[]
    for spec in ROWS:
        native=Image.open(CAPTURE/spec['native']).convert('RGB').crop(FIELD_CROP)
        web=Image.open(ROOT/spec['web']).convert('RGB').crop(FIELD_CROP)
        if native.size!=web.size:
            raise SystemExit(
                f"size mismatch for action {spec['action']}: "
                f'native={native.size} web={web.size}'
            )
        difference=ImageChops.difference(native,web).convert('L')
        changed=native.width*native.height-difference.histogram()[0]
        rows.append({
            **spec,
            'differentPixels':changed,
            'fieldPixels':native.width*native.height,
            'bbox':list(difference.getbbox()) if difference.getbbox() else None,
            'nativeSha256':digest(native),
            'webSha256':digest(web),
        })
    report={
        'sourceCapture':str(CAPTURE.relative_to(ROOT)).replace('\\','/'),
        'fieldCrop':list(FIELD_CROP),
        'nativeCallOrder':['0x4036F9 cell refresh','0x45137C indexed blit'],
        'actionFrameResource':'Unit_atk resource_0126.bin',
        'fireResource':'MARK.E5 0x8BC0 + (phase & 3) * 0x900',
        'status':'verified' if all(row['differentPixels']==0 for row in rows)
            else 'open',
        'rows':rows,
    }
    encoded=json.dumps(report,indent=2)+'\n'
    print(encoded,end='')
    target=args.report or ROOT/'analysis/native-action-33-field-diff-20261103.json'
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(encoded,encoding='utf-8')
    failures=[row for row in rows if row['differentPixels']]
    if failures:
        raise SystemExit(
            'unit-33 action field mismatch: '
            +', '.join(
                f"action {row['action']}={row['differentPixels']}"
                for row in failures
            )
        )


if __name__=='__main__':
    main()
