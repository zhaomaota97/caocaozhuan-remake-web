"""Verify explicit selected-index commit ignores PMAPOBJ active bit."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--observation", type=Path,
        default=ROOT / "analysis/live-slot9-inactive-object-observation.json",
    )
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis/live-slot9-inactive-object-validation.json",
    )
    args = parser.parse_args()
    observation = json.loads(args.observation.read_text(encoding="utf-8"))
    flags = observation.get("overrideFlagsResult") or {}
    identity = observation.get("overrideResult") or {}
    selected = observation.get("selectedQueueResult") or {}
    counts = observation.get("counts") or {}
    commit = next((
        row for row in observation.get("samples") or []
        if row.get("name") == "4181dd"
        and row.get("selectedIndex") == 6
    ), None)
    result = {
        "scope": "live slot-9 inactive-flag explicit selected-index boundary",
        "observation": args.observation.resolve().relative_to(ROOT).as_posix(),
        "flags": flags,
        "identity": identity,
        "selectedQueue": selected,
        "counts": counts,
        "commitSample": commit,
        "passed": (
            flags.get("flagsBefore") == 0xC001
            and flags.get("flagsAfter") == 0x0001
            and identity.get("identityAfter") == 0x100B
            and selected.get("index") == 6
            and counts.get("4181dd") == 1
            and counts.get("429733", 0) >= 1
            and commit is not None
            and commit.get("errorState") == 0
        ),
    }
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(
        "live slot-9 inactive object:",
        "passed" if result["passed"] else "FAILED",
    )
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
