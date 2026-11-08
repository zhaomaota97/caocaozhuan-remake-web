#!/usr/bin/env python3
"""Verify native unit selection and range rendering from an observer trace."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from PIL import Image


def unwrap(event: dict[str, Any]) -> dict[str, Any]:
    payload = event.get("payload")
    return payload if isinstance(payload, dict) else event


def read_events(path: Path) -> list[dict[str, Any]]:
    with path.open(encoding="utf-8") as source:
        return [unwrap(json.loads(line)) for line in source if line.strip()]


def find(events: list[dict[str, Any]], **wanted: Any) -> dict[str, Any]:
    for event in events:
        if all(event.get(key) == value for key, value in wanted.items()):
            return event
    raise AssertionError(f"event not found: {wanted}")


def blue_pixels(path: Path) -> int:
    image = Image.open(path).convert("RGB")
    pixels = (
        image.get_flattened_data()
        if hasattr(image, "get_flattened_data")
        else image.getdata()
    )
    return sum(
        1 for red, green, blue in pixels
        if blue > red + 30 and blue > green + 20
    )


def verify(trace: Path, baseline: Path, capture: Path) -> dict[str, Any]:
    events = read_events(trace)
    seeded = find(events, event="seed-active-player", slot=0)
    target = find(events, event="action-menu-input-target")
    cursor = find(events, event="action-menu-input-cursor")
    source = find(events, event="action-menu-source-state")
    move_click = find(events, event="action-menu-move-click")
    capture_event = find(events, event="action-menu-capture")
    opened = find(events, event="action-menu-opened")
    controller_labels = {
        event.get("label")
        for event in events
        if event.get("event") == "native-action-path-enter"
    }

    if target.get("source") != "known-game-window":
        raise AssertionError("action-menu input was not routed to the game window")
    if cursor.get("client") != [552, 464]:
        raise AssertionError("input cursor did not target the seeded Cao Cao cell")
    if move_click.get("destination_client") != move_click.get("source_client"):
        raise AssertionError("zero-distance action click changed cells")
    if source.get("command") != 0:
        raise AssertionError("selection was not made in player-command state")

    actor = bytes.fromhex(source["actor"])
    if len(actor) != 0x24 or actor[0x0c] != 2:
        raise AssertionError("selected native actor is not status class 2")
    input_state = bytes.fromhex(source["input_state"])
    if int.from_bytes(input_state[0x28:0x2C], "little") != 3:
        raise AssertionError("native input object did not observe the mouse-up branch")
    if not {"43dde3", "43d538", "4541a9"}.issubset(controller_labels):
        raise AssertionError("native action controller path was not entered")
    returns: dict[str, list[int]] = {}
    for event in events:
        if event.get("event") == "native-action-path-return":
            returns.setdefault(str(event.get("label")), []).append(
                int(event.get("value", -1))
            )
    if 1 not in returns.get("43d538", []):
        raise AssertionError("0x43D538 did not return success")
    opened_window = opened.get("window") or {}
    if opened_window.get("class_name") != "#32770":
        raise AssertionError("resource 279 did not open as a native dialog")
    if opened_window.get("rect") != [572, 465, 661, 587]:
        raise AssertionError("native action-menu window rectangle changed")
    if (opened_window.get("capture") or [None, None])[:2] != [83, 116]:
        raise AssertionError("native action-menu client capture is not 83x116")

    image = capture
    selected_blue = blue_pixels(image)
    hover_blue = blue_pixels(baseline)
    if selected_blue - hover_blue < 15_000:
        raise AssertionError("selection screenshot does not contain the native movement range")

    return {
        "trace": str(trace),
        "baseline": str(baseline),
        "capture": str(capture),
        "window": target.get("class_name"),
        "selectedSlot": seeded.get("slot"),
        "cell": [seeded["point"]["x"], seeded["point"]["y"]],
        "commandState": source.get("command"),
        "actorStatusClass": actor[0x0c],
        "actorFlags": actor[0x0d],
        "nativeInputMouseState": int.from_bytes(
            input_state[0x28:0x2C], "little"
        ),
        "controllerPath": ["43dde3", "43d538", "4541a9"],
        "capturedWindow": capture_event.get("window"),
        "bluePixelsSelected": selected_blue,
        "bluePixelsHoverOnly": hover_blue,
        "bluePixelDelta": selected_blue - hover_blue,
        "selectionRangeVisible": True,
        "actionControllerReturn": 1,
        "actionMenuVisible": True,
        "actionMenuWindow": opened_window,
        "remainingBoundary": None,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "trace",
        nargs="?",
        default="analysis/live-startup-20261028-192532/events.jsonl",
    )
    parser.add_argument(
        "--baseline",
        default="analysis/live-startup-20261028-192532/native-action-menu-before-click.png",
    )
    parser.add_argument(
        "--capture",
        default="analysis/live-startup-20261028-192532/native-action-menu-after-source-click.png",
    )
    parser.add_argument("--output")
    args = parser.parse_args()
    result = verify(Path(args.trace), Path(args.baseline), Path(args.capture))
    text = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
    if args.output:
        Path(args.output).write_text(text, encoding="utf-8")
    print(text, end="")


if __name__ == "__main__":
    main()
