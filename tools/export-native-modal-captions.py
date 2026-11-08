"""Export active and inactive native modal caption strips."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image


ROOT=Path(__file__).resolve().parents[1]
CAPTURE=(
    ROOT / 'docs' / 'reverse-engineering' /
    'native-live-ui-states-20261025' / 'modal-nonclient'
)
OUTPUT=ROOT / 'public' / 'assets' / 'ui' / 'native-captions'
MANIFEST=ROOT / 'data' / 'mappings' / 'native-modal-captions.json'


def main() -> None:
    OUTPUT.mkdir(parents=True,exist_ok=True)
    source=json.loads((CAPTURE/'manifest.json').read_text(encoding='utf-8'))
    assets={}
    for state in source['states']:
        if 'capture' not in state:
            continue
        key=f"{state['width']}x{state['captionHeight']}:{state['title']}"
        row=assets.setdefault(key,{
            'title':state['title'],'width':state['width'],
            'height':state['captionHeight'],'states':{}
        })
        image=Image.open(ROOT/state['capture']).convert('RGBA').crop(
            (0,0,state['width'],state['captionHeight'])
        )
        name=f"{len(assets)-1:02}-{state['state']}.png"
        target=OUTPUT/name
        image.save(target)
        row['states'][state['state']]={
            'url':f'/assets/ui/native-captions/{name}',
            'sha256':hashlib.sha256(target.read_bytes()).hexdigest()
        }
    if any(set(row['states'])!={'active','inactive'} for row in assets.values()):
        raise RuntimeError('Caption asset is missing an active/inactive state')
    MANIFEST.write_text(json.dumps({
        'source':'native Win32 WM_NCACTIVATE captures',
        'captureManifest':(
            'docs/reverse-engineering/native-live-ui-states-20261025/'
            'modal-nonclient/manifest.json'
        ),
        'assets':assets
    },ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'Exported {len(assets)} modal caption pairs to {OUTPUT}')


if __name__=='__main__':
    main()
