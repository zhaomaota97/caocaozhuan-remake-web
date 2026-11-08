"""Extract native disabled 24px toolbar cells from verified live client frames."""

from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/assets/ui'
CELL = 24
CELL_WIDTH = 25
INSET_X = 3
INSET_Y = 7
BUTTON_ADVANCE = 31
SEPARATOR_ADVANCE = 8


def disabled_strip(
    source: Path, icon_count: int, separator_after: set[int], source_height: int
) -> Image.Image:
    image = Image.open(source).convert('RGB')
    cell_height = source_height + 1
    strip = Image.new(
        'RGB', (icon_count * CELL_WIDTH, cell_height), '#f0f0f0'
    )
    x = 0
    icon = 0
    while icon < icon_count:
        strip.paste(
            image.crop((
                x + INSET_X, INSET_Y,
                x + INSET_X + CELL_WIDTH, INSET_Y + cell_height,
            )),
            (icon * CELL_WIDTH, 0),
        )
        icon += 1
        x += BUTTON_ADVANCE
        if icon in separator_after:
            x += SEPARATOR_ADVANCE
    return strip


def main() -> None:
    compact_source = (
        ROOT / 'analysis/live-startup-20261101-151700/native-player-selected.png'
    )
    compact = disabled_strip(
        compact_source,
        12,
        {4, 8},
        24,
    )
    full = disabled_strip(
        ROOT / 'analysis/live-startup-20261101-224424/window-195-2.png',
        8,
        {4},
        28,
    )
    (OUT / 'battle-toolbar').mkdir(parents=True, exist_ok=True)
    (OUT / 'battle-toolbar-full').mkdir(parents=True, exist_ok=True)
    compact.save(OUT / 'battle-toolbar/disabled-strip.png')
    full.save(OUT / 'battle-toolbar-full/disabled-strip.png')
    fixtures = ROOT / 'tests/fixtures'
    fixtures.mkdir(parents=True, exist_ok=True)
    compact_image = Image.open(compact_source).convert('RGB')
    compact_image.crop((0, 0, 388, 34)).save(
        fixtures / 'native-battle-toolbar.png'
    )
    compact_image.crop((32, 34, 194, 55)).save(
        fixtures / 'native-battle-map-header.png'
    )
    compact_image.crop((240, 34, 370, 55)).save(
        fixtures / 'native-battle-turn-header.png'
    )
    compact_image.crop((406, 1, 624, 55)).save(
        fixtures / 'native-battle-weather.png'
    )
    Image.open(
        ROOT / 'analysis/live-startup-20261101-224424/window-195-2.png'
    ).convert('RGB').crop((0, 0, 264, 38)).save(
        fixtures / 'native-battle-toolbar-full.png'
    )


if __name__ == '__main__':
    main()
