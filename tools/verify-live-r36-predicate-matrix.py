"""Validate live opcode-45 predicate results for all R_36 branch values."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
BRANCHES = {
    "1/1": (20, "live-startup-20261107-231558"),
    "1/2": (19, "live-startup-20261107-232609"),
    "1/3": (6, "live-startup-20261107-232703"),
    "1/4": (15, "live-startup-20261107-232756"),
    "1/5": (1, "live-startup-20261107-232850"),
    "1/6": (12, "live-startup-20261107-232943"),
    "1/7": (23, "live-startup-20261107-233037"),
}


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
        "--baseline", type=Path,
        default=ROOT / "analysis/live-startup-20261107-231317",
    )
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis/live-r36-predicate-matrix-validation.json",
    )
    args = parser.parse_args()
    baseline = payloads(args.baseline)
    rows = []
    for branch, (value, directory) in BRANCHES.items():
        evidence = payloads(ROOT / "analysis" / directory)
        before = next((
            row for row in baseline
            if row.get("event") == "story-opcode45"
            and row.get("expected") == value
            and row.get("row1Value") == 0xFFFFFFFF
        ), None) if branch == "1/1" else None
        before_result = next((
            row for row in baseline
            if row.get("event") == "story-opcode45-result"
            and before is not None
            and row.get("observedAt", 0) >= before.get("observedAt", 0)
        ), None) if branch == "1/1" else None
        matching = next((
            row for row in evidence
            if row.get("event") == "story-opcode45"
            and row.get("expected") == value
            and row.get("row1Value") == value
            and row.get("commonFlags") == 0xF820
        ), None)
        result = next((
            row for row in evidence
            if row.get("event") == "story-opcode45-result"
            and matching is not None
            and row.get("observedAt", 0) >= matching.get("observedAt", 0)
        ), None)
        body = next((
            row for row in evidence
            if row.get("event") == "story-eex-opcode"
            and row.get("opcode") == 20
            and result is not None
            and row.get("observedAt", 0) >= result.get("observedAt", 0)
        ), None)
        rows.append({
            "branch": branch,
            "value": value,
            "evidence": directory,
            "beforePredicate": before,
            "beforeResult": before_result,
            "matchingPredicate": matching,
            "matchingResult": result,
            "bodyEntry": body if branch == "1/1" else None,
        })
    predicate_passed = all(
        row["matchingPredicate"] is not None
        and row["matchingResult"] is not None
        and row["matchingResult"].get("result") == 1
        for row in rows
    )
    baseline_passed = all(
        row["beforePredicate"] is not None
        and row["beforeResult"] is not None
        and row["beforeResult"].get("result") == 0
        for row in rows if row["branch"] == "1/1"
    )
    branch1_body = rows[0]["bodyEntry"] is not None
    output = {
        "scope": "live opcode-45 predicates and captured branch-body entries",
        "rows": rows,
        "predicatePassed": predicate_passed,
        "baselinePassed": baseline_passed,
        "branchBodyCaptured": {"1/1": branch1_body},
        "remaining": (
            "The branch 1/1 body is captured. Rows 1/2-1/7 prove predicate "
            "matches but do not capture their bodies because 0x4180C1 active "
            "branch selection was not invoked by the controlled row writer."
        ),
        "passed": predicate_passed and baseline_passed and branch1_body,
    }
    args.output.write_text(json.dumps(output, indent=2) + "\n", encoding="utf-8")
    print(
        "live R_36 predicate matrix:",
        "passed" if output["passed"] else "FAILED",
    )
    if not output["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
