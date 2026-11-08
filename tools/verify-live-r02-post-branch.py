"""Verify R_02 segment-3 body completion and common story-queue restart."""

from __future__ import annotations

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
CASES = (
    (1, 5610, 5647, "analysis/live-startup-20261108-012415"),
    (2, 5674, 5852, "analysis/live-startup-20261108-013932"),
    (3, 5879, 5951, "analysis/live-startup-20261108-014430"),
    (4, 5978, 6038, "analysis/live-startup-20261108-014806"),
    (5, 6065, 6169, "analysis/live-startup-20261108-015124"),
    (6, 6196, 6394, "analysis/live-startup-20261108-015444"),
)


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


def verify_case(branch: int, body: int, end: int, evidence: str) -> dict:
    path = ROOT / evidence
    rows = payloads(path)
    body_event = next((
        row for row in rows
        if row.get("event") == "story-eex-opcode"
        and row.get("opcode") == 20
        and row.get("cursorDelta") == body
    ), None)
    body_index = rows.index(body_event) if body_event is not None else None
    tail = rows[body_index + 1:] if body_index is not None else []
    end_event = next((
        row for row in tail
        if row.get("event") == "story-eex-opcode"
        and row.get("opcode") == 0
        and row.get("cursorDelta") == end
    ), None)
    end_index = rows.index(end_event) if end_event is not None else None
    restart_event = next((
        row for row in rows[end_index + 1:] if end_index is not None
        if row.get("event") == "story-eex-opcode"
        and row.get("opcode") == 2
        and row.get("cursorDelta") == 5479
    ), None)
    restart_index = rows.index(restart_event) if restart_event is not None else None
    latch_event = next((
        row for row in rows[restart_index + 1:] if restart_index is not None
        if row.get("event") == "story-eex-opcode"
        and row.get("opcode") == 7
        and row.get("cursorDelta") == 5492
    ), None)
    return {
        "branch": branch,
        "evidence": evidence,
        "bodyEvent": body_event,
        "endEvent": end_event,
        "restartEvent": restart_event,
        "latchEvent": latch_event,
        "passed": all((
            body_event, end_event, restart_event, latch_event,
        )),
    }


def main() -> None:
    cases = [verify_case(branch, body, end, evidence)
             for branch, body, end, evidence in CASES]
    result = {
        "scope": "live R_02 segment-3 post-branch completion and restart",
        "cases": cases,
        "passedCount": sum(row["passed"] for row in cases),
        "total": len(cases),
        "passed": all(row["passed"] for row in cases),
    }
    output = ROOT / "analysis/live-r02-post-branch-validation.json"
    output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(
        f"live R_02 post-branch restart: "
        f"{result['passedCount']}/{result['total']} "
        f"{'passed' if result['passed'] else 'FAILED'}"
    )
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
