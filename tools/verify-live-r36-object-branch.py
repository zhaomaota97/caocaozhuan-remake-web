"""Verify selected-object R_36 predicate and branch-body entry."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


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
    parser.add_argument("--branch", type=int, required=True)
    parser.add_argument("--identity", type=lambda value:int(value, 0), required=True)
    parser.add_argument("--index", type=int, required=True)
    parser.add_argument("--predicate-offset", type=int, required=True)
    parser.add_argument("--body-offset", type=int, required=True)
    parser.add_argument("--predicate-value", type=int, required=True)
    parser.add_argument("--body-opcode", type=int, default=20)
    parser.add_argument("--observation", type=Path, required=True)
    parser.add_argument("--evidence", type=Path, required=True)
    parser.add_argument(
        "--script", type=Path,
        default=ROOT / "public/assets/native-extracted/runtime-game/R_36.eex",
    )
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()

    observation = json.loads(args.observation.read_text(encoding="utf-8"))
    rows = payloads(args.evidence)
    script = args.script.read_bytes()
    counts = observation.get("counts") or {}
    override = observation.get("overrideResult") or {}
    selected_queue = observation.get("selectedQueueResult") or {}
    scene_objects = (
        (observation.get("clickResult") or {}).get("sceneState") or {}
    ).get("objects") or []
    scene_object = next(
        (row for row in scene_objects if row.get("index") == args.index), None
    )

    predicate_event = next((
        row for row in rows
        if row.get("event") == "story-eex-opcode"
        and row.get("opcode") == 45
        and row.get("cursorDelta") == args.predicate_offset
    ), None)
    separator_event = next((
        row for row in rows
        if row.get("event") == "story-eex-opcode"
        and row.get("opcode") == 0
        and row.get("cursorDelta") == args.predicate_offset + 6
        and predicate_event is not None
        and row.get("observedAt", 0) >= predicate_event.get("observedAt", 0)
    ), None)
    body_event = next((
        row for row in rows
        if row.get("event") == "story-eex-opcode"
        and row.get("opcode") == args.body_opcode
        and row.get("cursorDelta") == args.body_offset
        and separator_event is not None
        and row.get("observedAt", 0) >= separator_event.get("observedAt", 0)
    ), None)

    script_checks = {
        "predicateOpcode": {
            "actual": script[args.predicate_offset]
            if len(script) > args.predicate_offset else None,
            "expected": 45,
        },
        "predicateValue": {
            "actual": int.from_bytes(
                script[args.predicate_offset + 4:args.predicate_offset + 6],
                "little",
            ) if len(script) >= args.predicate_offset + 6 else None,
            "expected": args.predicate_value,
        },
        "bodyOpcode": {
            "actual": script[args.body_offset]
            if len(script) > args.body_offset else None,
            "expected": args.body_opcode,
        },
    }
    for check in script_checks.values():
        check["passed"] = check["actual"] == check["expected"]

    identity_passed = (
        override.get("identityAfter") == args.identity
        if override else scene_object is not None
        and scene_object.get("identity") == args.identity
    )
    controller_passed = (
        identity_passed
        and selected_queue.get("index") == args.index
        and counts.get("4181dd") == 1
    )
    result = {
        "scope": (
            f"live selected-object R_36 branch 1/{args.branch} "
            "predicate and body entry"
        ),
        "branch": args.branch,
        "identity": args.identity,
        "index": args.index,
        "predicateOffset": args.predicate_offset,
        "predicateValue": args.predicate_value,
        "bodyOffset": args.body_offset,
        "bodyOpcode": args.body_opcode,
        "observation": args.observation.resolve().relative_to(ROOT).as_posix(),
        "evidence": args.evidence.resolve().relative_to(ROOT).as_posix(),
        "override": override,
        "sceneObject": scene_object,
        "selectedQueue": selected_queue,
        "controllerCounts": {"4181dd": counts.get("4181dd", 0)},
        "controllerPassed": controller_passed,
        "predicateEvent": predicate_event,
        "separatorEvent": separator_event,
        "bodyEvent": body_event,
        "scriptChecks": script_checks,
        "passed": (
            controller_passed
            and predicate_event is not None
            and separator_event is not None
            and body_event is not None
            and all(check["passed"] for check in script_checks.values())
        ),
    }
    args.output.write_text(
        json.dumps(result, indent=2) + "\n", encoding="utf-8"
    )
    print(
        f"live selected-object R_36 branch 1/{args.branch}:",
        "passed" if result["passed"] else "FAILED",
    )
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
