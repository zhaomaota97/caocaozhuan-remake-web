"""Verify the live selected-object R_36 branch matrix."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
CASES = (
    {
        "branch": 2, "identity": "0x1013", "index": 6,
        "predicate_offset": 5118, "body_offset": 5128,
        "predicate_value": 19, "body_opcode": 20,
        "observation": "analysis/live-r36-branch2selected5-observation.json",
        "evidence": "analysis/live-startup-20261108-000540",
    },
    {
        "branch": 3, "identity": "0x1006", "index": 6,
        "predicate_offset": 5199, "body_offset": 5209,
        "predicate_value": 6, "body_opcode": 20,
        "observation": "analysis/live-r36-branch3-selected-observation.json",
        "evidence": "analysis/live-startup-20261108-003423",
    },
    {
        "branch": 4, "identity": "0x100F", "index": 6,
        "predicate_offset": 5280, "body_offset": 5290,
        "predicate_value": 15, "body_opcode": 20,
        "observation": "analysis/live-r36-branch4-selected-observation.json",
        "evidence": "analysis/live-startup-20261108-003748",
    },
    {
        "branch": 5, "identity": "0x1001", "index": 6,
        "predicate_offset": 5349, "body_offset": 5359,
        "predicate_value": 1, "body_opcode": 1,
        "observation": "analysis/live-r36-branch5-selected-observation.json",
        "evidence": "analysis/live-startup-20261108-004015",
    },
    {
        "branch": 6, "identity": "0x100C", "index": 6,
        "predicate_offset": 5482, "body_offset": 5492,
        "predicate_value": 12, "body_opcode": 1,
        "observation": "analysis/live-r36-branch6-selected-observation.json",
        "evidence": "analysis/live-startup-20261108-004228",
    },
    {
        "branch": 7, "identity": "0x1017", "index": 6,
        "predicate_offset": 5700, "body_offset": 5710,
        "predicate_value": 23, "body_opcode": 20,
        "observation": "analysis/live-r36-branch7-selected-observation.json",
        "evidence": "analysis/live-startup-20261108-004440",
    },
)


def main() -> None:
    results = []
    for case in CASES:
        output = ROOT / f"analysis/live-r36-branch{case['branch']}-selected-validation.json"
        command = [
            sys.executable,
            str(ROOT / "tools/verify-live-r36-object-branch.py"),
            "--branch", str(case["branch"]),
            "--identity", case["identity"],
            "--index", str(case["index"]),
            "--predicate-offset", str(case["predicate_offset"]),
            "--body-offset", str(case["body_offset"]),
            "--predicate-value", str(case["predicate_value"]),
            "--body-opcode", str(case["body_opcode"]),
            "--observation", str(ROOT / case["observation"]),
            "--evidence", str(ROOT / case["evidence"]),
            "--output", str(output),
        ]
        completed = subprocess.run(command, cwd=ROOT, capture_output=True, text=True)
        report = json.loads(output.read_text(encoding="utf-8")) if output.exists() else None
        results.append({
            **case,
            "output": output.relative_to(ROOT).as_posix(),
            "exitCode": completed.returncode,
            "stdout": completed.stdout.strip(),
            "stderr": completed.stderr.strip(),
            "passed": completed.returncode == 0
            and report is not None and report.get("passed") is True,
        })
    summary = {
        "scope": "live selected-object R_36 branches 1/2 through 1/7",
        "cases": results,
        "passedCount": sum(row["passed"] for row in results),
        "total": len(results),
        "passed": all(row["passed"] for row in results),
    }
    output = ROOT / "analysis/live-r36-object-branch-matrix-validation.json"
    output.write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
    print(
        f"live selected-object R_36 branches: "
        f"{summary['passedCount']}/{summary['total']} "
        f"{'passed' if summary['passed'] else 'FAILED'}"
    )
    if not summary["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
