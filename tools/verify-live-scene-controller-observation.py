"""Validate the live slot-2 scene-controller/render entry chain."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
EXPECTED_PREFIX = [
    "4298b6", "40b913", "4281b3", "428160", "427f8e",
    "427ff2", "427a94", "429908", "4299bd", "427f8e",
]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--input", type=Path,
        default=ROOT / "analysis/live-r36-branch2thread-observation.json",
    )
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis/live-scene-controller-validation.json",
    )
    args = parser.parse_args()
    document = json.loads(args.input.read_text(encoding="utf-8"))
    counts = document.get("counts") or {}
    samples = document.get("samples") or []
    required = {
        "40b913": 1, "4298b6": 1, "429908": 1, "4299bd": 1,
        "429733": 1, "4182a4": 1, "427f8e": 1, "427ff2": 1,
        "427a94": 1, "428160": 1, "4281b3": 1,
    }
    count_checks = {
        name: {"actual": counts.get(name, 0), "minimum": minimum,
               "passed": counts.get(name, 0) >= minimum}
        for name, minimum in required.items()
    }
    prefix = [row.get("name") for row in samples[:len(EXPECTED_PREFIX)]]
    prefix_passed = prefix == EXPECTED_PREFIX
    runtime_modes = sorted({
        row.get("runtimeMode") for row in samples
        if row.get("runtimeMode") is not None
    })
    runtime_passed = runtime_modes == [2]
    backtrace = (document.get("firstBacktraces") or {}).get("429733") or []
    backtrace_passed = backtrace[:2] == ["0x29998", "0x29733"]
    loop_passed = (
        counts.get("4299bd", 0) == counts.get("427f8e", 0)
        == counts.get("427ff2", 0) == counts.get("427a94", 0)
    )
    result = {
        "scope": "live slot-2 native scene-controller and render entry",
        "input": str(args.input.relative_to(ROOT)).replace("\\", "/"),
        "counts": count_checks,
        "expectedPrefix": EXPECTED_PREFIX,
        "actualPrefix": prefix,
        "prefixPassed": prefix_passed,
        "runtimeModes": runtime_modes,
        "runtimePassed": runtime_passed,
        "corrected429733Backtrace": backtrace[:4],
        "backtracePassed": backtrace_passed,
        "loopCountsPassed": loop_passed,
        "passed": (
            all(row["passed"] for row in count_checks.values())
            and prefix_passed and runtime_passed and backtrace_passed
            and loop_passed
        ),
    }
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print("live scene-controller:", "passed" if result["passed"] else "FAILED")
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
