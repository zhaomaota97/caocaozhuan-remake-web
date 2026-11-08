#!/usr/bin/env python3
'''Export the indexed MARK.E5 drawings used by native battle text.'''

from __future__ import annotations

import argparse
import base64
import hashlib
import json
from pathlib import Path


ASSETS = {
    'panel': (0x18DC0, 48, 48),
    'selectedPanel': (0x1ABC0, 48, 48),
    'pointerHorizontal': (0x196C0, 16, 16),
    'pointerVertical': (0x197C0, 16, 16),
    'pointerHorizontalAlternate': (0x198C0, 16, 16),
    'pointerVerticalAlternate': (0x199C0, 16, 16),
    'leftCap': (0x19AC0, 16, 64),
    'rightCap': (0x19EC0, 16, 64),
}

INDEX_COLORS = {
    0: [0, 0, 0],
    18: [240, 240, 240],
    19: [224, 224, 224],
    20: [255, 255, 255],
    21: [255, 255, 255],
    22: [240, 240, 240],
    24: [144, 144, 144],
    26: [112, 112, 112],
    28: [80, 80, 80],
    108: [224, 208, 176],
    128: [240, 240, 192],
    129: [208, 208, 160],
    130: [176, 176, 128],
    131: [144, 144, 96],
    133: [112, 96, 64],
    135: [80, 64, 32],
}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        'source',
        nargs='?',
        type=Path,
        default=Path('public/assets/native-extracted/runtime-game/Mark.e5'),
    )
    parser.add_argument(
        'output',
        nargs='?',
        type=Path,
        default=Path('data/mappings/native-battle-text-assets.json'),
    )
    args = parser.parse_args()

    source = args.source.read_bytes()
    assets = []
    for name, (offset, width, height) in ASSETS.items():
        end = offset + width * height
        if end > len(source):
            raise ValueError(
                f'{name} at 0x{offset:X} exceeds {args.source.name}'
            )
        assets.append({
            'name': name,
            'offset': f'0x{offset:X}',
            'width': width,
            'height': height,
            'pixelsBase64': base64.b64encode(
                source[offset:end]
            ).decode('ascii'),
        })

    output = {
        'source': 'MARK.E5',
        'sourceSha256': hashlib.sha256(source).hexdigest(),
        'transparentIndex': 0,
        'indexColors': INDEX_COLORS,
        'assets': assets,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(output, indent=2) + '\n',
        encoding='utf-8',
    )
    print(f'Exported {len(assets)} native battle-text assets')


if __name__ == '__main__':
    main()
