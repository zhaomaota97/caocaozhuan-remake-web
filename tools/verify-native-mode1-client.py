from pathlib import Path
from PIL import Image, ImageChops

native = Image.open(Path('analysis/live-startup-20261103-034430/unit-information-row-window.png')).convert('RGB')
web = Image.open(Path('test-results/unit-information-mode1-slot0-web-client.png')).convert('RGB')
assert native.size == web.size
difference = ImageChops.difference(native, web)
raw = difference.tobytes()
differing = sum(
    1 for index in range(0, len(raw), 3)
    if raw[index] or raw[index + 1] or raw[index + 2]
)
print(f'Mode-1 native client: {native.size[0]}x{native.size[1]}, {differing} differing pixels')
raise SystemExit(1 if differing else 0)
