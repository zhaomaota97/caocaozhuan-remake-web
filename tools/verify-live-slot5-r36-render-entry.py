"""Verify slot-5 R_36 mode-2 scene/render state variant."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
PREFIX = [
    "4298b6", "40b913", "4281b3", "428160", "427f8e",
    "427ff2", "427a94", "429908", "4299bd", "427f8e",
]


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
        default=ROOT / "analysis/live-slot5-r36-render-entry-observation.json",
    )
    parser.add_argument(
        "--evidence", type=Path,
        default=ROOT / "analysis/live-startup-20261108-022903",
    )
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis/live-slot5-r36-render-entry-validation.json",
    )
    args = parser.parse_args()
    observation = json.loads(args.observation.read_text(encoding="utf-8"))
    rows = payloads(args.evidence)
    counts = observation.get("counts") or {}
    samples = observation.get("samples") or []
    prefix = [row.get("name") for row in samples[:len(PREFIX)]]
    modes = sorted({
        row.get("runtimeMode") for row in samples
        if row.get("runtimeMode") is not None
    })
    r36_open = next((
        row for row in rows if row.get("event") == "file-open"
        and str(row.get("path", "")).upper().endswith("R_36.EEX")
    ), None)
    resources = {
        (row.get("container"), row.get("index"))
        for row in rows if row.get("event") == "resource-entry"
    }
    expected_resources = {
        ("MMAP.E5", 93), ("PMAP.E5", 53),
        ("PMAPOBJ.E5", 338), ("PMAPOBJ.E5", 339),
        ("MMAP.E5", 48), ("PMAP.E5", 8),
        ("PMAPOBJ.E5", 20), ("PMAPOBJ.E5", 21),
        ("PMAPOBJ.E5", 24), ("PMAPOBJ.E5", 25),
    }
    resource_checks = {
        f"{container}:{index}": (container, index) in resources
        for container, index in sorted(expected_resources)
    }
    count_checks = {
        "4298b6": counts.get("4298b6") == 1,
        "429908": counts.get("429908") == 1,
        "4299bd": counts.get("4299bd", 0) >= 1,
        "429733": counts.get("429733", 0) >= 1,
        "427f8e": counts.get("427f8e", 0) >= 24,
        "427ff2": counts.get("427ff2", 0) >= 24,
        "427a94": counts.get("427a94", 0) >= 24,
    }
    result = {
        "scope": "live slot-5 R_36 mode-2 dynamic state variant",
        "observation": args.observation.resolve().relative_to(ROOT).as_posix(),
        "evidence": args.evidence.resolve().relative_to(ROOT).as_posix(),
        "counts": counts,
        "countChecks": count_checks,
        "prefix": prefix,
        "prefixPassed": prefix == PREFIX,
        "runtimeModes": modes,
        "runtimeMode2Passed": modes == [2],
        "r36Open": r36_open,
        "resourceChecks": resource_checks,
        "passed": (
            all(count_checks.values())
            and prefix == PREFIX
            and modes == [2]
            and r36_open is not None
            and all(resource_checks.values())
        ),
    }
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(
        "live slot-5 R_36 render entry:",
        "passed" if result["passed"] else "FAILED",
    )
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
