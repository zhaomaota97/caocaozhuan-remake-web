"""Verify the captured campaign sortie continuation after a story save load."""

from __future__ import annotations

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ANALYSIS = ROOT / "analysis"
OUTPUT = ANALYSIS / "native-story-continuation-validation.json"


def load(path: Path) -> list[dict[str, object]]:
    rows: list[dict[str, object]] = []
    for line in path.read_text(encoding="utf-8").splitlines():
        try:
            row = json.loads(line)
        except json.JSONDecodeError:
            continue
        payload = row.get("payload", row)
        if isinstance(payload, dict):
            rows.append(payload)
    return rows


def main() -> None:
    candidates = sorted(
        ANALYSIS.glob("live-startup-*/events.jsonl"),
        key=lambda path: path.stat().st_mtime,
        reverse=True,
    )
    evidence: Path | None = None
    rows: list[dict[str, object]] = []
    for path in candidates:
        text = path.read_text(encoding="utf-8")
        if "选择武将" not in text or "native-button-BM_CLICK" not in text:
            continue
        if not (path.parent / "window-65-2.png").exists():
            continue
        candidate_rows = load(path)
        if not any(
            row.get("event") == "action"
            and row.get("name") == "confirm-loaded-party"
            and isinstance(row.get("queued"), list)
            and bool(row["queued"])
            and all(row["queued"])
            for row in candidate_rows
        ):
            continue
        if any(
            row.get("event") == "complete-load-runtime"
            and isinstance(row.get("result"), dict)
            and row["result"].get("mode") == 2
            for row in candidate_rows
        ):
            evidence, rows = path, candidate_rows
            break

    sortie_actions = [
        row for row in rows
        if row.get("event") == "action"
        and row.get("name") == "advance-story"
        and row.get("dispatch") == "native-button-BM_CLICK"
        and isinstance(row.get("nativeButton"), int)
        and row["nativeButton"] > 0
    ]
    party_windows = [
        row for row in rows
        if row.get("event") == "windows"
        and any(
            isinstance(window, dict) and window.get("title") == "选择武将"
            for window in row.get("windows", [])
        )
    ]
    party_window = None
    if party_windows:
        party_window = next(
            window for window in party_windows[-1]["windows"]
            if window.get("title") == "选择武将"
        )
    confirm_actions = [
        row for row in rows
        if row.get("event") == "action"
        and row.get("name") == "confirm-loaded-party"
        and isinstance(row.get("queued"), list)
        and bool(row["queued"])
        and all(row["queued"])
    ]

    audio_lines: list[str] = []
    if evidence is not None:
        audio_path = evidence.parent / "audio-mute.log"
        if audio_path.exists():
            audio_lines = audio_path.read_text(encoding="utf-8").splitlines()
    audio_muted = any("matched=1" in line for line in audio_lines)
    session_source = (ROOT / "src/app/session.ts").read_text(encoding="utf-8")
    canvas_source = (ROOT / "src/host/battleCanvas.ts").read_text(encoding="utf-8")
    test_source = (ROOT / "tests/e2e/native-save-roster.spec.ts").read_text(
        encoding="utf-8"
    )
    web_floating_visible = "floating:[true,true,true,true]" in test_source
    web_hides_name_tooltip = (
        "this.renderer.hideNativeNameTooltip()" in session_source
        and "nativeHideNameTooltip(this.nameTooltipState" in canvas_source
    )
    web_branch0_dialogue = (
        "dialogue:{speaker:'曹操',unitId:0,text:'出兵！'}" in test_source
    )
    after_confirm_frame = (
        evidence.parent / "window-65-2.png" if evidence is not None else None
    )

    passed = bool(
        evidence
        and sortie_actions
        and party_window
        and party_window.get("class_name") == "#32770"
        and party_window.get("rect") == [460, 208, 1065, 692]
        and confirm_actions
        and audio_muted
        and web_floating_visible
        and web_hides_name_tooltip
        and web_branch0_dialogue
        and after_confirm_frame is not None
        and after_confirm_frame.exists()
    )
    result = {
        "scope": (
            "mode-2 save load, native resource-297 sortie button dispatch, "
            "and the resulting native party-selection window"
        ),
        "evidence": (
            str(evidence.relative_to(ROOT)).replace("\\", "/")
            if evidence is not None else None
        ),
        "sortieActions": sortie_actions[:3],
        "partyWindow": party_window,
        "partyConfirmActions": confirm_actions,
        "audioMuteEvidence": audio_lines,
        "nativeAfterConfirmFrame": (
            str(after_confirm_frame.relative_to(ROOT)).replace("\\", "/")
            if after_confirm_frame is not None else None
        ),
        "webBinding": {
            "test": "tests/e2e/native-save-roster.spec.ts",
            "control": "resource 297 floating window index 3",
            "nativeFunction": "0x41856A",
            "sortieTail": "0x41973C case 3 hides DAT_004B7508 NamePut, not resource 297",
            "floatingWindowsStayVisible": web_floating_visible,
            "hidesNameTooltip": web_hides_name_tooltip,
            "branch0Dialogue": web_branch0_dialogue,
        },
        "remaining": (
            "opcode-45 story branch row mutation, subsequent battle entry, "
            "and later EEX mutations"
        ),
        "passed": passed,
    }
    OUTPUT.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(
        "native story continuation: "
        + ("passed" if passed else "FAILED")
        + f" ({len(sortie_actions)} sortie clicks)"
    )
    if not passed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
