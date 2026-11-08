"""Build the speaker-name to native character-record index used by dialogue."""
from __future__ import annotations

import csv
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data/mappings/characters.csv"
OUTPUT = ROOT / "data/mappings/native-character-name-index.json"


def main() -> None:
    names: dict[str, int] = {}
    with SOURCE.open(encoding="utf-8-sig", newline="") as source:
        for row in csv.DictReader(source):
            name = row["name_gbk"].strip()
            if name and name not in names:
                names[name] = int(row["id"])
    OUTPUT.write_text(
        json.dumps(
            {
                "source": "data/mappings/characters.csv",
                "sourceFile": "Ekd5.exe character records",
                "names": names,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"Exported {len(names)} native character speaker names")


if __name__ == "__main__":
    main()
