"""Verify R_36 branch 1/1 completion and story-queue restart."""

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
    parser.add_argument(
        "--observation", type=Path,
        default=ROOT / "analysis/live-r36-branch1-continuation-observation.json",
    )
    parser.add_argument(
        "--evidence", type=Path,
        default=ROOT / "analysis/live-startup-20261108-004831",
    )
    parser.add_argument(
        "--script", type=Path,
        default=ROOT / "public/assets/native-extracted/runtime-game/R_36.eex",
    )
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis/live-r36-branch1-continuation-validation.json",
    )
    args = parser.parse_args()

    observation = json.loads(args.observation.read_text(encoding="utf-8"))
    rows = payloads(args.evidence)
    script = args.script.read_bytes()
    body_event = next((
        row for row in rows
        if row.get("event") == "story-eex-opcode"
        and row.get("opcode") == 20
        and row.get("cursorDelta") == 5015
    ), None)
    body_index = rows.index(body_event) if body_event is not None else None
    waits = rows[body_index + 1:] if body_index is not None else []
    wait_returns = [
        row for row in waits
        if row.get("event") == "native-story-wait-return"
    ]
    final_wait = wait_returns[-1] if wait_returns else None
    resume_event = next((
        row for row in waits
        if final_wait is not None
        and row.get("event") == "story-eex-opcode"
        and row.get("opcode") == 0
        and row.get("cursorDelta") == 5101
        and row.get("observedAt", 0) >= final_wait.get("observedAt", 0)
    ), None)
    resume_index = rows.index(resume_event) if resume_event is not None else None
    restart_event = next((
        row for row in rows[resume_index + 1:] if resume_index is not None
        if row.get("event") == "story-eex-opcode"
        and row.get("opcode") == 2
        and row.get("cursorDelta") == 4884
    ), None)
    restart_index = rows.index(restart_event) if restart_event is not None else None
    latch_event = next((
        row for row in rows[restart_index + 1:] if restart_index is not None
        if row.get("event") == "story-eex-opcode"
        and row.get("opcode") == 7
        and row.get("cursorDelta") == 4897
    ), None)
    script_checks = {
        "body5015": {"actual": script[5015], "expected": 20},
        "continuation5101": {"actual": script[5101], "expected": 0},
        "restart4884": {"actual": script[4884], "expected": 2},
        "latch4897": {"actual": script[4897], "expected": 7},
    }
    for check in script_checks.values():
        check["passed"] = check["actual"] == check["expected"]
    force_events = observation.get("forceEvents") or []
    scene_objects = (
        (observation.get("clickResult") or {}).get("sceneState") or {}
    ).get("objects") or []
    selected_object = next(
        (row for row in scene_objects if row.get("identity") == 0x1014), None
    )
    selected_index = (
        selected_object.get("index") if selected_object is not None else None
    )
    controller_passed = (
        (observation.get("counts") or {}).get("4181dd") == 1
        and (observation.get("selectedQueueResult") or {}).get("index")
        == selected_index
        and any(
            row.get("kind") == "scene-controller-selected-index"
            and row.get("selected") == selected_index
            for row in force_events
        )
    )
    result = {
        "scope": "live R_36 branch 1/1 post-dialogue continuation and queue restart",
        "observation": args.observation.resolve().relative_to(ROOT).as_posix(),
        "evidence": args.evidence.resolve().relative_to(ROOT).as_posix(),
        "controllerCounts": {"4181dd": (observation.get("counts") or {}).get("4181dd", 0)},
        "controllerPassed": controller_passed,
        "selectedObject": selected_object,
        "bodyEvent": body_event,
        "waitEnterCount": sum(
            row.get("event") == "native-story-wait-enter" for row in waits
        ),
        "waitReturnCount": len(wait_returns),
        "finalWaitReturn": final_wait,
        "resumeEvent": resume_event,
        "restartEvent": restart_event,
        "latchEvent": latch_event,
        "scriptChecks": script_checks,
        "passed": (
            controller_passed
            and body_event is not None
            and len(wait_returns) > 0
            and resume_event is not None
            and restart_event is not None
            and latch_event is not None
            and all(check["passed"] for check in script_checks.values())
        ),
    }
    args.output.write_text(
        json.dumps(result, indent=2) + "\n", encoding="utf-8"
    )
    print(
        "live R_36 branch 1/1 continuation:",
        "passed" if result["passed"] else "FAILED",
    )
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
