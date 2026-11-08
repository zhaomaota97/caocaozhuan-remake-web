'''Run native 0x41C762 with controlled resources, sinks and timers.'''
from __future__ import annotations

import argparse
import json
import struct
import sys
from pathlib import Path

import frida


ROOT = Path(__file__).resolve().parents[1]
TOOL_SOURCES = ROOT / 'docs' / 'reverse-engineering' / 'tool-sources'
sys.path.insert(0, str(TOOL_SOURCES))
from extract_e5 import decode

DEFAULT_EXE = ROOT.parent / 'sanguozhi' / 'analysis' / 'runtime-game' / 'Ekd5.exe'
DEFAULT_OUTPUT = ROOT / 'docs' / 'reverse-engineering' / 'native-item-animation.json'
DEFAULT_ITEM_E5 = ROOT / 'public' / 'assets' / 'native-extracted' / 'runtime-game' / 'Item.e5'
DEFAULT_SPALET_E5 = ROOT / 'public' / 'assets' / 'native-extracted' / 'runtime-game' / 'Spalet.e5'


def e5_entry(path: Path, wanted: int) -> bytes:
    data = path.read_bytes()
    if data[:4] != b'Ls12':
        raise ValueError(f'{path.name}: invalid Ls12 magic')
    first = struct.unpack_from('>I', data, 0x118)[0]
    count = (first - 0x110) // 12
    for index in range(count):
        compressed, size, offset = struct.unpack_from(
            '>III', data, 0x110 + index * 12
        )
        if index != wanted:
            continue
        if not compressed or offset < first or offset + compressed > len(data):
            raise ValueError(f'{path.name}: invalid resource {wanted}')
        return decode(data, offset, compressed, size)
    raise IndexError(f'{path.name}: resource {wanted} is missing')


def native_palette(path: Path, entry: int) -> list[int]:
    raw = e5_entry(path, entry)
    if len(raw) > 768:
        raise ValueError(f'{path.name}: palette {entry} exceeds 768 bytes')
    return [value >> 4 for value in raw.ljust(768, b'\0')]

FRIDA_SCRIPT = r'''
const calls = {resources: [], sinks: [], waits: [], sounds: [], readbacks: [], copies: []};
const keep = [];
let directAllocator, directBase, scratchSurface, itemResource, specialResource, targetResource;
let lastBlendOutput, lastBlendLength;

function replace(rva, ret, args, abi, callback) {
  const callbacks = new NativeCallback(callback, ret, args, abi);
  keep.push(callbacks);
  Interceptor.replace(Process.mainModule.base.add(rva), callbacks);
}
function number(value) { return parseInt(value.toString(), 16) >>> 0; }
function directOffset(value) {
  const address = typeof value === 'number' ? value : number(value);
  const base = number(directBase);
  return address >= base && address < base + 0x20000 ? address - base : -1;
}
function hashBuffer(memory, length) {
  const bytes = new Uint8Array(memory.readByteArray(length));
  let hash = 2166136261;
  for (const byte of bytes) hash = Math.imul(hash ^ byte, 16777619);
  return hash >>> 0;
}
function hideProcessWindows() {
  try {
    const user32 = Module.load('user32.dll');
    const getPid = new NativeFunction(user32.getExportByName('GetWindowThreadProcessId'), 'uint32', ['pointer', 'pointer']);
    const show = new NativeFunction(user32.getExportByName('ShowWindow'), 'int', ['pointer', 'int']);
    const enumerate = new NativeFunction(user32.getExportByName('EnumWindows'), 'int', ['pointer', 'pointer']);
    const callback = new NativeCallback(hwnd => {
      const owner = Memory.alloc(4);
      getPid(hwnd, owner);
      if (owner.readU32() === Process.id) show(hwnd, 0);
      return 1;
    }, 'int', ['pointer', 'pointer']);
    keep.push(callback);
    enumerate(callback, ptr(0));
  } catch (_) {}
}

rpc.exports = {
  capture(itemBytes, paletteBytes) {
    hideProcessWindows();
    const base = Process.mainModule.base;
    directAllocator = base.add(0xae4c8);
    directBase = Memory.alloc(0x20000);
    scratchSurface = Memory.alloc(0x10000);
    itemResource = Uint8Array.from(itemBytes);
    specialResource = new Uint8Array(0x400);
    targetResource = new Uint8Array(0x400);
    for (let i = 0; i < 0x400; i++) {
      specialResource[i] = (i * 3 + 11) & 255;
      targetResource[i] = (i * 11 + 37) & 255;
    }
    const palette = Uint8Array.from(paletteBytes);
    base.add(0x97770).writeByteArray(palette);
    const buildLookup = new NativeFunction(
      base.add(0x2fcc6), 'void', ['pointer'], 'mscdecl'
    );
    buildLookup(base.add(0x97770));
    replace(0x32b0, 'pointer', ['pointer'], 'fastcall', value => value);
    replace(0x32d0, 'void', ['pointer'], 'fastcall', () => {});
    replace(0x1fb35, 'uint8', ['pointer', 'pointer'], 'thiscall',
      () => { calls.resources.push({kind: 'open'}); return 1; });
    replace(0x1fc89, 'uint32', ['pointer', 'int', 'pointer'], 'thiscall',
      (_context, index, destination) => {
        calls.resources.push({kind: 'decode', index: index & 0xffff,
          destination: directOffset(destination)});
        const source = (index & 0xff) === 87 ? itemResource : specialResource;
        destination.writeByteArray(source);
        return source.length;
      });
    replace(0x192c5, 'uint32', ['pointer'], 'fastcall', () => 1);
    replace(0x3fc48, 'uint32', ['pointer'], 'fastcall', () => 12);
    replace(0x7fa40, 'pointer', ['pointer', 'uint32', 'int', 'int'], 'thiscall',
      (context, offset) => context.equals(directAllocator)
        ? directBase.add(offset) : scratchSurface);
    replace(0x7fcfd, 'void', ['pointer', 'pointer', 'uint32'], 'mscdecl',
      (source, destination, size) => {
        calls.copies.push({source: directOffset(source), destination: directOffset(destination), size});
        Memory.copy(destination, source, size);
      });
    replace(0x7e251, 'void', ['int', 'int', 'uint32', 'int', 'pointer'], 'mscdecl',
      (x, y, width, height, destination) => {
        calls.readbacks.push({x: x | 0, y: y | 0, width, height,
          destination: directOffset(destination)});
        destination.writeByteArray(targetResource);
      });
    replace(0x1e5db, 'void', [], 'mscdecl', () => {});
    replace(0x1e5f6, 'void', [], 'mscdecl', () => {});
    replace(0x36f9, 'void', ['int', 'int'], 'mscdecl', () => {});
    replace(0x3340, 'void', ['pointer', 'int'], 'thiscall',
      (_timer, ticks) => calls.waits.push(ticks | 0));
    replace(0x2c4e0, 'void', [], 'mscdecl', () => {});
    replace(0x7467a, 'void', ['pointer', 'int', 'int'], 'thiscall',
      (_audio, id, once) => calls.sounds.push({id: id | 0, once: once | 0}));
    replace(0x3fcc9, 'void', ['pointer'], 'fastcall', () => {});
    replace(0x4fa7e, 'uint64', ['uint32'], 'mscdecl', packed => {
      const x = (packed & 0xff) === 1 ? 56 : 104;
      return x + 72 * 0x100000000;
    });
    replace(0x4fa1f, 'pointer', ['pointer', 'uint32'], 'mscdecl',
      (output, packed) => {
        output.writeU16(((packed >> 8) & 0xff) === 2 ? 0x0304 : 0x0102);
        return output;
      });
    replace(0x5137c, 'void', ['pointer', 'pointer', 'uint32', 'uint32', 'uint32', 'pointer'],
      'mscdecl', (x, y, width, height, paletteIndex, surface) => {
        calls.sinks.push({kind: 'prepare', x: number(x), y: number(y), width, height,
          paletteIndex: paletteIndex & 0xff});
      });
    replace(0x51913, 'void', ['pointer', 'pointer', 'uint32', 'int', 'pointer', 'uint32'],
      'mscdecl', (x, y, width, height, buffer, mode) => {
        calls.sinks.push({kind: 'draw', x: number(x), y: number(y), width, height,
          buffer: directOffset(buffer), mode, hash: hashBuffer(buffer, width * height)});
      });
    Interceptor.attach(base.add(0x2fd5a), {
      onEnter(args) {
        const width = args[0].toInt32();
        const height = args[1].toInt32();
        const source = args[2];
        const destination = args[3];
        const output = args[4];
        calls.sinks.push({kind: 'blend', frame: args[5].toInt32() & 255, width, height,
          source: directOffset(source), sourceHash: hashBuffer(source, width * height),
          destination: directOffset(destination), destinationHash: hashBuffer(destination, width * height),
          output: directOffset(output)});
        lastBlendOutput = output;
        lastBlendLength = width * height;
      },
      onLeave() {
        const blend = [...calls.sinks].reverse().find(row => row.kind === 'blend');
        if (blend) blend.outputHash = hashBuffer(lastBlendOutput, lastBlendLength);
      }
    });
    Interceptor.flush();

    const sourceActor = Memory.alloc(0x24);
    const targetActor = Memory.alloc(0x24);
    sourceActor.writeByteArray(new Uint8Array(0x24));
    targetActor.writeByteArray(new Uint8Array(0x24));
    sourceActor.add(6).writeU8(1);
    sourceActor.add(7).writeU8(2);
    targetActor.add(6).writeU8(2);
    targetActor.add(7).writeU8(2);
    const action = Memory.alloc(0x24);
    action.writeByteArray(new Uint8Array(0x24));
    action.writeU8(87);
    action.add(2).writeU8(3);
    action.add(4).writePointer(sourceActor);
    action.add(8).writePointer(targetActor);
    const present = new NativeFunction(base.add(0x1c762), 'void', ['pointer', 'int8'], 'thiscall');
    present(action, -1);
    Interceptor.flush();
    return {
      actionSuccess: action.add(0x1c).readU32(),
      calls,
      inputs: {
        item: Array.from(itemResource),
        target: Array.from(targetResource),
        palette: Array.from(palette)
      },
      buffers: {
        item: hashBuffer(directBase.add(0x900), 0x400),
        target: hashBuffer(directBase.add(0x7200), 0x400),
        output: hashBuffer(directBase.add(0x6900), 0x400),
        lookup: hashBuffer(base.add(0xb1b28), 4096)
      }
    };
  }
};
'''


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument('--exe', type=Path, default=DEFAULT_EXE)
    parser.add_argument('--item-e5', type=Path, default=DEFAULT_ITEM_E5)
    parser.add_argument('--spalet-e5', type=Path, default=DEFAULT_SPALET_E5)
    parser.add_argument('--item-id', type=int, default=87)
    parser.add_argument('--palette-entry', type=int, default=31)
    parser.add_argument('--output', type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    exe = args.exe.resolve()
    if not exe.is_file():
        raise FileNotFoundError(exe)
    item = e5_entry(args.item_e5.resolve(), args.item_id)[:0x400]
    if len(item) != 0x400:
        raise ValueError(f'item {args.item_id} is not a 32x32 indexed image')
    palette = native_palette(args.spalet_e5.resolve(), args.palette_entry)

    device = frida.get_local_device()
    pid = device.spawn([str(exe)], cwd=str(exe.parent))
    session = None
    try:
        session = device.attach(pid)
        script = session.create_script(FRIDA_SCRIPT)
        script.load()
        capture = script.exports_sync.capture(list(item), palette)
        blends = [row for row in capture['calls']['sinks'] if row['kind'] == 'blend']
        draws = [row for row in capture['calls']['sinks'] if row['kind'] == 'draw']
        failures = []
        if capture['actionSuccess'] != 1:
            failures.append('0x41C762 did not write action +0x1c = 1')
        if [row['frame'] for row in blends] != list(range(16)):
            failures.append('native blend frames are not 0..15 in order')
        if len(capture['calls']['readbacks']) != 16:
            failures.append('native 0x47E251 readback count is not 16')
        if capture['calls']['waits'] != [5, 10] + [1] * 16:
            failures.append('native wait order is not 5,10,1x16')
        if [row.get('id') for row in capture['calls']['sounds']] != [0x29]:
            failures.append('native sound 0x29 order/payload differs')
        if any(row['sourceHash'] != capture['buffers']['item'] for row in blends):
            failures.append('0x42FD5A source is not the controlled ITEM buffer')
        if any(row['destinationHash'] != capture['buffers']['target'] for row in blends):
            failures.append('0x42FD5A destination is not the target readback')

        report = {
            'nativeEntry': '0x41C762',
            'nativeBlend': '0x42FD5A',
            'nativeLookupBuilder': '0x42FCC6',
            'resource': {
                'itemE5': str(args.item_e5.resolve().relative_to(ROOT)),
                'itemId': args.item_id,
                'spaletE5': str(args.spalet_e5.resolve().relative_to(ROOT)),
                'paletteEntry': args.palette_entry,
            },
            'scope': ('Original item presentation control flow and real blend loop in a '
                'suspended game process; the source is the real decoded ITEM.E5 resource, '
                'the palette is the real Spalet entry, and native 0x42FCC6 builds the lookup. '
                'Resource loading, camera conversion, draw/readback sinks, timers, message '
                'pump and sound are controlled.'),
            'capture': capture,
            'failures': failures,
        }
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
        print(f'Native item animation: {len(blends)} blend frames, '
            f'{len(draws)} draw calls, {len(failures)} failures')
        for failure in failures:
            print(f'- {failure}')
        return 1 if failures else 0
    finally:
        if session is not None:
            session.detach()
        device.kill(pid)


if __name__ == '__main__':
    raise SystemExit(main())
