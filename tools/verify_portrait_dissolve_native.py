"""Capture all 15 native 0x42FD5A portrait dissolve frames."""

import base64
import ctypes
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import frida


ROOT = Path(__file__).resolve().parents[1]
TOOL_SOURCES = ROOT / 'docs/reverse-engineering/tool-sources'
sys.path.insert(0, str(TOOL_SOURCES))

from observe_live_game import ORIGINAL_ROOT, spawn_on_isolated_desktop  # noqa: E402


FACE_INDEX = 185
SOURCE_PALETTE_FILE = 'Spalet.e5'
SOURCE_PALETTE_INDEX = 54
DESTINATION_PALETTE_FILE = 'Pmpalet.e5'
DESTINATION_PALETTE_INDEX = 0


def main() -> None:
    bank = json.loads(
        (ROOT / 'public/assets/portraits/bank.json').read_text(encoding='utf-8')
    )
    face = next(row for row in bank['faces'] if row['index'] == FACE_INDEX)
    source_palette = next(
        row for row in bank['palettes']
        if row['file'] == SOURCE_PALETTE_FILE
        and row['index'] == SOURCE_PALETTE_INDEX
    )
    destination_palette = next(
        row for row in bank['palettes']
        if row['file'] == DESTINATION_PALETTE_FILE
        and row['index'] == DESTINATION_PALETTE_INDEX
    )
    source = base64.b64decode(face['pixelsBase64'])
    source_native_bgr = base64.b64decode(source_palette['nativeBgrBase64'])
    destination_native_bgr = base64.b64decode(
        destination_palette['nativeBgrBase64']
    )
    source_nibbles = bytes(value >> 4 for value in source_native_bgr)
    destination_nibbles = bytes(value >> 4 for value in destination_native_bgr)
    destination = bytes(
        (x * 13 + y * 7 + x * y * 3) & 0xff
        for y in range(80)
        for x in range(64)
    )

    runtime = ORIGINAL_ROOT / 'analysis/runtime-game'
    user = ctypes.windll.user32
    kernel = ctypes.windll.kernel32
    isolated = spawn_on_isolated_desktop(
        user, kernel, runtime / 'Ekd5.exe', runtime
    )
    if isolated is None:
        raise RuntimeError('Unable to create the isolated native desktop')
    pid = isolated['pid']
    device = frida.get_local_device()
    session = None
    audio_mute = None
    try:
        session = device.attach(pid)
        script = session.create_script('''
rpc.exports = { dissolve(input) {
 const base=Process.mainModule.base;
 const source=Memory.alloc(64*80);
 const destination=Memory.alloc(64*80);
 const output=Memory.alloc(64*80);
 const sourcePalette=Memory.alloc(256*3);
 const destinationPalette=Memory.alloc(256*3);
 source.writeByteArray(input.source);
 destination.writeByteArray(input.destination);
 sourcePalette.writeByteArray(input.sourcePalette);
 destinationPalette.writeByteArray(input.destinationPalette);
 base.add(0x97770).writeByteArray(input.destinationPalette);
 const buildLookup=new NativeFunction(base.add(0x2fcc6),'void',
  ['pointer'],'mscdecl');
 buildLookup(destinationPalette);
 const lookup=Array.from(new Uint8Array(base.add(0xb1b28).readByteArray(4096)));
 const fn=new NativeFunction(base.add(0x2fd5a),'void',
  ['int','int','pointer','pointer','pointer','int','int','pointer','int'],
  'mscdecl');
 const rows=[];
 for(const frame of input.frames){
  output.writeByteArray(new Uint8Array(64*80));
  fn(64,80,source,destination,output,frame,1,sourcePalette,0);
  rows.push({frame,pixels:Array.from(new Uint8Array(output.readByteArray(64*80)))});
 }
 return {rows,lookup};
}};
''')
        script.load()
        kernel.ResumeThread(isolated['thread'])
        audio_mute = subprocess.Popen(
            [
                'powershell', '-NoProfile', '-NonInteractive',
                '-ExecutionPolicy', 'Bypass', '-File',
                str(ROOT / 'tools/mute-windows-process-audio.ps1'),
                '-ProcessId', str(pid), '-IncludeProcessTree',
            ],
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        native = script.exports_sync.dissolve({
            'source': list(source),
            'destination': list(destination),
            'sourcePalette': list(source_nibbles),
            'destinationPalette': list(destination_nibbles),
            'frames': list(range(15, 0, -1)),
        })
    finally:
        if audio_mute and audio_mute.poll() is None:
            audio_mute.terminate()
        if session:
            session.detach()
        kernel.TerminateProcess(isolated['process'], 0)
        kernel.CloseHandle(isolated['thread'])
        kernel.CloseHandle(isolated['process'])
        user.CloseDesktop(isolated['desktop'])

    frames = []
    for row in native['rows']:
        pixels = bytes(row['pixels'])
        frames.append({
            'frame': row['frame'],
            'pixelsBase64': base64.b64encode(pixels).decode('ascii'),
            'sha256': hashlib.sha256(pixels).hexdigest(),
        })
    report = {
        'function': '0x0042FD5A',
        'faceIndex': FACE_INDEX,
        'sourcePaletteFile': SOURCE_PALETTE_FILE,
        'sourcePaletteIndex': SOURCE_PALETTE_INDEX,
        'destinationPaletteFile': DESTINATION_PALETTE_FILE,
        'destinationPaletteIndex': DESTINATION_PALETTE_INDEX,
        'width': 64,
        'height': 80,
        'frames': frames,
        'sourceBase64': base64.b64encode(source).decode('ascii'),
        'destinationBase64': base64.b64encode(destination).decode('ascii'),
        'sourcePaletteBase64': base64.b64encode(source_nibbles).decode('ascii'),
        'destinationPaletteBase64': base64.b64encode(
            destination_nibbles
        ).decode('ascii'),
        'lookupBase64': base64.b64encode(bytes(native['lookup'])).decode('ascii'),
        'invert': True,
        'sampleOpacity': 0,
        'scope': 'native output for FACE 185; Spalet 54 source palette, Pmpalet 0 destination palette, fixed indexed destination, stages 15..1',
    }
    output = ROOT / 'tests/fixtures/native-portrait-dissolve.json'
    output.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    print(f'Native portrait dissolve: {len(frames)} frames -> {output}')


if __name__ == '__main__':
    main()
