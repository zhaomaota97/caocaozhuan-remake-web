import argparse
import importlib.util
import json
import struct
from pathlib import Path


TOOLS = Path(__file__).resolve().parent
SPEC = importlib.util.spec_from_file_location(
    "native_party_dialog", TOOLS / "select-native-party-dialog.py"
)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError("Cannot load native party-dialog memory helpers")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
read_memory = MODULE.read_memory


def resource_container(process_id, address):
    raw = read_memory(process_id, address, 0x14)
    limit = struct.unpack_from("<I", raw, 0x04)[0]
    base = struct.unpack_from("<I", raw, 0x0C)[0]
    mode = raw[0x10]
    return {"address": address, "limit": limit, "base": base, "mode": mode}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--process-id", type=int, required=True)
    parser.add_argument("--game-base", type=lambda value: int(value, 0),
                        default=0x00400000)
    parser.add_argument("--count", type=int, default=30)
    parser.add_argument(
        "--output", type=Path,
        default=Path("analysis/native-party-resource-banks")
    )
    args = parser.parse_args()

    state_pointer = int.from_bytes(
        read_memory(args.process_id, args.game_base + 0xB5E84, 4), "little"
    )
    if state_pointer == 0:
        raise RuntimeError("Native party-setup state pointer is null")

    portrait_container = resource_container(
        args.process_id, state_pointer + 0x38
    )
    card_container = resource_container(
        args.process_id, state_pointer + 0x4C
    )
    if portrait_container["base"] == 0 or card_container["base"] == 0:
        raise RuntimeError("Native party resource bank base is null")

    portrait_size = args.count * 0x900
    card_size = args.count * 0xE00
    portraits = read_memory(
        args.process_id, portrait_container["base"], portrait_size
    )
    cards = read_memory(args.process_id, card_container["base"], card_size)

    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / "portraits.bin").write_bytes(portraits)
    (args.output / "cards.bin").write_bytes(cards)
    metadata = {
        "statePointer": hex(state_pointer),
        "portraitContainer": {
            **portrait_container,
            "address": hex(portrait_container["address"]),
            "base": hex(portrait_container["base"]),
        },
        "cardContainer": {
            **card_container,
            "address": hex(card_container["address"]),
            "base": hex(card_container["base"]),
        },
        "count": args.count,
        "portraitSize": 0x900,
        "cardSize": 0xE00,
    }
    (args.output / "metadata.json").write_text(
        json.dumps(metadata, indent=2) + "\n", encoding="utf-8"
    )
    print(json.dumps(metadata, indent=2))


if __name__ == "__main__":
    main()
