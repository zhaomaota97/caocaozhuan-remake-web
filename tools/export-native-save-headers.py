"""Export D-partition save titles from the captured native header fixture."""

from __future__ import annotations

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    source = ROOT / "data/mappings/save-header-text.csv"
    slots = []
    with source.open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            name = row["file"]
            if not name.endswith("d.e5s"):
                continue
            slots.append(
                {
                    "slot": int(name[2:4]),
                    "file": name,
                    "title": row["text_candidate"],
                    "rawHex": row["raw_hex"],
                }
            )
    slots.sort(key=lambda row: row["slot"])
    if len(slots) != 10:
        raise ValueError(f"Expected 10 native D partitions, found {len(slots)}")
    target = ROOT / "data/mappings/native-save-headers.json"
    target.write_text(
        json.dumps(
            {
                "source": "data/mappings/save-header-text.csv",
                "textRange": [5, 0x35],
                "slots": slots,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"Exported {len(slots)} native save headers")


if __name__ == "__main__":
    main()
