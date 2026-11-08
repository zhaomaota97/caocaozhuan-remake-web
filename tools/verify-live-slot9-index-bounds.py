"""Verify PMAPOBJ selected-index 0x80 boundary behavior."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--observation", type=Path,
        default=ROOT / "analysis/live-slot9-object-index-bounds-observation.json",
    )
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis/live-slot9-index-bounds-validation.json",
    )
    args = parser.parse_args()
    observation = json.loads(args.observation.read_text(encoding="utf-8"))
    selected_events = [
        row for row in observation.get("forceEvents") or []
        if row.get("kind") == "scene-controller-selected-index"
    ]
    selected = [row.get("selected") for row in selected_events]
    samples = observation.get("samples") or []
    commits = [row for row in samples if row.get("name") == "4181dd"]
    invalid_samples = [
        row for row in samples if row.get("selectedIndex") == 0x80
    ]
    max_valid_samples = [
        row for row in samples if row.get("selectedIndex") == 0x7f
    ]
    result = {
        "scope": "live slot-9 PMAPOBJ selected-index 0x80 boundary",
        "observation": args.observation.resolve().relative_to(ROOT).as_posix(),
        "selectedEvents": selected_events,
        "selected": selected,
        "invalidIndexSamples": invalid_samples,
        "maxValidIndexSamples": max_valid_samples,
        "commitSamples": commits,
        "passed": (
            selected == [0x80, 0x7f, 0]
            and len(commits) == 2
            and {row.get("selectedIndex") for row in commits} == {0x7f, 0}
            and any(row.get("name") == "4182a4" for row in invalid_samples)
            and not any(
                row.get("name") == "4181dd" for row in invalid_samples
            )
            and any(
                row.get("name") == "4181dd" for row in max_valid_samples
            )
        ),
    }
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(
        "live slot-9 index bounds:",
        "passed" if result["passed"] else "FAILED",
    )
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
