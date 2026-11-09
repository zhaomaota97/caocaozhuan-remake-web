"""Audit which observed native actor actions have full-color fixtures."""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data/scenarios/native-action-trace-coverage.json"
FIXTURES = ROOT / "tests/fixtures/native-natural-action-colors/manifest.json"
TERRAIN_FIXTURES = (
    ROOT / "tests/fixtures/native-terrain-clipped-actions/manifest.json"
)


SOURCE_FIXTURES = (
    ROOT / 'analysis/live-startup-20261103-002733/native-unit-action-source-matches-v2.json',
    ROOT / 'analysis/live-startup-20261103-002952/native-unit-action-source-matches.json',
)


def rows(path: Path, needle: str | None = None):
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        if needle is not None and needle not in line:
            continue
        try:
            value = json.loads(line)
        except json.JSONDecodeError:
            continue
        yield value.get("payload", value)


def actor_slot(capture: Path, unit_id: int) -> int | None:
    path = capture / "snapshot-actor-records.bin"
    if not path.exists():
        return None
    data = path.read_bytes()
    for slot in range(0x73):
        offset = slot * 0x24
        if offset + 2 <= len(data) and (
            data[offset] | (data[offset + 1] << 8)
        ) == unit_id:
            return slot
    return None


def action_event_paths() -> list[Path]:
    rg = shutil.which("rg")
    if rg:
        result = subprocess.run(
            [
                rg, "--no-ignore", "-l", "unit-action-animation",
                str(ROOT / "analysis"),
                "--glob", "events.jsonl",
            ],
            check=False, capture_output=True, text=True,
        )
        return [Path(line) for line in result.stdout.splitlines() if line]
    return [
        path for path in (ROOT / "analysis").glob("*/events.jsonl")
        if "unit-action-animation" in path.read_text(
            encoding="utf-8", errors="replace"
        )
    ]


def occurrence_reason(capture: Path, unit_id: int, action: int) -> dict[str, object]:
    events = list(rows(capture / "events.jsonl"))
    traces = [
        row for row in events
        if row.get("event") == "native-surface-trace"
        and row.get("name") == "unit-action-animation"
    ]
    trace_index = next(
        index for index, row in enumerate(traces)
        if int(row.get("unitId", -1)) == unit_id
        and (int(row.get("actionType", -1)) & 0xff) == action
    )
    trace = traces[trace_index]
    start = float(trace.get("observedAt", 0))
    end = (
        float(traces[trace_index + 1].get("observedAt", 0))
        if trace_index + 1 < len(traces) else start + 10
    )
    captures = [
        row for row in events
        if row.get("event") == "native-unit-action-capture"
        and str(row.get("capture", "")).startswith(
            f"native-unit-action-{unit_id}-{action}-"
        )
    ]
    slot = actor_slot(capture, unit_id)
    draws = [
        row for row in events
        if row.get("event") == "native-unit-action-frame"
        and (slot is None or int(row.get("slot", -1)) == slot)
        and start <= float(row.get("observedAt", 0)) <= end
        and (row.get("backtrace") or [None])[0] != "0x3ec16"
    ]
    last_capture = max(
        (float(row.get("observedAt", 0)) for row in captures), default=None
    )
    first_draw = min(
        (float(row.get("observedAt", 0)) for row in draws), default=None
    )
    if last_capture is not None and first_draw is not None and first_draw > last_capture:
        reason = "draw-after-capture-window"
    elif not draws:
        reason = "no-action-draw"
    elif not captures:
        reason = "no-capture-window"
    else:
        reason = "draw-within-capture-but-no-unique-atlas-match"
    return {
        "capture": capture.relative_to(ROOT).as_posix(),
        "slot": slot, "traceObservedAt": start,
        "lastCaptureObservedAt": last_capture,
        "firstDrawObservedAt": first_draw,
        "reason": reason,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    fixtures = json.loads(FIXTURES.read_text(encoding="utf-8"))["fixtures"]
    terrain_fixtures = json.loads(
        TERRAIN_FIXTURES.read_text(encoding="utf-8")
    )["fixtures"]
    terrain_pairs = {
        (int(row["unitId"]), int(row["action"])) for row in terrain_fixtures
    }
    source_pairs = set()
    for path in SOURCE_FIXTURES:
        report = json.loads(path.read_text(encoding='utf-8'))
        for row in report['actions']:
            if any(
                match.get('kind') == 'Unit_spc'
                and match.get('surfaceOffset') == 0x4000
                for match in row['matches']
            ):
                source_pairs.add((int(row['unitId']), int(row['action'])))
    covered = {
        (int(row["unitId"]), int(row["action"])) for row in fixtures
    } | terrain_pairs | source_pairs
    observations: dict[tuple[int, int], list[Path]] = defaultdict(list)
    trace_count = 0
    for path in sorted(action_event_paths()):
        for row in rows(path, "unit-action-animation"):
            if (
                row.get("event") != "native-surface-trace"
                or row.get("name") != "unit-action-animation"
            ):
                continue
            trace_count += 1
            unit_id = int(row.get("unitId", -1))
            action = int(row.get("actionType", -1)) & 0xff
            if unit_id != 101 and action != 0:
                observations[(unit_id, action)].append(path.parent)
    missing = []
    for pair, captures in sorted(observations.items()):
        if pair in covered:
            continue
        unique_captures = list(dict.fromkeys(captures))
        occurrences = [
            occurrence_reason(capture, pair[0], pair[1])
            for capture in unique_captures
        ]
        missing.append({
            "unitId": pair[0], "action": pair[1],
            "occurrences": occurrences,
        })
    result = {
        "traces": trace_count,
        "observedPairs": len(observations),
        "coveredPairs": len(set(observations) & covered),
        "missingPairs": len(missing),
        "terrainClippedPairs": len(terrain_pairs),
        "missing": missing,
    }
    if trace_count == 0:
        raise SystemExit(
            "Native action trace coverage found no captured "
            "'unit-action-animation' records; refusing a zero-sample pass"
        )
    encoded = json.dumps(result, indent=2) + "\n"
    if args.check:
        if not OUTPUT.exists() or OUTPUT.read_text(encoding="utf-8") != encoded:
            raise SystemExit("Native action trace coverage is stale")
        print(
            f"Native action traces: {trace_count} traces / "
            f"{len(observations)} pairs / {len(missing)} missing"
        )
        return
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(encoded, encoding="utf-8")
    print(encoded)


if __name__ == "__main__":
    main()
