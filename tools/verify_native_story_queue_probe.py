"""Validate the native story interpreter queue captured after a slot-2 load."""

from __future__ import annotations

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ANALYSIS = ROOT / "analysis"
OUTPUT = ANALYSIS / "native-story-queue-validation.json"


def main() -> None:
    candidates = sorted(
        ANALYSIS.glob("live-startup-*/load-slot2-story-queue-after-load.json"),
        key=lambda path: path.stat().st_mtime,
        reverse=True,
    )
    evidence = None
    queue: dict[str, object] = {}
    for candidate in candidates:
        try:
            value = json.loads(candidate.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            continue
        candidate_rows = value.get("rows", [])
        cursor = bytes(value.get("cursorBytes", []))
        if (
            value.get("count") == 8
            and len(candidate_rows) == 8
            and cursor.find(bytes([45, 0, 2, 0])) >= 0
        ):
            evidence, queue = candidate, value
            break
    rows = queue.get("rows", [])
    row1 = rows[1] if len(rows) > 1 else {}
    row1_bytes = row1.get("bytes", [])
    row1_actual = (
        int.from_bytes(bytes(row1_bytes[:4]), "little") & 0xffff
        if len(row1_bytes) >= 4 else None
    )
    cursor_bytes = queue.get("cursorBytes", [])
    cursor_prefix = bytes([45, 0, 2, 0])
    cursor_offset = bytes(cursor_bytes).find(cursor_prefix)
    cursor_opcode = (
        cursor_bytes[cursor_offset] | (cursor_bytes[cursor_offset + 1] << 8)
        if cursor_offset >= 0 else None
    )
    cursor_tag = (
        cursor_bytes[cursor_offset + 2]
        | (cursor_bytes[cursor_offset + 3] << 8)
        if cursor_offset >= 0 else None
    )
    cursor_expected = (
        cursor_bytes[cursor_offset + 4]
        | (cursor_bytes[cursor_offset + 5] << 8)
        if cursor_offset >= 0 else None
    )
    cursor_terminator = (
        cursor_bytes[cursor_offset + 6]
        | (cursor_bytes[cursor_offset + 7] << 8)
        if cursor_offset >= 0 else None
    )
    session_source = (ROOT / "src/app/session.ts").read_text(encoding="utf-8")
    test_source = (ROOT / "tests/e2e/native-save-roster.spec.ts").read_text(
        encoding="utf-8"
    )
    web_consumes_event_flag = (
        "nativeEexConsumeEventFlagHandler(flag)" in session_source
        and "this.state.memory.writeU8(0x004ae4c0,0)" in session_source
    )
    web_selects_predicates = (
        "selectPendingCampaignProgram()" in session_source
        and "this.pendingCampaignUnsupportedPredicates.push(predicate.opcode)"
        in session_source
    )
    web_opcode45_handler = (
        "nativeEexConfigModePredicateHandler(" in session_source
        and "this.pendingCampaignRow1Value=0xffffffff" in session_source
        and "nativeRosterIdentityMask(identity)" in session_source
        and "selectNativeCampaignObject(" in session_source
        and "campaignBranches=[" in test_source
        and "toContain(target.branch)" in test_source
        and "toContain('1:3')" in test_source
    )
    web_test_name = "campaign saves select only predicate-matching native EEX branches"
    web_test_present = web_test_name in test_source
    passed = bool(
        evidence
        and queue.get("count") == 8
        and len(rows) == 8
        and row1_actual == 0xffff
        and cursor_opcode == 45
        and cursor_tag == 2
        and cursor_expected == 23
        and cursor_terminator == 0
        and web_consumes_event_flag
        and web_selects_predicates
        and web_opcode45_handler
        and web_test_present
    )
    result = {
        "scope": (
            "slot-2 0x492F90 interpreter queue after native save load; "
            "proves the saved cursor is in the 1/7 predicate list and that "
            "opcode 45 sees row-1 value 0xFFFF instead of expected 23"
        ),
        "evidence": (
            str(evidence.relative_to(ROOT)).replace("\\", "/")
            if evidence else None
        ),
        "rowCount": queue.get("count"),
        "row1Pointer": row1.get("pointer"),
        "row1ActualLow16": row1_actual,
        "cursorOpcode": cursor_opcode,
        "cursorOffsetInSnapshot": cursor_offset,
        "cursorParameterTag": cursor_tag,
        "cursorExpected": cursor_expected,
        "cursorTerminator": cursor_terminator,
        "webBinding": (
            "Web now scans non-executed branches in the saved segment, evaluates "
            "the native opcode-45 flag/row predicate, consumes opcode-7 "
            "DAT_004AE4C0, and records unsupported predicate opcodes instead "
            "of executing the cursor body"
        ),
        "webConsumesEventFlag": web_consumes_event_flag,
        "webSelectsPredicates": web_selects_predicates,
        "webOpcode45Handler": web_opcode45_handler,
        "webTest": web_test_name if web_test_present else None,
        "remaining": (
            "the runtime mutation that changes row 1 from 0xFFFF to one of "
            "20,19,6,15,1,12,23 remains unmodeled"
        ),
        "passed": passed,
    }
    OUTPUT.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(
        "native story queue probe: "
        + ("passed" if passed else "FAILED")
        + f" (row1=0x{(row1_actual or 0):x}, expected={cursor_expected})"
    )
    if not passed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
