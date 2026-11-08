"""Verify slot-6 R_01 dynamic scene/render entry."""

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
        default=ROOT / "analysis/live-slot6-r01-render-entry-observation.json",
    )
    parser.add_argument(
        "--evidence", type=Path,
        default=ROOT / "analysis/live-startup-20261108-022342",
    )
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis/live-slot6-r01-render-entry-validation.json",
    )
    args = parser.parse_args()
    observation = json.loads(args.observation.read_text(encoding="utf-8"))
    rows = payloads(args.evidence)
    counts = observation.get("counts") or {}
    samples = observation.get("samples") or []
    start = next((
        index for index, row in enumerate(samples) if row.get("name") == "4298b6"
    ), None)
    prefix = (
        [row.get("name") for row in samples[start:start + len(PREFIX)]]
        if start is not None else []
    )
    modes = sorted({
        row.get("runtimeMode") for row in samples
        if row.get("runtimeMode") is not None
    })
    r01_open = next((
        row for row in rows if row.get("event") == "file-open"
        and str(row.get("path", "")).upper().endswith("R_01.EEX")
    ), None)
    resources = {
        (row.get("container"), row.get("index"))
        for row in rows if row.get("event") == "resource-entry"
    }
    expected_resources = {
        ("MMAP.E5", 79), ("PMAP.E5", 39),
        ("PMAPOBJ.E5", 306), ("PMAPOBJ.E5", 307),
        ("MMAP.E5", 114), ("PMAP.E5", 9),
        ("PMAPOBJ.E5", 254), ("PMAPOBJ.E5", 255),
        ("PMAPOBJ.E5", 238), ("PMAPOBJ.E5", 239),
        ("PMAPOBJ.E5", 264), ("PMAPOBJ.E5", 265),
    }
    resource_checks = {
        f"{container}:{index}": (container, index) in resources
        for container, index in sorted(expected_resources)
    }
    count_checks = {
        "4298b6": counts.get("4298b6") == 1,
        "429908": counts.get("429908") == 1,
        "4299bd": counts.get("4299bd", 0) >= 15,
        "429733": counts.get("429733", 0) >= 14,
        "427f8e": counts.get("427f8e", 0) >= 21,
        "427ff2": counts.get("427ff2", 0) >= 21,
        "427a94": counts.get("427a94", 0) >= 21,
    }
    result = {
        "scope": "live slot-6 R_01 dynamic scene/render entry",
        "observation": args.observation.resolve().relative_to(ROOT).as_posix(),
        "evidence": args.evidence.resolve().relative_to(ROOT).as_posix(),
        "counts": counts,
        "countChecks": count_checks,
        "prefix": prefix,
        "prefixPassed": prefix == PREFIX,
        "runtimeModes": modes,
        "runtimeModesPassed": 0 in modes and 1 in modes and 2 in modes,
        "r01Open": r01_open,
        "resourceChecks": resource_checks,
        "passed": (
            all(count_checks.values())
            and prefix == PREFIX
            and 0 in modes and 1 in modes and 2 in modes
            and r01_open is not None
            and all(resource_checks.values())
        ),
    }
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(
        "live slot-6 R_01 render entry:",
        "passed" if result["passed"] else "FAILED",
    )
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
