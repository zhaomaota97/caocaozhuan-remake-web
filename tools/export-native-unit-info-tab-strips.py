"""Export the five live native Tab-control strips for the unit-info dialog."""

from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
CAPTURE = ROOT / "analysis/live-startup-20261025-212508"
OUTPUT = ROOT / "public/assets/ui"


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for selected in range(5):
        source = CAPTURE / f"native-unit-info-tab-selected-{selected}.png"
        with Image.open(source) as image:
            strip = image.convert("RGB").crop((0, 0, 150, 38))
            strip.save(
                OUTPUT / f"native-unit-info-tab-strip-{selected}.png",
                optimize=True,
            )


if __name__ == "__main__":
    main()
