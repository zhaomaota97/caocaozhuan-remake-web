"""Verify live selected-object R_36 branch 1/2 entry.

The selected-object scene controller must pass the active identity through the
native opcode-45 predicate path and then execute the matching branch body. A
predicate-only observation is insufficient: require the body's opcode and EEX
offset to follow the successful row comparison.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
EXPECTED_FALSE_PREDICATES = (20, 6, 15, 1, 12, 23)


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


def result_after(rows: list[dict], predicate: dict | None) -> dict | None:
    if predicate is None:
        return None
    start = rows.index(predicate) + 1
    return next((
        row for row in rows[start:]
        if row.get("event") == "story-opcode45-result"
    ), None)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--observation", type=Path,
        default=ROOT / "analysis/live-r36-branch2selected5-observation.json",
    )
    parser.add_argument(
        "--evidence", type=Path,
        default=ROOT / "analysis/live-startup-20261108-000540",
    )
    parser.add_argument(
        "--script", type=Path,
        default=ROOT / "public/assets/native-extracted/runtime-game/R_36.eex",
    )
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis/live-r36-selected-branch-entry-validation.json",
    )
    args = parser.parse_args()

    observation = json.loads(args.observation.read_text(encoding="utf-8"))
    rows = payloads(args.evidence)
    script = args.script.read_bytes()

    counts = observation.get("counts") or {}
    scene_objects = (
        (observation.get("clickResult") or {}).get("sceneState") or {}
    ).get("objects") or []
    selected_object = next(
        (row for row in scene_objects if row.get("index") == 6), None
    )
    force_events = observation.get("forceEvents") or []
    selected_queue = observation.get("selectedQueueResult") or {}

    selected_predicate = next((
        row for row in rows
        if row.get("event") == "story-opcode45"
        and row.get("expected") == 19
        and row.get("row1Value") == 19
        and row.get("commonFlags") == 0xF820
    ), None)
    selected_candidate = result_after(rows, selected_predicate)
    selected_result = (
        selected_candidate
        if selected_candidate is not None
        and selected_candidate.get("result") == 1
        else None
    )
    false_predicates = []
    for expected in EXPECTED_FALSE_PREDICATES:
        predicate = next((
            row for row in rows
            if row.get("event") == "story-opcode45"
            and row.get("expected") == expected
            and row.get("row1Value") == 19
            and row.get("commonFlags") == 0xF820
        ), None)
        result_candidate = result_after(rows, predicate)
        result = (
            result_candidate
            if result_candidate is not None
            and result_candidate.get("result") == 0
            else None
        )
        false_predicates.append({
            "expected": expected,
            "predicate": predicate,
            "result": result,
            "passed": predicate is not None and result is not None,
        })
    branch_entry = next((
        row for row in rows
        if row.get("event") == "story-eex-opcode"
        and row.get("opcode") == 20
        and row.get("cursorDelta") == 5128
        and selected_result is not None
        and row.get("observedAt", 0) > selected_result.get("observedAt", 0)
    ), None)

    # Static bytes pin the successful comparison and its branch body. At 5118
    # opcode 45 compares the selected object's row-1 value (19); at 5128 the
    # entered branch body starts with opcode 20.
    script_checks = {
        "predicateOpcode": {
            "actual": script[5118] if len(script) > 5118 else None,
            "expected": 45,
        },
        "predicateValue": {
            "actual": int.from_bytes(script[5122:5124], "little")
            if len(script) >= 5124 else None,
            "expected": 19,
        },
        "bodyOpcode": {
            "actual": script[5128] if len(script) > 5128 else None,
            "expected": 20,
        },
    }
    for check in script_checks.values():
        check["passed"] = check["actual"] == check["expected"]

    object_passed = (
        selected_object is not None
        and selected_object.get("identity") == 0x1013
    )
    controller_passed = (
        selected_queue.get("index") == 6
        and any(
            row.get("kind") == "scene-controller-selected-index"
            and row.get("selected") == 6
            for row in force_events
        )
        and counts.get("4181dd") == 1
    )
    result = {
        "scope": (
            "live selected-object scene-controller R_36 branch 1/2 "
            "predicate and body entry"
        ),
        "observation": args.observation.relative_to(ROOT).as_posix(),
        "evidence": args.evidence.relative_to(ROOT).as_posix(),
        "selectedObject": selected_object,
        "selectedObjectPassed": object_passed,
        "selectedQueue": selected_queue,
        "controllerCounts": {"4181dd": counts.get("4181dd", 0)},
        "controllerPassed": controller_passed,
        "selectedPredicate": selected_predicate,
        "selectedResult": selected_result,
        "falsePredicates": false_predicates,
        "branchEntry": branch_entry,
        "scriptChecks": script_checks,
        "passed": (
            object_passed
            and controller_passed
            and selected_predicate is not None
            and selected_result is not None
            and all(row["passed"] for row in false_predicates)
            and branch_entry is not None
            and all(check["passed"] for check in script_checks.values())
        ),
    }
    args.output.write_text(
        json.dumps(result, indent=2) + "\n", encoding="utf-8"
    )
    print(
        "live selected-object R_36 branch 1/2:",
        "passed" if result["passed"] else "FAILED",
    )
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
