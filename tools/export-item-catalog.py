"""Export the captured native item records into a browser-safe catalog."""

from __future__ import annotations

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data/mappings/items.csv"


def main() -> None:
    entries = []
    with SOURCE.open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            entries.append(
                {
                    "id": int(row["id"]),
                    "name": row["name"],
                    "categoryByte": int(row["category_byte"]),
                    "categoryGroup": int(row["category_group"]),
                    "categoryLabel": row["category_label"],
                    "valueAtLevel0": int(row["value_at_level_0"]),
                    "effectByte": int(row["base_effect_byte"]),
                    "growthByte": int(row["growth_byte"]),
                    "runtimeHex": row["runtime_hex"],
                }
            )
    target = ROOT / "data/mappings/item-catalog.json"
    target.write_text(
        json.dumps(
            {"source": "data/mappings/items.csv", "entries": entries},
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"Exported {len(entries)} native item records to {target}")


if __name__ == "__main__":
    main()
