import csv
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
CLASS_NAMES = ROOT / "data/mappings/native-class-names.json"
TERRAIN_NAMES = ROOT / "data/mappings/terrain-names.csv"
DESTINATION = (
    ROOT / "web-native/public/assets/native-scene/battle-unit-row-text.json"
)


class_rows = json.loads(CLASS_NAMES.read_text(encoding="utf-8"))["rows"]
classes = {row["classId"]: row["rawHex"].lower() for row in class_rows}
if sorted(classes) != list(range(0x35)):
    raise RuntimeError("Native class-name table must contain IDs 0..52")

with TERRAIN_NAMES.open(encoding="utf-8-sig", newline="") as source:
    terrain_rows = list(csv.DictReader(source))
terrains = {
    int(row["terrain_id"]): row["name_gbk"].encode("gbk").hex()
    for row in terrain_rows
}
if sorted(terrains) != list(range(30)):
    raise RuntimeError("Native terrain-name table must contain IDs 0..29")

DESTINATION.write_text(
    json.dumps(
        {
            "source": {
                "classes": "data/mappings/native-class-names.json",
                "terrains": "data/mappings/terrain-names.csv",
            },
            "classesHex": [classes[index] for index in range(0x35)],
            "terrainsHex": [terrains[index] for index in range(30)],
        },
        ensure_ascii=True,
        separators=(",", ":"),
    )
    + "\n",
    encoding="ascii",
)
