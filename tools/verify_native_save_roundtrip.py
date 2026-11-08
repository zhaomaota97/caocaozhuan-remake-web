"""Verify the isolated native UI save-then-load round trip."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SAVE = ROOT / "analysis/live-startup-20261028-045551"
DEFAULT_LOAD = ROOT / "analysis/live-startup-20261028-045756"
DEFAULT_OUTPUT = ROOT / "analysis/native-save-ui-roundtrip-validation.json"
NON_PERSISTENT = {"runtime-config", "story-object"}
EXPECTED_SAVED = {
    "Sv08d.e5s": "b286db01bfee86d143d42d5fa278d58f71cd92c32ec3d94ce116de907bf05f0b",
    "Sv08s.e5s": "3afe034a361a80b5302b8c68a2be4f4b6d266b26ccfd7187f1b302f6fcaff9e5",
    "Sv08e.e5s": "88f8ee2901b444fe207f70c4d10b463f66d8e36be7a81c7790d5640f58a81cf2",
}


def rows(path: Path) -> list[dict[str, object]]:
    output: list[dict[str, object]] = []
    for line in (path / "events.jsonl").read_text(encoding="utf-8").splitlines():
        try:
            row = json.loads(line)
        except json.JSONDecodeError:
            continue
        payload = row.get("payload", row)
        if isinstance(payload, dict):
            output.append(payload)
    return output


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--save-evidence", type=Path, default=DEFAULT_SAVE)
    parser.add_argument("--load-evidence", type=Path, default=DEFAULT_LOAD)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()

    save_rows = rows(args.save_evidence)
    load_rows = rows(args.load_evidence)
    save_call = [
        row for row in save_rows
        if row.get("event") == "native-save-handler-enter"
        and row.get("param") == 8
    ]
    save_confirm = [
        row for row in save_rows
        if row.get("event") == "confirm-wrapper-enter"
        and "No. 9" in str(row.get("text", ""))
    ]
    accepted = [
        row for row in save_rows
        if row.get("event") == "confirm-wrapper-return"
        and row.get("accepted") is True
    ]
    load_action = [
        row for row in load_rows
        if row.get("event") == "action"
        and row.get("name") == "complete-load-rpc"
        and row.get("slot") == 8
    ]
    load_runtime = [
        row for row in load_rows
        if row.get("event") == "complete-load-runtime"
        and row.get("slot") == 8
    ]

    saved_dir = args.load_evidence / "native-ui-roundtrip-saved-slot8"
    saved_files = {}
    hashes_match = True
    for name, expected in EXPECTED_SAVED.items():
        path = saved_dir / name
        actual = digest(path) if path.exists() else None
        hashes_match = hashes_match and actual == expected
        saved_files[name] = {
            "size": path.stat().st_size if path.exists() else None,
            "sha256": actual,
            "expectedSha256": expected,
            "match": actual == expected,
        }

    comparisons = {}
    exact_kinds: list[str] = []
    mismatch_kinds: list[str] = []
    for first in sorted(args.save_evidence.glob("load-slot1-snapshot-*.bin")):
        kind = first.name[len("load-slot1-snapshot-"):-4]
        second = args.load_evidence / f"load-slot8-snapshot-{kind}.bin"
        if not second.exists():
            comparisons[kind] = {"match": False, "missing": str(second)}
            mismatch_kinds.append(kind)
            continue
        first_bytes, second_bytes = first.read_bytes(), second.read_bytes()
        differences = [
            index for index, (left, right) in enumerate(zip(first_bytes, second_bytes))
            if left != right
        ]
        if len(first_bytes) != len(second_bytes):
            differences.extend(range(min(len(first_bytes), len(second_bytes)),
                                      max(len(first_bytes), len(second_bytes))))
        match = not differences
        if match:
            exact_kinds.append(kind)
        else:
            mismatch_kinds.append(kind)
        comparisons[kind] = {
            "match": match,
            "firstSize": len(first_bytes),
            "secondSize": len(second_bytes),
            "differenceCount": len(differences),
            "differenceOffsets": differences[:64],
            "nonPersistent": kind in NON_PERSISTENT,
        }

    persistent_mismatches = [
        kind for kind in mismatch_kinds if kind not in NON_PERSISTENT
    ]
    result = {
        "scope": "native UI slot-1 save to slot-8 then native UI reload in a fresh process",
        "saveEvidence": str(args.save_evidence.relative_to(ROOT)).replace("\\", "/"),
        "loadEvidence": str(args.load_evidence.relative_to(ROOT)).replace("\\", "/"),
        "save": {
            "handlerCalls": save_call,
            "slotNinePrompt": save_confirm,
            "accepted": accepted,
            "files": saved_files,
        },
        "load": {
            "completeAction": load_action,
            "runtime": load_runtime,
        },
        "snapshots": comparisons,
        "exactPersistentKinds": exact_kinds,
        "nonPersistentDifferences": [
            kind for kind in mismatch_kinds if kind in NON_PERSISTENT
        ],
        "persistentMismatches": persistent_mismatches,
        "passed": bool(
            save_call and save_confirm and accepted and hashes_match
            and load_action and load_runtime
            and load_runtime[0].get("result", {}).get("mode") == 3
            and load_runtime[0].get("result", {}).get("map") == 41
            and not persistent_mismatches
        ),
    }
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(
        "native UI save round trip: "
        + ("passed" if result["passed"] else "FAILED")
        + f" ({len(exact_kinds)} exact persistent snapshots)"
    )
    if not result["passed"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
