"""Verify slot-3 R_45 mode-4 to mode-2 dynamic render entry."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
MODE2_PREFIX = [
    "4298b6", "40b913", "4281b3", "428160", "427f8e",
    "427ff2", "427a94", "429908", "4299bd", "427f8e",
]


def payloads(path: Path) -> list[dict]:
    rows: list[dict] = []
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
        default=ROOT / "analysis/live-slot3-r45-render-entry-observation.json",
    )
    parser.add_argument(
        "--evidence", type=Path,
        default=ROOT / "analysis/live-startup-20261108-021015",
    )
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis/live-slot3-r45-render-entry-validation.json",
    )
    args = parser.parse_args()
    observation = json.loads(args.observation.read_text(encoding="utf-8"))
    rows = payloads(args.evidence)
    counts = observation.get("counts") or {}
    samples = observation.get("samples") or []
    start = next((
        index for index, row in enumerate(samples)
        if row.get("name") == "4298b6"
    ), None)
    actual_prefix = (
        [row.get("name") for row in samples[start:start + len(MODE2_PREFIX)]]
        if start is not None else []
    )
    runtime_modes = sorted({
        row.get("runtimeMode") for row in samples
        if row.get("runtimeMode") is not None
    })
    r45_open = next((
        row for row in rows
        if row.get("event") == "file-open"
        and str(row.get("path", "")).upper().endswith("R_45.EEX")
    ), None)
    resources = {
        (row.get("container"), row.get("index"))
        for row in rows if row.get("event") == "resource-entry"
    }
    expected_resources = {
        ("MMAP.E5", 93), ("PMAP.E5", 53),
        ("PMAPOBJ.E5", 30), ("PMAPOBJ.E5", 31),
        ("PMAPOBJ.E5", 40), ("PMAPOBJ.E5", 41),
        ("PMAPOBJ.E5", 38), ("PMAPOBJ.E5", 39),
        ("PMAPOBJ.E5", 50), ("PMAPOBJ.E5", 51),
    }
    resource_checks = {
        f"{container}:{index}": {
            "passed": (container, index) in resources,
            "present": (container, index) in resources,
        }
        for container, index in sorted(expected_resources)
    }
    count_checks = {
        "4298b6": counts.get("4298b6") == 1,
        "429908": counts.get("429908") == 1,
        "4299bd": counts.get("4299bd", 0) >= 1,
        "429733": counts.get("429733", 0) >= 1,
        "4182a4": counts.get("4182a4", 0) >= 1,
        "427f8e": counts.get("427f8e", 0) >= 24,
        "427ff2": counts.get("427ff2", 0) >= 24,
        "427a94": counts.get("427a94", 0) >= 24,
    }
    result = {
        "scope": "live slot-3 R_45 mode-1 story to mode-2 render entry",
        "observation": args.observation.resolve().relative_to(ROOT).as_posix(),
        "evidence": args.evidence.resolve().relative_to(ROOT).as_posix(),
        "counts": counts,
        "countChecks": count_checks,
        "expectedPrefix": MODE2_PREFIX,
        "actualPrefix": actual_prefix,
        "prefixPassed": actual_prefix == MODE2_PREFIX,
        "runtimeModes": runtime_modes,
        "runtimeModesPassed": 1 in runtime_modes and 2 in runtime_modes,
        "r45Open": r45_open,
        "resourceChecks": resource_checks,
        "passed": (
            all(count_checks.values())
            and actual_prefix == MODE2_PREFIX
            and 1 in runtime_modes and 2 in runtime_modes
            and r45_open is not None
            and all(row["passed"] for row in resource_checks.values())
        ),
    }
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(
        "live slot-3 R_45 render entry:",
        "passed" if result["passed"] else "FAILED",
    )
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
