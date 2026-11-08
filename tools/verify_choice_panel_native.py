# Validate a live 0x42DE12/0x42FD5A choice-panel capture directory.
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
EXPECTED_STAGES = list(range(0x0F, 0, -1))
NATIVE_PANEL_ORIGIN = (107, 218)
NATIVE_PANEL_SIZE = (432, 96)
SURFACE_PANEL_ORIGIN = (104, 156)


def event_payloads(path: Path) -> list[dict]:
    rows: list[dict] = []
    for line in path.read_text(encoding='utf-8').splitlines():
        if not line.strip():
            continue
        item = json.loads(line)
        payload = item.get('payload')
        rows.append(payload if isinstance(payload, dict) else item)
    return rows


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def panel_metrics(native: Image.Image, web: Image.Image) -> dict:
    if native.size != web.size:
        raise ValueError(f'panel size mismatch: native {native.size}, web {web.size}')
    exact = 0
    within8 = 0
    total_delta = 0
    native_pixels = native.load()
    web_pixels = web.load()
    for y in range(native.height):
        for x in range(native.width):
            maximum = max(abs(a-b) for a,b in zip(native_pixels[x,y],web_pixels[x,y]))
            total_delta += maximum
            exact += maximum == 0
            within8 += maximum <= 8
    total = native.width * native.height
    return {
        'exactRatio': exact / total,
        'within8Ratio': within8 / total,
        'meanMaxChannelDelta': total_delta / total,
    }


def verify(capture_dir: Path, web_dir: Path | None = None) -> dict:
    events = event_payloads(capture_dir / 'events.jsonl')
    enters = [row for row in events if row.get('event') == 'choice-panel-enter']
    if len(enters) != 1:
        raise ValueError(f'expected one choice-panel-enter event, found {len(enters)}')
    enter = enters[0]
    enter_index=events.index(enter)
    palette_entries=[
        int(row['index']) for row in events[:enter_index]
        if row.get('event')=='resource-entry'
        and row.get('container')=='PMPALET.E5'
    ]
    try:
        text = bytes(enter['text']).decode('gbk')
    except (KeyError, UnicodeDecodeError) as exc:
        raise ValueError('choice-panel text is not valid captured GBK') from exc

    frames = [row for row in events if row.get('event') == 'choice-dissolve-frame']
    stages = [int(row.get('stage', -1)) for row in frames]
    if stages != EXPECTED_STAGES:
        raise ValueError(f'choice dissolve stages are {stages}, expected {EXPECTED_STAGES}')

    x, y = NATIVE_PANEL_ORIGIN
    width, height = NATIVE_PANEL_SIZE
    rows: list[dict] = []
    panel_hashes: set[str] = set()
    for frame in frames:
        stage = int(frame['stage'])
        name = frame.get('capture')
        if not name:
            raise ValueError(f'stage {stage} has no capture file')
        surface_path = capture_dir / f'choice-surface-stage-{stage:02d}-flipped.png'
        if surface_path.exists():
            path = surface_path
            origin_x,origin_y = SURFACE_PANEL_ORIGIN
            source_kind = 'native-surface'
        else:
            path = capture_dir / name
            origin_x,origin_y = NATIVE_PANEL_ORIGIN
            source_kind = 'window'
        with Image.open(path) as source_image:
            image = source_image.convert('RGB')
        if origin_x < 0 or origin_y < 0 or origin_x + width > image.width or origin_y + height > image.height:
            raise ValueError(
                f'{name} is {image.width}x{image.height}, panel crop does not fit'
            )
        panel = image.crop((
            origin_x,origin_y,origin_x + width,origin_y + height
        ))
        panel_hash = sha256_bytes(panel.tobytes())
        panel_hashes.add(panel_hash)
        rows.append({
            'stage': stage,
            'file': name,
            'source': source_kind,
            'sourceFile': path.name,
            'windowSha256': sha256_bytes(image.tobytes()),
            'panelSha256': panel_hash,
            'captureMethod': frame.get('capture_method'),
            'windowHwnd': frame.get('window_hwnd'),
        })

    artifacts = {}
    for event, filename in (
        ('choice-panel-background', 'choice-panel-background.png'),
        ('choice-row-pressed', 'choice-row-pressed.png'),
    ):
        matches = [row for row in events if row.get('event') == event]
        if matches and (capture_dir / filename).exists():
            with Image.open(capture_dir / filename) as source:
                image = source.convert('RGB')
            artifacts[event] = {
                'file': filename,
                'windowSha256': sha256_bytes(image.tobytes()),
                'captureMethod': matches[0].get('capture_method'),
                'windowHwnd': matches[0].get('window_hwnd'),
            }

    web_metrics = None
    web_parity = None
    if web_dir is not None:
        web_capture = json.loads((web_dir / 'capture.json').read_text(encoding='utf-8'))
        layout = web_capture['layout']
        web_x = int(layout['panelX'])
        web_y = int(layout['panelY'])
        web_metrics = []
        for frame in frames:
            stage = int(frame['stage'])
            surface = capture_dir / f'choice-surface-stage-{stage:02d}-flipped.png'
            native_path = surface if surface.exists() else capture_dir / frame['capture']
            native_x,native_y = (
                SURFACE_PANEL_ORIGIN if surface.exists() else NATIVE_PANEL_ORIGIN
            )
            with Image.open(native_path) as source:
                native = source.convert('RGB').crop((
                    native_x,native_y,native_x + width,native_y + height
                ))
            with Image.open(web_dir / f'web-choice-stage-{stage:02d}.png') as source:
                web = source.convert('RGB').crop(
                    (web_x, web_y, web_x + width, web_y + height)
                )
            web_metrics.append({'stage': stage, **panel_metrics(native, web)})
        web_parity = {
            'stageCount': len(web_metrics),
            'allExact': all(row['exactRatio'] == 1.0 for row in web_metrics),
            'minimumExactRatio': min(row['exactRatio'] for row in web_metrics),
            'minimumWithin8Ratio': min(row['within8Ratio'] for row in web_metrics),
            'maximumMeanMaxChannelDelta': max(
                row['meanMaxChannelDelta'] for row in web_metrics
            ),
        }

    return {
        'captureDirectory': str(capture_dir),
        'nativeFunction': '0x0042DE12 -> 0x0042FD5A',
        'characterIndex': enter.get('characterIndex'),
        'runtimePaletteResourceIndex':palette_entries[-1] if palette_entries else None,
        'choiceTextGbk': text,
        'choiceTextBytes': enter.get('text'),
        'characterBytes': enter.get('character'),
        'commonBytes': enter.get('common'),
        'characterBytesSha256': sha256_bytes(bytes(enter['character'])),
        'commonBytesSha256': sha256_bytes(bytes(enter['common'])),
        'panelOrigin': list(NATIVE_PANEL_ORIGIN),
        'panelSize': list(NATIVE_PANEL_SIZE),
        'stageOrder': stages,
        'uniquePanelFrames': len(panel_hashes),
        'frames': rows,
        'artifacts': artifacts,
        'webDifferential': web_metrics,
        'webParity': web_parity,
        'scope': (
            'Structural validation of a real new-game choice-panel capture. '
            'This proves stage order, capture integrity and the input character state. '
            + ('The paired Web capture is compared to the native panel pixels.'
               if web_parity is not None else
               'No Web capture was supplied for pixel comparison.')
        ),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        'capture_dir', type=Path, nargs='?',
        help='live-startup directory containing events.jsonl and choice-dissolve-stage-*.png',
    )
    parser.add_argument(
        '--web-dir',type=Path,
        help='capture_choice_panel_web.mjs output directory',
    )
    parser.add_argument(
        '--export-fixtures',type=Path,
        help='write the cropped native panel stages and manifest for checked-in tests',
    )
    args = parser.parse_args()
    capture_dir = args.capture_dir
    if capture_dir is None:
        candidates = sorted(
            (ROOT / 'analysis').glob('live-startup-*'),
            key=lambda path: path.stat().st_mtime,
            reverse=True,
        )
        captured = [
            path for path in candidates
            if (path / 'choice-dissolve-stage-01.png').exists()
        ]
        if not captured:
            raise SystemExit('no choice-panel capture directory found')
        capture_dir = captured[0]
    capture_dir = capture_dir.resolve()
    report = verify(capture_dir,args.web_dir.resolve() if args.web_dir else None)
    if args.export_fixtures is not None:
        fixture_dir=args.export_fixtures.resolve()
        fixture_dir.mkdir(parents=True,exist_ok=True)
        events=event_payloads(capture_dir / 'events.jsonl')
        enter=next(row for row in events if row.get('event')=='choice-panel-enter')
        manifest_frames=[]
        for frame in report['frames']:
            stage=int(frame['stage'])
            source_image=Image.open(capture_dir / frame['sourceFile']).convert('RGB')
            origin=(SURFACE_PANEL_ORIGIN if frame['source']=='native-surface'
                    else NATIVE_PANEL_ORIGIN)
            x0,y0=origin
            width,height=report['panelSize']
            name=f'stage-{stage:02d}.png'
            source_image.crop((x0,y0,x0+width,y0+height)).save(
                fixture_dir/name
            )
            manifest_frames.append({'stage':stage,'file':name})
        manifest={
            'nativeFunction':report['nativeFunction'],
            'characterIndex':report['characterIndex'],
            'choiceTextBytes':report['choiceTextBytes'],
            'characterBytes':report['characterBytes'],
            'commonBytes':report['commonBytes'],
            'scenePaletteIndex':report['runtimePaletteResourceIndex'],
            'sceneLayout':'linear',
            'destinationPalette':enter.get('destinationPalette'),
            'destinationLookup':enter.get('destinationLookup'),
            'characterBytesSha256':report['characterBytesSha256'],
            'commonBytesSha256':report['commonBytesSha256'],
            'panelSize':report['panelSize'],
            'source':report['frames'][0]['source'],
            'frames':manifest_frames,
        }
        (fixture_dir/'manifest.json').write_text(
            json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',
            encoding='utf-8',
        )
    report_path = capture_dir / 'choice-panel-verification.json'
    report_path.write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8',
    )
    print(
        'choice panel: %d/15 stages, %d unique panel frames' % (
            len(report['frames']), report['uniquePanelFrames']
        )
    )
    print('report: %s' % report_path)
    if report['webDifferential']:
        parity=report['webParity']
        print('Web differential: %d/%d exact stages, minimum exact %.6f' % (
            sum(1 for row in report['webDifferential'] if row['exactRatio'] == 1.0),
            parity['stageCount'],parity['minimumExactRatio']
        ))


if __name__ == '__main__':
    main()
