"""Verify one live R_02 segment-3 branch body entry."""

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
    parser.add_argument("--predicate-offset", type=int, required=True)
    parser.add_argument("--predicate-value", type=int, required=True)
    parser.add_argument("--body-offset", type=int, required=True)
    parser.add_argument("--observation", type=Path, required=True)
    parser.add_argument("--evidence", type=Path, required=True)
    parser.add_argument(
        "--script", type=Path,
        default=ROOT / "public/assets/native-extracted/runtime-game/R_02.EEX",
    )
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()

    observation = json.loads(args.observation.read_text(encoding="utf-8"))
    rows = payloads(args.evidence)
    script = args.script.read_bytes()
    row_writer = next((
        row for row in observation.get("forceEvents") or []
        if row.get("kind") == "story-row-writer"
        and row.get("identity") == args.identity
        and row.get("storyOffset") == 5587
    ), None)
    predicate_event = next((
        row for row in rows
        if row.get("event") == "story-eex-opcode"
        and row.get("opcode") == 45
        and row.get("cursorDelta") == args.predicate_offset
    ), None)
    body_event = next((
        row for row in rows
        if row.get("event") == "story-eex-opcode"
        and row.get("opcode") == 20
        and row.get("cursorDelta") == args.body_offset
        and predicate_event is not None
        and row.get("observedAt", 0) >= predicate_event.get("observedAt", 0)
    ), None)
    script_checks = {
        "predicateOpcode": {
            "actual": script[args.predicate_offset], "expected": 45,
        },
        "predicateValue": {
            "actual": int.from_bytes(
                script[args.predicate_offset + 4:args.predicate_offset + 6],
                "little",
            ),
            "expected": args.predicate_value,
        },
        "bodyOpcode": {
            "actual": script[args.body_offset], "expected": 20,
        },
    }
    for check in script_checks.values():
        check["passed"] = check["actual"] == check["expected"]
    result = {
        "scope": f"live R_02 segment-3 branch {args.branch} body entry",
        "branch": args.branch,
        "identity": args.identity,
        "predicateOffset": args.predicate_offset,
        "predicateValue": args.predicate_value,
        "bodyOffset": args.body_offset,
        "observation": args.observation.resolve().relative_to(ROOT).as_posix(),
        "evidence": args.evidence.resolve().relative_to(ROOT).as_posix(),
        "rowWriter": row_writer,
        "predicateEvent": predicate_event,
        "bodyEvent": body_event,
        "scriptChecks": script_checks,
        "passed": (
            row_writer is not None
            and row_writer.get("row1Before") == 0xFFFFFFFF
            and row_writer.get("row1After") == args.identity
            and predicate_event is not None
            and body_event is not None
            and all(check["passed"] for check in script_checks.values())
        ),
    }
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(
        f"live R_02 segment-3 branch {args.branch}:",
        "passed" if result["passed"] else "FAILED",
    )
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
