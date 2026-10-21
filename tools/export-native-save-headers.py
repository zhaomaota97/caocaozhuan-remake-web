"""Export the captured native D/S save-list headers."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "public/assets/native-extracted/runtime-game"
D_TEXT = (5, 27)
S_TEXT = (27, 53)


def decode_fixed(data: bytes, bounds: tuple[int, int]) -> str:
    start, end = bounds
    window = data[start:end]
    terminator = window.find(b"\0")
    if terminator >= 0:
        window = window[:terminator]
    return window.decode("gbk")


def find_partition(slot: int, suffix: str) -> Path:
    stem = f"Sv{slot:02d}{suffix}.e5s"
    for candidate in (SOURCE / stem, SOURCE / stem.upper(), SOURCE / stem.lower()):
        if candidate.exists():
            return candidate
    raise FileNotFoundError(stem)


def main() -> None:
    slots = []
    for slot in range(10):
        battle = find_partition(slot, "s").read_bytes()
        data = find_partition(slot, "d").read_bytes()
        if len(data) < S_TEXT[1] or len(battle) < 3:
            raise ValueError(f"Native save {slot} header is truncated")
        slots.append(
            {
                "slot": slot,
                "file": f"Sv{slot:02d}d.e5s",
                "version": data[0],
                "level": data[1],
                "mode": data[2],
                "mapId": data[4],
                "title": decode_fixed(data, D_TEXT),
                "battleName": decode_fixed(data, S_TEXT),
                "turn": battle[2],
                "rawHex": data[: S_TEXT[1]].hex(" "),
            }
        )
    target = ROOT / "data/mappings/native-save-headers.json"
    target.write_text(
        json.dumps(
            {
                "source": str(SOURCE.relative_to(ROOT)).replace("\\", "/"),
                "headerRange": [0, S_TEXT[1]],
                "textRanges": {"title": list(D_TEXT), "battleName": list(S_TEXT)},
                "slots": slots,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"Exported {len(slots)} native save-list headers to {target}")


if __name__ == "__main__":
    main()
