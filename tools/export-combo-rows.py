# Export native shop ComboBox row PNGs as raw RGBA test fixtures.
from pathlib import Path
import base64
import hashlib
import json
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / 'docs/reverse-engineering/native-live-ui-states-20261025/shop-combo-owner-draw/manifest.json'
CLASS_NAMES = ROOT / 'data/mappings/native-class-names.json'
OUTPUT = ROOT / 'tests/fixtures/native-shop-combo-rows.json'


def main() -> None:
    manifest = json.loads(MANIFEST.read_text(encoding='utf-8'))
    classes = json.loads(CLASS_NAMES.read_text(encoding='utf-8'))['rows']
    rows = []
    for row in manifest['rows']:
        capture = ROOT / row['capture']
        image = Image.open(capture).convert('RGBA')
        if image.size != (row['width'], row['height']):
            raise ValueError(f'{capture.name} size differs from manifest')
        rgba = image.tobytes()
        class_row = next(
            candidate for candidate in classes
            if candidate['classId'] == row['classId']
        )
        rows.append({
            'itemIndex': row['itemIndex'],
            'nameText': row['nameText'],
            'className': bytes.fromhex(class_row['rawHex']).decode('gbk'),
            'classId': row['classId'],
            'level': row['level'],
            'width': row['width'],
            'height': row['height'],
            'rgbaBase64': base64.b64encode(rgba).decode('ascii'),
            'sha256': hashlib.sha256(rgba).hexdigest(),
        })
    OUTPUT.write_text(
        json.dumps({
            'source': str(MANIFEST.relative_to(ROOT)).replace('\\', '/'),
            'function': '0x0046A1A3',
            'rows': rows,
        }, ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8',
    )
    print(f'Exported {len(rows)} native shop ComboBox rows -> {OUTPUT}')


if __name__ == '__main__':
    main()
