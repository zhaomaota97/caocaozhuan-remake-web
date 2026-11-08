"""Verify the live opcode-45 branch transition captured for R_36 1/1."""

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
        "--evidence", type=Path,
        default=ROOT / "analysis/live-startup-20261107-231558",
    )
    parser.add_argument(
        "--before-evidence", type=Path,
        default=ROOT / "analysis/live-startup-20261107-231317",
    )
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis/live-r36-branch-selection-validation.json",
    )
    args = parser.parse_args()
    rows = payloads(args.evidence)
    before_rows = payloads(args.before_evidence)
    predicates = [
        row for row in rows if row.get("event") == "story-opcode45"
    ]
    before = next((
        row for row in before_rows
        if row.get("event") == "story-opcode45"
        if row.get("expected") == 20
        and row.get("row1Value") == 0xFFFFFFFF
        and row.get("commonFlags") == 0xF800
    ), None)
    after = next((
        row for row in predicates
        if row.get("expected") == 20
        and row.get("row1Value") == 20
        and row.get("commonFlags") == 0xF820
    ), None)
    results = [row for row in rows if row.get("event") == "story-opcode45-result"]
    selected_result = next((
        row for row in results
        if row.get("result") == 1
        and after is not None
        and row.get("observedAt") >= after.get("observedAt", 0)
    ), None)
    branch_entry = next((
        row for row in rows
        if row.get("event") == "story-eex-opcode"
        and row.get("opcode") == 20
        and row.get("cursorDelta") == 5015
        and selected_result is not None
        and row.get("observedAt") >= selected_result.get("observedAt", 0)
    ), None)
    result = {
        "scope": "live native opcode-45 predicate and R_36 branch 1/1 entry",
        "evidence": str(args.evidence.relative_to(ROOT)).replace("\\", "/"),
        "beforeEvidence": str(
            args.before_evidence.relative_to(ROOT)
        ).replace("\\", "/"),
        "before": before,
        "after": after,
        "selectedResult": selected_result,
        "branchEntry": branch_entry,
        "passed": all((before, after, selected_result, branch_entry)),
    }
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print("live R_36 branch 1/1:", "passed" if result["passed"] else "FAILED")
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
