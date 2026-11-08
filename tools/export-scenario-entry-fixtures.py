# Export compact native post-map actor fixtures for checked-in E2E tests.
from __future__ import annotations

import argparse
import base64
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        '--source', type=Path,
        default=ROOT / 'analysis/native-scenario-entry'
    )
    parser.add_argument(
        '--output', type=Path,
        default=ROOT / 'tests/fixtures/native-scenario-entry'
    )
    parser.add_argument('--scenario', type=int, action='append')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    scenarios = args.scenario or [
        1, 3, 6, 7, 10, 17, 27, 29, 30, 37, 38, 47, 50, 55
    ]
    for scenario in scenarios:
        name = f'S_{scenario:02d}'
        native = json.loads(
            (args.source / f'{name}.json').read_text(encoding='utf-8')
        )
        actors = [
            {'slot': slot, 'hex': actor}
            for slot, actor in enumerate(native['actors'])
            if not actor.startswith('ffff')
        ]
        fixture = {
            'source': (
                f'{name} native post-map opening; controlled presentation '
                'boundaries'
            ),
            'scenario': scenario,
            'mapId': native['mapId'],
            'width': native['mapWidth'],
            'height': native['mapHeight'],
            'actors': actors,
            'initialActorsBase64': base64.b64encode(bytes.fromhex(
                ''.join(native['initialActors'])
            )).decode('ascii'),
            'occupancyBase64': base64.b64encode(
                bytes(native['occupancy'])
            ).decode('ascii'),
            'terrainBase64': base64.b64encode(
                bytes(native['terrain'])
            ).decode('ascii'),
            'dialogues': [
                bytes(call['bytes']).decode('gbk')
                for call in native.get('calls', [])
                if call.get('kind') == 'dialogue'
            ],
            'choiceSequence': native.get('choiceSequence', []),
            'choices': [
                {
                    'defaultChoice': call['defaultChoice'],
                    'selected': call['selectedChoice'],
                }
                for call in native.get('calls', [])
                if call.get('kind') == 'choice'
            ],
        }
        (args.output / f'{name}.json').write_text(
            json.dumps(fixture, indent=2) + '\n', encoding='utf-8'
        )


if __name__ == '__main__':
    main()
