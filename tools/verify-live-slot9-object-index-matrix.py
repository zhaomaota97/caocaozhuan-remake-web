"""Verify slot-9 PMAPOBJ controller selection for all seven visible indices."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
EXPECTED_IDENTITIES = {
    0: 0x1000, 1: 0x1001, 2: 0x1005, 3: 0x100A,
    4: 0x1006, 5: 0x100C, 6: 0x100B,
}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--observation", type=Path,
        default=ROOT / "analysis/live-slot9-object-index-sequence-advance-observation.json",
    )
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis/live-slot9-object-index-matrix-validation.json",
    )
    args = parser.parse_args()
    observation = json.loads(args.observation.read_text(encoding="utf-8"))
    counts = observation.get("counts") or {}
    scene_objects = (
        (observation.get("clickResult") or {}).get("sceneState") or {}
    ).get("objects") or []
    actual_identities = {row.get("index"): row.get("identity") for row in scene_objects}
    selected_events = [
        row for row in observation.get("forceEvents") or []
        if row.get("kind") == "scene-controller-selected-index"
    ]
    selected_indices = [row.get("selected") for row in selected_events]
    identity_checks = {
        str(index): {
            "actual": actual_identities.get(index),
            "expected": identity,
            "passed": actual_identities.get(index) == identity,
        }
        for index, identity in EXPECTED_IDENTITIES.items()
    }
    result = {
        "scope": "live slot-9 PMAPOBJ controller visible-index matrix",
        "observation": args.observation.resolve().relative_to(ROOT).as_posix(),
        "selectedIndices": selected_indices,
        "selectedEvents": selected_events,
        "expectedIdentities": {
            str(key): value for key, value in EXPECTED_IDENTITIES.items()
        },
        "identityChecks": identity_checks,
        "counts": {
            "4181dd": counts.get("4181dd", 0),
            "429733": counts.get("429733", 0),
            "4299bd": counts.get("4299bd", 0),
            "4281b3": counts.get("4281b3", 0),
        },
        "passed": (
            selected_indices == [0, 1, 2, 3, 4, 5, 6]
            and counts.get("4181dd") == 7
            and counts.get("429733", 0) >= 14
            and counts.get("4299bd", 0) >= 7
            and counts.get("4281b3", 0) >= 14
            and all(row["passed"] for row in identity_checks.values())
        ),
    }
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(
        "live slot-9 PMAPOBJ index matrix:",
        "passed" if result["passed"] else "FAILED",
    )
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
