#!/usr/bin/env python3
"""Verify that the native input thread actually consumed a battle-advance click."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any


def unwrap(event: dict[str, Any]) -> dict[str, Any]:
    payload = event.get("payload")
    return payload if isinstance(payload, dict) else event


def active_fingerprint(snapshot: dict[str, Any]) -> list[list[int]]:
    rows = snapshot.get("active_actors") or []
    return [
        [
            int(row.get("slot", -1)),
            int(row.get("unitId", -1)),
            int(row.get("x", -1)),
            int(row.get("y", -1)),
            int(row.get("hp", -1)),
            int(row.get("mp", -1)),
            int(row.get("flags", -1)),
        ]
        for row in rows
    ]


def verify(trace: Path) -> dict[str, Any]:
    hook: dict[str, Any] | None = None
    activation: dict[str, Any] | None = None
    click: dict[str, Any] | None = None
    before: dict[str, Any] | None = None
    after: dict[str, Any] | None = None
    before_sample: dict[str, Any] | None = None
    after_sample: dict[str, Any] | None = None

    with trace.open(encoding="utf-8") as source:
        for line in source:
            if not line.strip():
                continue
            event = unwrap(json.loads(line))
            kind = event.get("event")
            if kind == "native-input-window-hook-installed" and hook is None:
                hook = event
            elif kind == "native-input-window-state" and activation is None:
                if event.get("hwnd") == event.get("before") == event.get("after"):
                    activation = event
            elif event.get("name") == "post-load-followup-click" and click is None:
                click = event
            elif kind == "post-load-command-snapshot" and before is None:
                before = event
            elif kind == "post-load-followup-command-snapshot" and after is None:
                after = event
            elif kind == "post-load-actor-sample":
                if click is None:
                    before_sample = event
                else:
                    after_sample = event

    if hook is None:
        raise AssertionError("native input-window hook installation is missing")
    if activation is None:
        raise AssertionError("0x4263C5 never observed its own window active")
    if click is None:
        raise AssertionError("post-load battle click is missing")
    if int(click.get("commandState", -1)) != 6:
        raise AssertionError("battle click did not occur at native command state 6")
    if before is None or after is None:
        raise AssertionError("pre/post command snapshots are missing")
    if before_sample is None or after_sample is None:
        raise AssertionError("pre/post actor samples are missing")

    before_fingerprint = active_fingerprint(before)
    after_fingerprint = active_fingerprint(after)
    if int(before_sample.get("rng_state", -1)) == int(after_sample.get("rng_state", -1)):
        raise AssertionError("native RNG did not advance after the consumed click")
    if before_fingerprint == after_fingerprint:
        raise AssertionError("native actor state did not change after the consumed click")
    if any(
        int(row.get("x", -1)) < 0 or int(row.get("y", -1)) < 0
        for row in after.get("active_actors", [])
    ):
        raise AssertionError("post-click native actor table contains invalid coordinates")

    occupied: set[tuple[int, int]] = set()
    for row in after.get("active_actors", []):
        cell = (int(row["x"]), int(row["y"]))
        if cell in occupied:
            raise AssertionError(f"post-click native actors overlap at {cell}")
        occupied.add(cell)

    return {
        "trace": str(trace),
        "hookSlot": hook.get("slot"),
        "inputWindow": activation.get("hwnd"),
        "activeBefore": activation.get("before"),
        "activeAfter": activation.get("after"),
        "click": {
            "client": click.get("mouseClient"),
            "commandState": click.get("commandState"),
        },
        "before": {
            "rng": before_sample.get("rng_state"),
            "actorCount": len(before_fingerprint),
            "state": before.get("result"),
            "sampleSecond": before_sample.get("seconds"),
        },
        "after": {
            "rng": after_sample.get("rng_state"),
            "actorCount": len(after_fingerprint),
            "state": after.get("result"),
            "sampleSecond": after_sample.get("seconds"),
        },
        "actorFingerprintChanged": True,
        "duplicateActiveCells": 0,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "trace",
        nargs="?",
        default="analysis/live-startup-20261028-150402/events.jsonl",
    )
    parser.add_argument("--output")
    args = parser.parse_args()
    result = verify(Path(args.trace))
    text = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
    if args.output:
        Path(args.output).write_text(text, encoding="utf-8")
    print(text, end="")


if __name__ == "__main__":
    main()
