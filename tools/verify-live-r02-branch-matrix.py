"""Verify the live R_02 segment-3 branches 2 through 6."""

from __future__ import annotations

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
CASES = (
    ("analysis/live-r02-branch2-generic-validation.json", 2, 5674),
    ("analysis/live-r02-branch3-validation.json", 3, 5879),
    ("analysis/live-r02-branch4-validation.json", 4, 5978),
    ("analysis/live-r02-branch5-validation.json", 5, 6065),
    ("analysis/live-r02-branch6-validation.json", 6, 6196),
)


def main() -> None:
    rows = []
    for relative, branch, body_offset in CASES:
        path = ROOT / relative
        report = json.loads(path.read_text(encoding="utf-8"))
        rows.append({
            "branch": branch,
            "bodyOffset": body_offset,
            "report": relative,
            "reportedBodyOffset": report.get("bodyOffset"),
            "passed": (
                report.get("passed") is True
                and report.get("branch") == branch
                and report.get("bodyOffset") == body_offset
            ),
        })
    result = {
        "scope": "live R_02 segment-3 branches 2/2 through 6/6",
        "cases": rows,
        "passedCount": sum(row["passed"] for row in rows),
        "total": len(rows),
        "passed": all(row["passed"] for row in rows),
    }
    output = ROOT / "analysis/live-r02-segment3-branch-matrix-validation.json"
    output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(
        f"live R_02 segment-3 branches 2-6: "
        f"{result['passedCount']}/{result['total']} "
        f"{'passed' if result['passed'] else 'FAILED'}"
    )
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
