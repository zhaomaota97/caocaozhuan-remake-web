"""Verify slot-9 R_02 dynamic scene/render entry from a live native process."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
EXPECTED_PREFIX = [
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
        default=ROOT / "analysis/live-slot9-render-entry-early-observation.json",
    )
    parser.add_argument(
        "--evidence", type=Path,
        default=ROOT / "analysis/live-startup-20261108-010153",
    )
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis/live-slot9-render-entry-validation.json",
    )
    args = parser.parse_args()

    observation = json.loads(args.observation.read_text(encoding="utf-8"))
    rows = payloads(args.evidence)
    counts = observation.get("counts") or {}
    minimums = {
        "4298b6": 1, "40b913": 1, "4281b3": 1, "428160": 1,
        "429908": 1, "4299bd": 20, "429733": 20, "4182a4": 20,
        "427f8e": 21, "427ff2": 21, "427a94": 21,
    }
    count_checks = {
        name: {
            "actual": counts.get(name, 0),
            "minimum": minimum,
            "passed": counts.get(name, 0) >= minimum,
        }
        for name, minimum in minimums.items()
    }
    samples = observation.get("samples") or []
    prefix = [row.get("name") for row in samples[:len(EXPECTED_PREFIX)]]
    runtime_modes = sorted({
        row.get("runtimeMode") for row in samples
        if row.get("runtimeMode") is not None
    })
    load_complete = next((
        row for row in rows
        if row.get("event") == "action"
        and row.get("name") == "complete-load-rpc"
        and row.get("slot") == 9
    ), None)
    r02_open = next((
        row for row in rows
        if row.get("event") == "file-open"
        and str(row.get("path", "")).upper().endswith("R_02.EEX")
    ), None)
    resources = {
        (row.get("container"), row.get("index"))
        for row in rows if row.get("event") == "resource-entry"
    }
    expected_resources = {
        ("PMAP.E5", 21), ("MMAP.E5", 61), ("PMPALET.E5", 61),
        ("PMAPOBJ.E5", 0), ("PMAPOBJ.E5", 1),
    }
    resource_checks = {
        f"{container}:{index}": {
            "present": (container, index) in resources,
            "passed": (container, index) in resources,
        }
        for container, index in sorted(expected_resources)
    }
    result = {
        "scope": "live slot-9 R_02 mode-2 scene-controller and render entry",
        "observation": args.observation.resolve().relative_to(ROOT).as_posix(),
        "evidence": args.evidence.resolve().relative_to(ROOT).as_posix(),
        "counts": count_checks,
        "expectedPrefix": EXPECTED_PREFIX,
        "actualPrefix": prefix,
        "prefixPassed": prefix == EXPECTED_PREFIX,
        "runtimeModes": runtime_modes,
        "runtimePassed": runtime_modes == [2],
        "loadComplete": load_complete,
        "loadCompletePassed": load_complete is not None,
        "r02Open": r02_open,
        "r02OpenPassed": r02_open is not None,
        "resources": resource_checks,
        "passed": (
            all(row["passed"] for row in count_checks.values())
            and prefix == EXPECTED_PREFIX
            and runtime_modes == [2]
            and load_complete is not None
            and r02_open is not None
            and all(row["passed"] for row in resource_checks.values())
        ),
    }
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(
        "live slot-9 R_02 render entry:",
        "passed" if result["passed"] else "FAILED",
    )
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
