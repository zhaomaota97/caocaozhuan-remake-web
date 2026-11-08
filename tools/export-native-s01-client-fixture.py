"""Export the verified S_01 player-selected client capture as a fixture."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE = ROOT / "analysis/live-startup-20261102-015007"
DEFAULT_OUTPUT = ROOT / "tests/fixtures/native-s01-client-selected.png"
DEFAULT_WEB_SOURCE = ROOT / "analysis/r01-s01-web-client-aligned-canvas.png"
DEFAULT_WEB_OUTPUT = ROOT / "tests/fixtures/native-s01-client-web-phase4.png"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source-dir", type=Path, default=DEFAULT_SOURCE)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--image", default="native-player-selected.png")
    parser.add_argument("--web-source", type=Path, default=DEFAULT_WEB_SOURCE)
    parser.add_argument("--web-output", type=Path, default=DEFAULT_WEB_OUTPUT)
    args = parser.parse_args()

    capture = None
    with (args.source_dir / "events.jsonl").open(encoding="utf-8") as events:
        for line in events:
            event = json.loads(line)
            payload = event.get("payload", event)
            if payload.get("event") == "new-game-player-selected":
                capture = payload
    if not capture or capture.get("captureBackend") != "client":
        raise SystemExit("source trace has no player-selected client capture")
    if capture.get("capture") != args.image:
        raise SystemExit("source trace names a different player-selected image")

    source = Image.open(args.source_dir / args.image).convert("RGB")
    if source.size != (968, 832):
        raise SystemExit(f"unexpected client capture size: {source.size}")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    source.save(args.output)
    print(args.output)

    web = Image.open(args.web_source).convert("RGB")
    if web.size != (968, 832):
        raise SystemExit(f"unexpected Web capture size: {web.size}")
    args.web_output.parent.mkdir(parents=True, exist_ok=True)
    web.save(args.web_output)
    print(args.web_output)


if __name__ == "__main__":
    main()
