"""Verify the direct native call graph for the scene effect renderer."""

from __future__ import annotations

import hashlib
import json
import re
from collections import Counter
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
PSEUDOCODE = ROOT / "analysis" / "native-main" / "pseudocode"
OUTPUT = ROOT / "analysis" / "native-effect-render-entry-validation.json"


def dynamic_trace() -> dict[str, object]:
    candidates = sorted(
        (ROOT / "analysis").glob("live-startup-*/events.jsonl"),
        key=lambda path: path.stat().st_mtime,
        reverse=True,
    )
    for path in candidates:
        events: list[dict[str, object]] = []
        hook_installed = False
        load_snapshot: dict[str, object] | None = None
        for line in path.read_text(encoding="utf-8").splitlines():
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                continue
            payload = row.get("payload", row)
            event = payload.get("event") if isinstance(payload, dict) else None
            if event == "native-effect-render-hooks-installed":
                hook_installed = True
            if (
                event == "complete-load-snapshot"
                and isinstance(payload, dict)
                and isinstance(payload.get("runtime"), dict)
                and payload["runtime"].get("mode") == 3
            ):
                load_snapshot = payload
            if isinstance(payload, dict):
                events.append(payload)
        if not hook_installed or load_snapshot is None:
            continue
        labels = Counter(
            str(payload.get("label"))
            for payload in events
            if payload.get("event") == "native-effect-render-enter"
        )
        runtime = load_snapshot.get("runtime", {})
        load_result = load_snapshot.get("result", {})
        return {
            "evidence": str(path.relative_to(ROOT)).replace("\\", "/"),
            "hookInstalled": True,
            "completeLoadSnapshot": True,
            "loadedRuntime": runtime,
            "loadedSnapshotResult": load_result,
            "hitCounts": dict(sorted(labels.items())),
            "totalHits": sum(labels.values()),
            "sampledSeconds": 45,
        }
    return {
        "evidence": None,
        "hookInstalled": False,
        "completeLoadSnapshot": False,
        "hitCounts": {},
        "totalHits": 0,
    }


def dynamic_story_trace() -> dict[str, object]:
    candidates = sorted(
        (ROOT / "analysis").glob("live-startup-*/events.jsonl"),
        key=lambda path: path.stat().st_mtime,
        reverse=True,
    )
    for path in candidates:
        events: list[dict[str, object]] = []
        hook_installed = False
        load_runtime: dict[str, object] | None = None
        effect_draw_backtraces: list[list[str]] = []
        render_chains: list[dict[str, list[str]]] = []
        story_eex_opcodes = 0
        previous_render_label: str | None = None
        previous_render_backtrace: list[str] = []
        for line in path.read_text(encoding="utf-8").splitlines():
            try:
                row = json.loads(line)
            except json.JSONDecodeError:
                continue
            payload = row.get("payload", row)
            if not isinstance(payload, dict):
                continue
            if payload.get("event") == "native-effect-render-hooks-installed":
                hook_installed = True
            if (
                payload.get("event") == "complete-load-runtime"
                and payload.get("slot") == 2
            ):
                load_runtime = payload
            if payload.get("event") == "story-eex-opcode":
                story_eex_opcodes += 1
            if (
                payload.get("event") == "native-effect-render-enter"
                and payload.get("label") == "effect-draw"
            ):
                backtrace = [
                    str(value) for value in payload.get("backtrace", [])
                ]
                effect_draw_backtraces.append(backtrace)
                if (
                    previous_render_label == "scene-draw"
                    and "0x427ff2" in previous_render_backtrace
                    and len(backtrace) >= 3
                    and len(previous_render_backtrace) >= 1
                    and backtrace[2] == previous_render_backtrace[0]
                ):
                    render_chains.append({
                        "sceneDrawBacktrace": previous_render_backtrace,
                        "effectDrawBacktrace": backtrace,
                    })
            if payload.get("event") == "native-effect-render-enter":
                previous_render_label = str(payload.get("label"))
                previous_render_backtrace = [
                    str(value) for value in payload.get("backtrace", [])
                ]
            events.append(payload)
        if not hook_installed or not effect_draw_backtraces:
            continue
        labels = Counter(
            str(payload.get("label"))
            for payload in events
            if payload.get("event") == "native-effect-render-enter"
        )
        if not labels:
            continue
        render_chain = render_chains[0] if render_chains else {}
        return {
            "evidence": str(path.relative_to(ROOT)).replace("\\", "/"),
            "hookInstalled": True,
            "completeLoadRuntime": load_runtime is not None,
            "loadedRuntime": (
                load_runtime.get("result", {}) if load_runtime is not None else {}
            ),
            "hitCounts": dict(sorted(labels.items())),
            "totalHits": sum(labels.values()),
            "storyEexOpcodes": story_eex_opcodes,
            "firstEffectDrawBacktrace": effect_draw_backtraces[0],
            "sceneToEffectRenderChain": render_chain,
        }
    return {
        "evidence": None,
        "hookInstalled": False,
        "completeLoadRuntime": False,
        "loadedRuntime": {},
        "hitCounts": {},
        "totalHits": 0,
        "storyEexOpcodes": 0,
        "firstEffectDrawBacktrace": [],
        "sceneToEffectRenderChain": {},
    }


def callers(address: str) -> list[dict[str, int | str]]:
    function = f"FUN_{address}"
    pattern = re.compile(rf"{re.escape(function)}\s*\(")
    rows: list[dict[str, int | str]] = []
    for source in sorted(PSEUDOCODE.glob("*.c")):
        if source.stem == address:
            continue
        for line_number, line in enumerate(
            source.read_text(encoding="utf-8").splitlines(), 1
        ):
            if pattern.search(line):
                rows.append({"file": source.name, "line": line_number})
    return rows


def main() -> None:
    graph = {
        "0x427A94": callers("00427a94"),
        "0x427FF2": callers("00427ff2"),
        "0x428160": callers("00428160"),
        "0x429908": callers("00429908"),
    }
    expected = {
        "0x427A94": [{"file": "00427ff2.c", "line": 41}],
        "0x427FF2": [
            {"file": "00428160.c", "line": 15},
            {"file": "00429908.c", "line": 23},
        ],
        "0x428160": [{"file": "004281b3.c", "line": 7}],
        "0x429908": [{"file": "004298b6.c", "line": 14}],
    }
    dynamic = dynamic_trace()
    story_dynamic = dynamic_story_trace()
    runtime = dynamic.get("loadedRuntime") or {}
    load_result = dynamic.get("loadedSnapshotResult") or {}
    dynamic_passed = (
        dynamic["hookInstalled"]
        and dynamic["completeLoadSnapshot"]
        and runtime.get("mode") == 3
        and runtime.get("map") == 0
        and load_result.get("width") == 20
        and load_result.get("height") == 20
        and dynamic["totalHits"] == 0
    )
    story_chain = story_dynamic.get("sceneToEffectRenderChain") or {}
    scene_draw_backtrace = story_chain.get("sceneDrawBacktrace", [])
    effect_draw_backtrace = story_chain.get("effectDrawBacktrace", [])
    story_passed = (
        story_dynamic["hookInstalled"]
        and story_dynamic["hitCounts"].get("scene-loop", 0) > 0
        and story_dynamic["hitCounts"].get("scene-draw", 0) > 0
        and story_dynamic["hitCounts"].get("effect-draw", 0) > 0
        and any(value.lower() == "0x427ff2" for value in scene_draw_backtrace)
        and any(value.lower() == "0x427a94" for value in effect_draw_backtrace)
    )
    passed = graph == expected and dynamic_passed and story_passed
    executable = (
        ROOT.parent / "sanguozhi" / "analysis" / "runtime-game" / "Ekd5.exe"
    )
    result = {
        "scope": "static direct call graph plus slot-0 battle and slot-2 campaign dynamic traces for native scene effect rendering",
        "limitation": (
            "The static scan proves the direct-call boundary. The dynamic trace "
            "covers a successful slot-0 battle load for 45 seconds and a "
            "60-second new-game story trace through the full scene chain; "
            "later scenarios and other story state variants still require "
            "their own traces."
        ),
        "executable": str(executable),
        "executableSha256": (
            hashlib.sha256(executable.read_bytes()).hexdigest()
            if executable.is_file()
            else None
        ),
        "graph": graph,
        "expected": expected,
        "dynamicBattleTrace": dynamic,
        "dynamicStoryTrace": story_dynamic,
        "classification": (
            "story scene renderer: 0x427A94 <- 0x427FF2 <- "
            "0x428160/0x429908; no hit during a successful slot-0 battle "
            "load, and observed scene-loop/scene-draw/effect-draw hits on "
            "the new-game story path"
        ),
        "passed": passed,
    }
    OUTPUT.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(f"native effect render boundary: {'passed' if passed else 'FAILED'}")
    if not passed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
