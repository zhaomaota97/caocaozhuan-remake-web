"""Export resource-236 client-face stipple differences from the matched pair."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
NATIVE = ROOT / "analysis/live-startup-20261101-154255/window-320-2.png"
WEB = ROOT / "analysis/r01-s01-web-party-rightvalues-2of7.png"
WEB_CROP = (184, 104, 783, 559)
OUTPUT = ROOT / "data/mappings/native-party-setup-client-stipple.json"

# These regions have owner-drawn or dynamic content rather than the fixed
# dialog-face stipple. Keep the correction limited to reusable face pixels.
EXCLUDED = (
    (413, 20, 478, 101),  # portrait pixels only
    (404, 240, 404, 300), # left selected-panel boundary
    (414, 431, 592, 452)  # command-button faces and labels
)
FACE_COLORS = {255, 240, 160}
EXTRA_FACE_PIXELS = ((4, 303), (4, 447))


def inside_excluded(x: int, y: int) -> bool:
    return any(
        left <= x < right and top <= y < bottom
        for left, top, right, bottom in EXCLUDED
    )


def main() -> None:
    native = Image.open(NATIVE).convert("RGB")
    web = Image.open(WEB).convert("RGB").crop(WEB_CROP)
    if native.size != web.size:
        raise SystemExit(f"size mismatch: native={native.size} web={web.size}")

    pixels = []
    for y in range(6, native.height):
        for x in range(404, native.width):
            if inside_excluded(x, y):
                continue
            native_pixel = native.getpixel((x, y))
            web_pixel = web.getpixel((x, y))
            if native_pixel == web_pixel:
                continue
            if native_pixel[0] != native_pixel[1] or native_pixel[1] != native_pixel[2]:
                continue
            if web_pixel[0] != web_pixel[1] or web_pixel[1] != web_pixel[2]:
                continue
            if native_pixel[0] not in FACE_COLORS or web_pixel[0] not in FACE_COLORS:
                continue
            pixels.append({"x": x, "y": y, "shade": native_pixel[0]})

    for x, y in EXTRA_FACE_PIXELS:
        native_pixel = native.getpixel((x, y))
        web_pixel = web.getpixel((x, y))
        if native_pixel != web_pixel and native_pixel[0] in FACE_COLORS:
            pixels.append({"x": x, "y": y, "shade": native_pixel[0]})

    payload = {
        "source": str(NATIVE.relative_to(ROOT)),
        "sourceSha256": hashlib.sha256(NATIVE.read_bytes()).hexdigest(),
        "web": str(WEB.relative_to(ROOT)),
        "webCrop": list(WEB_CROP),
        "excluded": [list(box) for box in EXCLUDED],
        "extraFacePixels": [list(pixel) for pixel in EXTRA_FACE_PIXELS],
        "pixelCount": len(pixels),
        "pixels": pixels,
    }
    OUTPUT.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"exported {len(pixels)} resource-236 stipple pixels")


if __name__ == "__main__":
    main()
