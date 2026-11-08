"""Verify the isolated-desktop native close-button pressed capture."""
from collections import Counter
from pathlib import Path

from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
DIR = (
    ROOT / "docs" / "reverse-engineering" /
    "native-live-ui-states-20261025" / "modal-nonclient"
)


def pixels(image: Image.Image):
    if hasattr(image, "get_flattened_data"):
        return image.get_flattened_data()
    return image.getdata()


def main() -> None:
    active = Image.open(DIR / "resource-166-active.png").convert("RGB")
    pressed = Image.open(DIR / "resource-166-close-pressed.png").convert("RGB")
    if active.size != pressed.size:
        raise SystemExit("pressed capture size differs from active")

    changed = ImageChops.difference(active, pressed).getbbox()
    if changed is None:
        raise SystemExit("pressed capture is pixel-identical to active")
    if changed[1] < 0 or changed[3] > 31:
        raise SystemExit(f"pressed pixels escaped caption: {changed}")

    caption = (0, 0, active.width, 31)
    active_face = Counter(pixels(active.crop(caption))).most_common(1)[0][0]
    pressed_face = Counter(pixels(pressed.crop(caption))).most_common(1)[0][0]
    if active_face != pressed_face:
        raise SystemExit(
            f"caption face changed: {active_face} -> {pressed_face}"
        )
    if active_face != (243, 243, 243):
        raise SystemExit(f"unexpected native caption face: {active_face}")

    glyph_box = (active.width - 32, 6, active.width - 1, 25)
    active_min = min(
        sum(pixel) // 3 for pixel in pixels(active.crop(glyph_box))
    )
    pressed_min = min(
        sum(pixel) // 3 for pixel in pixels(pressed.crop(glyph_box))
    )
    if not active_min < 150:
        raise SystemExit(f"active close glyph is not dark: {active_min}")
    if not pressed_min > 150:
        raise SystemExit(f"pressed close glyph is not dimmed: {pressed_min}")

    print(
        "Native modal pressed state: "
        f"face={active_face}, changed={changed}, "
        f"glyphMin={active_min}->{pressed_min}"
    )


if __name__ == "__main__":
    main()
