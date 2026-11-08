"""Verify the complete live R_01 story render chain and S_01 entry."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
STORY_CONTAINERS = {"MMAP.E5", "PMAP.E5", "PMPALET.E5"}


def payloads(path: Path) -> list[tuple[int, dict]]:
    rows = []
    with path.open(encoding="utf-8") as stream:
        for line_number, line in enumerate(stream, 1):
            try:
                item = json.loads(line)
            except json.JSONDecodeError:
                continue
            payload = item.get("payload", item)
            if isinstance(payload, dict):
                rows.append((line_number, payload))
    return rows


def scene_groups(rows: list[tuple[int, dict]]) -> list[dict]:
    groups = []
    current = None
    for line_number, row in rows:
        event = row.get("event")
        if event == "eex-handler" and row.get("opcode") == 39:
            current = {
                "line": line_number,
                "observedAt": row.get("observedAt"),
                "resources": [],
            }
            groups.append(current)
        elif event == "resource-entry" and current is not None:
            container = row.get("container")
            if container in STORY_CONTAINERS:
                current["resources"].append(
                    f"{container}:{row.get('index')}"
                )
    return groups


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--evidence", type=Path,
        default=ROOT / "analysis/live-startup-20261108-225817",
    )
    parser.add_argument(
        "--audit", type=Path,
        default=ROOT / "analysis/eex-scene-render-entry-audit.json",
    )
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis/live-r01-long-render-chain-validation.json",
    )
    args = parser.parse_args()
    rows = payloads(args.evidence / "events.jsonl")
    audit = json.loads(args.audit.read_text(encoding="utf-8"))
    story_entries = [
        row for row in audit["rows"] if row.get("file") == "R_01.eex"
    ]
    groups = scene_groups(rows)
    story_groups = groups[:len(story_entries)]
    final_entry = groups[len(story_entries)] if len(groups) > len(story_entries) else None

    seen_maps = set()
    scene_checks = []
    for expected, group in zip(story_entries, story_groups):
        resources = set(group["resources"])
        resource_index = int(expected["resourceIndex"])
        mode = int(expected["mode"])
        raw_value = int(expected["value"])
        checks = {
            "palette": f"PMPALET.E5:{resource_index}" in resources,
            "map": f"MMAP.E5:{resource_index}" in resources
            if resource_index not in seen_maps
            else True,
            "pmap": f"PMAP.E5:{raw_value}" in resources
            if mode == 2 else True,
        }
        seen_maps.add(resource_index)
        scene_checks.append({
            "offset": expected["offset"],
            "segment": expected["segment"],
            "branch": expected["branch"],
            "mode": mode,
            "value": raw_value,
            "resourceIndex": resource_index,
            "resources": group["resources"],
            "checks": checks,
            "passed": all(checks.values()),
        })

    files = {
        Path(str(row.get("path", ""))).name.upper()
        for _, row in rows if row.get("event") == "file-open"
    }
    resources = {
        f"{row.get('container')}:{row.get('index')}"
        for _, row in rows if row.get("event") == "resource-entry"
    }
    final_checks = {
        "opcode39Count": len(groups) == len(story_entries) + 1,
        "storySceneCount": len(story_groups) == len(story_entries),
        "storyScenes": all(row["passed"] for row in scene_checks),
        "finalSceneHasNoStoryResources": final_entry is not None
        and not final_entry["resources"],
        "r01Open": "R_01.EEX" in files,
        "s01Open": "S_01.EEX" in files,
        "s01Terrain": "HM01.E5" in files,
        "s01Palette": "SPALET.E5:1" in resources,
        "s01Logo": "LOGO.E5:4" in resources,
        "s01HexzMap": "HEXZMAP.E5:1" in resources,
    }
    result = {
        "scope": "complete live R_01 story render chain and S_01 entry",
        "evidence": args.evidence.resolve().relative_to(ROOT).as_posix(),
        "audit": args.audit.resolve().relative_to(ROOT).as_posix(),
        "opcode39Groups": [
            {"line": group["line"], "resources": group["resources"]}
            for group in groups
        ],
        "sceneChecks": scene_checks,
        "finalChecks": final_checks,
        "passed": all(final_checks.values()),
    }
    args.output.write_text(
        json.dumps(result, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(
        "live R_01 long render chain:",
        "passed" if result["passed"] else "FAILED",
    )
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
