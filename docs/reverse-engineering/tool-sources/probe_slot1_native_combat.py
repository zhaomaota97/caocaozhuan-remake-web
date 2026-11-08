# Probe slot-1 native hit chance and damage through 0x43B50D/0x43BC4B.
import ast
import json
import sys
from pathlib import Path

import frida

WORKSPACE = Path(__file__).resolve().parents[3]
ORIGINAL = WORKSPACE.parent / 'sanguozhi'
sys.path.insert(0, str(ORIGINAL / 'tools'))
from export_map_layouts import entries


def native_source():
    tree = ast.parse(
        (ORIGINAL / 'tools/export_slot08_native_health.py').read_text(
            encoding='utf-8'
        )
    )
    sources = [
        node.args[0].value
        for node in ast.walk(tree)
        if isinstance(node, ast.Call)
        and isinstance(node.func, ast.Attribute)
        and node.func.attr == 'create_script'
        and isinstance(node.args[0], ast.Constant)
    ]
    if len(sources) != 1 or sources[0].count('return out;') != 1:
        raise RuntimeError('Native actor initialization source changed')
    source = sources[0]
    source = source.replace(
        'b.add(0xb422c).writeU8(20);b.add(0xb422d).writeU8(32);',
        'b.add(0xb422c).writeU8(40);b.add(0xb422d).writeU8(28);',
    ).replace(
        'battlefield.add(0xc80+a.add(7).readU8()*20+a.add(6).readU8())',
        'battlefield.add(0xc80+a.add(7).readU8()*40+a.add(6).readU8())',
    )
    probe = (Path(__file__).with_suffix('.js')).read_text(encoding='utf-8')
    return source.replace('return out;', probe)


def main():
    data = dict(entries(ORIGINAL / 'Data.e5'))
    roster = (ORIGINAL / 'Sv01d.e5s').read_bytes()[0x14DC:]
    actors = (ORIGINAL / 'Sv01s.e5s').read_bytes()[1301:4291]
    terrain = (
        ORIGINAL / 'analysis/saved-battlefields/Sv01s-terrain.bin'
    ).read_bytes()
    device = frida.get_local_device()
    pid = device.spawn(
        [str(ORIGINAL / 'analysis/runtime-game/Ekd5.exe')],
        cwd=str(ORIGINAL / 'analysis/runtime-game'),
    )
    session = None
    try:
        session = device.attach(pid)
        script = session.create_script(native_source())
        script.load()
        result = script.exports_sync.read(
            list(data[0]), list(data[1]), list(data[3]), list(data[4]),
            list(roster), list(actors), list(terrain),
        )
        output = WORKSPACE / 'analysis/native-slot1-combat-20261026.json'
        output.write_text(
            json.dumps(result, indent=2, ensure_ascii=False) + '\n',
            encoding='utf-8',
        )
        print(output)
    finally:
        if session is not None:
            session.detach()
        device.kill(pid)


if __name__ == '__main__':
    main()



