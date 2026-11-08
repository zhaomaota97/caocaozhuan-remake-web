"""Verify a mutated out-of-domain PMAPOBJ identity does not select a branch."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def payloads(path: Path) -> list[dict]:
    rows = []
    for line in (path / "events.jsonl").read_text(encoding="utf-8").splitlines():
        try:
            item = json.loads(line)
        except json.JSONDecodeError:
            continue
        payload = item.get("payload", item)
        if isinstance(payload, dict):
            rows.append(payload)
    return rows


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--observation", type=Path,
        default=ROOT / "analysis/live-slot9-mutated-identity-observation.json",
    )
    parser.add_argument(
        "--evidence", type=Path,
        default=ROOT / "analysis/live-startup-20261108-024010",
    )
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis/live-slot9-mutated-identity-validation.json",
    )
    args = parser.parse_args()
    observation = json.loads(args.observation.read_text(encoding="utf-8"))
    rows = payloads(args.evidence)
    counts = observation.get("counts") or {}
    override = observation.get("overrideResult") or {}
    selected_events = [
        row for row in observation.get("forceEvents") or []
        if row.get("kind") == "scene-controller-selected-index"
        and row.get("selected") == 6
    ]
    commit_sample = next((
        row for row in observation.get("samples") or []
        if row.get("name") == "4181dd"
        and row.get("selectedIndex") == 6
    ), None)
    predicate_rows = [
        row for row in rows
        if row.get("event") == "story-opcode45-result"
        and row.get("observedAt", 0) >= 1794076839
    ]
    result = {
        "scope": "live slot-9 mutated PMAPOBJ identity boundary",
        "observation": args.observation.resolve().relative_to(ROOT).as_posix(),
        "evidence": args.evidence.resolve().relative_to(ROOT).as_posix(),
        "override": override,
        "maskedIdentity": 0xFFFF & 0x0FFF,
        "selectedEvents": selected_events,
        "commitSample": commit_sample,
        "counts": counts,
        "postMutationPredicateResults": predicate_rows,
        "passed": (
            override.get("index") == 6
            and override.get("identityBefore") == 4107
            and override.get("identityAfter") == 0xFFFF
            and len(selected_events) >= 1
            and commit_sample is not None
            and counts.get("4181dd") == 1
            and counts.get("4299bd", 0) >= 20
            and len(predicate_rows) > 0
            and all(row.get("result") == 0 for row in predicate_rows)
        ),
    }
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(
        "live slot-9 mutated identity:",
        "passed" if result["passed"] else "FAILED",
    )
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
