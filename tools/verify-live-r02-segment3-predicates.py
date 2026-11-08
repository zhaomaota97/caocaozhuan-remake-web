"""Verify the live R_02 segment-3 opcode-45 predicate matrix."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
EXPECTED_FALSE = (6, 5, 12, 10, 11)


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


def result_after(rows: list[dict], predicate: dict) -> dict | None:
    start = rows.index(predicate) + 1
    return next((
        row for row in rows[start:]
        if row.get("event") == "story-opcode45-result"
    ), None)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--evidence", type=Path,
        default=ROOT / "analysis/live-startup-20261108-012415",
    )
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis/live-r02-segment3-predicate-validation.json",
    )
    parser.add_argument(
        "--script", type=Path,
        default=ROOT / "public/assets/native-extracted/runtime-game/R_02.EEX",
    )
    args = parser.parse_args()
    rows = payloads(args.evidence)
    script = args.script.read_bytes()
    selected_predicate = next((
        row for row in rows
        if row.get("event") == "story-opcode45"
        and row.get("expected") == 1
        and row.get("row1Value") == 1
        and row.get("commonFlags") == 0xF820
    ), None)
    selected_result = (
        result_after(rows, selected_predicate)
        if selected_predicate is not None else None
    )
    false_rows = []
    for expected in EXPECTED_FALSE:
        predicate = next((
            row for row in rows
            if row.get("event") == "story-opcode45"
            and row.get("expected") == expected
            and row.get("row1Value") == 1
            and row.get("commonFlags") == 0xF820
        ), None)
        result = result_after(rows, predicate) if predicate is not None else None
        false_rows.append({
            "expected": expected,
            "predicate": predicate,
            "result": result,
            "passed": (
                predicate is not None
                and result is not None
                and result.get("result") == 0
            ),
        })
    body_entered = any(
        row.get("event") == "story-eex-opcode"
        and row.get("cursorDelta") == 5610
        and row.get("opcode") == 20
        for row in rows
    )
    script_checks = {
        "predicate5600": {"actual": script[5600], "expected": 45},
        "predicateValue": {
            "actual": int.from_bytes(script[5604:5606], "little"),
            "expected": 1,
        },
        "body5610": {"actual": script[5610], "expected": 20},
    }
    for check in script_checks.values():
        check["passed"] = check["actual"] == check["expected"]
    result = {
        "scope": "live R_02 segment-3 opcode-45 predicates and branch 1/1 body",
        "evidence": args.evidence.resolve().relative_to(ROOT).as_posix(),
        "selectedPredicate": selected_predicate,
        "selectedResult": selected_result,
        "falsePredicates": false_rows,
        "branchBodyEntered": body_entered,
        "scriptChecks": script_checks,
        "boundary": (
            "Row1=1 selects predicate 1/1; bodies 1/2-1/6 reject. The native "
            "interpreter executes the byte-exact branch body at 5610."
        ),
        "passed": (
            selected_predicate is not None
            and selected_result is not None
            and selected_result.get("result") == 1
            and all(row["passed"] for row in false_rows)
            and body_entered
            and all(check["passed"] for check in script_checks.values())
        ),
    }
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(
        "live R_02 segment-3 predicate and body:",
        "passed" if result["passed"] else "FAILED",
    )
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
