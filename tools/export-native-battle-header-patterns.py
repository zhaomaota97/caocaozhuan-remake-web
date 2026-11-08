#!/usr/bin/env python3
"""Export the MARK.E5 ink patterns used by the native battle header."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path


PATTERN_OFFSETS = {
    "background": 0x1B4C0,
    "turnProgress": 0x1B550,
}
PROGRESS_PATTERN_OFFSETS = {
    "low": 0x00,
    "mid": 0x40,
    "high": 0xC0,
}
DIALOGUE_PANEL_OFFSET = 0x18DC0
DIALOGUE_PANEL_WIDTH = 48
DIALOGUE_PANEL_HEIGHT = 48
PATTERN_LENGTH = 0x90


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "source",
        nargs="?",
        type=Path,
        default=Path("../sanguozhi/Mark.E5"),
    )
    parser.add_argument(
        "output",
        nargs="?",
        type=Path,
        default=Path("data/mappings/native-battle-header-patterns.json"),
    )
    args = parser.parse_args()

    source = args.source.read_bytes()
    patterns: dict[str, object] = {
        "source": "MARK.E5",
        "sourceSha256": hashlib.sha256(source).hexdigest(),
        "length": PATTERN_LENGTH,
        "renderMode": 7,
        "patternRows": 0x12,
        "patternWidth": 8,
    }
    for name, offset in PATTERN_OFFSETS.items():
        end = offset + PATTERN_LENGTH
        if end > len(source):
            raise ValueError(
                f"{name} pattern at 0x{offset:X} exceeds MARK.E5"
            )
        patterns[name] = {
            "offset": f"0x{offset:X}",
            "bytesHex": source[offset:end].hex(),
        }
    patterns["simpleProgress"] = {}
    for name, offset in PROGRESS_PATTERN_OFFSETS.items():
        patterns["simpleProgress"][name] = {
            "offset": f"0x{offset:X}",
            "bytesHex": source[offset:offset + 64].hex(),
        }
    dialogue_end = DIALOGUE_PANEL_OFFSET + (
        DIALOGUE_PANEL_WIDTH * DIALOGUE_PANEL_HEIGHT
    )
    patterns["dialoguePanel"] = {
        "offset": f"0x{DIALOGUE_PANEL_OFFSET:X}",
        "width": DIALOGUE_PANEL_WIDTH,
        "height": DIALOGUE_PANEL_HEIGHT,
        "bytesHex": source[DIALOGUE_PANEL_OFFSET:dialogue_end].hex(),
        "indexColors": {
            "108": [224, 208, 176],
            "129": [208, 208, 160],
            "130": [176, 176, 128],
        },
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(patterns, indent=2) + "\n",
        encoding="utf-8",
    )
    print(
        f"Exported {len(PATTERN_OFFSETS)} native battle-header patterns "
        f"from {args.source}"
    )


if __name__ == "__main__":
    main()
