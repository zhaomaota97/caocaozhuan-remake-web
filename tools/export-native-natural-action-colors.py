"""Export clean natural unit-action screen crops with full-color atlas matches."""
from __future__ import annotations

import argparse
import base64
import json
import re
from collections import defaultdict
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
CAPTURE_PATTERN = re.compile(r"native-unit-action-(\d+)-(\d+)-(\d+)\.png$")
ATLAS_ROOTS = (
    ("Unit_spc", "spc", "spc", 48),
    ("Unit_mov", "movement", "mov", 48),
    ("Unit_atk", "atk", "atk", 64),
)


def rows(path: Path):
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        try:
            value = json.loads(line)
        except json.JSONDecodeError:
            continue
        yield value.get("payload", value)


def load_atlases():
    result = []
    for kind, folder, prefix, side in ATLAS_ROOTS:
        atlas_dir = ROOT / "public" / "assets" / "animations" / folder
        for path in sorted(atlas_dir.glob(f"{prefix}-*.png")):
            art = int(path.stem.split("-")[-1])
            image = Image.open(path).convert("RGBA")
            frames = []
            if side == 64:
                for bank in range(image.width // side):
                    for frame in range(image.height // side):
                        frames.append(
                            (
                                bank * 4 + frame,
                                image.crop(
                                    (
                                        bank * side,
                                        frame * side,
                                        (bank + 1) * side,
                                        (frame + 1) * side,
                                    )
                                ),
                            )
                        )
            else:
                for frame in range(image.width // side):
                    frames.append(
                        (
                            frame,
                            image.crop(
                                (
                                    frame * side,
                                    0,
                                    (frame + 1) * side,
                                    side,
                                )
                            ),
                        )
                    )
            result.append((kind, art, side, frames))
    return result


def pixel_equal(actual: Image.Image, expected: Image.Image) -> tuple[bool, int]:
    actual_pixels = actual.load()
    expected_pixels = expected.load()
    opaque = 0
    for y in range(expected.height):
        for x in range(expected.width):
            expected_pixel = expected_pixels[x, y]
            if expected_pixel[3] == 0:
                continue
            opaque += 1
            if actual_pixels[x, y] != expected_pixel[:3]:
                return False, opaque
    return opaque > 0, opaque


def actor_record(capture: Path, slot: int) -> dict[str, int] | None:
    # Fields from the native 0x24-byte actor record at 0x004B2C50.
    path = capture / 'snapshot-actor-records.bin'
    if not path.exists():
        return None
    data = path.read_bytes()
    offset = slot * 0x24
    if slot < 0 or offset + 0x24 > len(data):
        return None
    return {
        'unitId': int.from_bytes(data[offset : offset + 2], 'little'),
        'byte5': data[offset + 5],
        'x': data[offset + 6],
        'y': data[offset + 7],
        'status': data[offset + 0x0C],
        'direction': data[offset + 0x0F],
    }


def action_source_image(
    capture: Path, raw: bytes, width: int, height: int, mirrored: bool
) -> Image.Image | None:
    """Decode the final 0x451913 indexed source through the live display palette."""
    palette_path = capture / 'display-palette.bin'
    if not palette_path.exists() or len(raw) != width * height:
        return None
    palette = palette_path.read_bytes()
    if len(palette) < 0x400:
        return None
    scene_path = capture / 'scene-palette.bin'
    scene = scene_path.read_bytes() if scene_path.exists() else b''
    image = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    pixels = image.load()
    for offset, index in enumerate(raw):
        if index == 0:
            continue
        entry = index * 4
        if len(scene) >= 0x300 and not any(palette[entry:entry + 3]):
            scene_entry = index * 3
            red = scene[scene_entry + 1] * 0x10
            green = scene[scene_entry + 2] * 0x10
            blue = scene[scene_entry] * 0x10
        else:
            blue, red, green = palette[entry:entry + 3]
        pixels[offset % width, offset // width] = (
            red, green, blue, 255
        )
    return ImageOps.mirror(image) if mirrored else image


def shape_equal(actual: Image.Image, expected: Image.Image) -> int | None:
    """Match an indexed source buffer to an atlas frame by its alpha mask."""
    if actual.size != expected.size:
        return None
    actual_pixels = actual.load()
    expected_pixels = expected.load()
    opaque = 0
    for y in range(expected.height):
        for x in range(expected.width):
            expected_opaque = expected_pixels[x, y][3] != 0
            if expected_opaque:
                opaque += 1
            if (actual_pixels[x, y][3] != 0) != expected_opaque:
                return None
    return opaque if opaque else None


def extract_source_buffer_fixture(
    capture: Path, events: list[dict[str, object]], unit_id: int,
    action: int, atlases,
) -> tuple[dict[str, object], Image.Image] | None:
    """Resolve one action frame from the exact final 0x451913 source buffer."""
    source_kinds = {
        2: {'Unit_spc', 'Unit_mov'},
        4: {'Unit_mov'},
        5: {'Unit_atk'},
        6: {'Unit_atk'},
        7: {'Unit_atk'},
    }.get(action, {'Unit_spc', 'Unit_mov', 'Unit_atk'})
    allowed_frames: set[tuple[str, int]] | None = None
    traces = [
        row for row in events
        if row.get('event') == 'native-surface-trace'
        and row.get('name') == 'unit-action-animation'
        and int(row.get('unitId', -1)) == unit_id
        and (int(row.get('actionType', -1)) & 0xff) == action
    ]
    frames = [
        row for row in events
        if row.get('event') == 'native-unit-action-frame'
        and (row.get('backtrace') or [None])[0] != '0x3ec16'
    ]
    for trace in traces:
        start = float(trace.get('observedAt', 0))
        end = start + 300.0
        later = [
            float(row.get('observedAt', 0)) for row in events
            if row.get('event') == 'native-surface-trace'
            and row.get('name') == 'unit-action-animation'
            and float(row.get('observedAt', 0)) > start
        ]
        if later:
            end = min(end, min(later) + 0.1)
        rectangles = {
            (
                int(row.get('x', 0)), int(row.get('y', 0)),
                int(row.get('width', 0)), int(row.get('height', 0)),
            )
            for row in frames if start <= float(row.get('observedAt', 0)) <= end
        }
        for event in events:
            when = float(event.get('observedAt', 0))
            if not (start <= when <= end):
                continue
            if event.get('event') not in {
                'native-unit-action-blit-source',
                'native-unit-action-final-source',
            }:
                continue
            if (event.get('event') == 'native-unit-action-final-source'
                    and (event.get('backtrace') or [None])[0] != '0x51739'):
                continue
            if int(event.get('unitId', -1)) != unit_id:
                continue
            if (int(event.get('actionType', -1)) & 0xff) != action:
                continue
            if (event.get('backtrace') or [None])[0] == '0x3ec16':
                continue
            binary = event.get('binary')
            if not binary:
                continue
            source_path = capture / str(binary)
            if not source_path.exists():
                continue
            width, height = int(event['width']), int(event['height'])
            rectangle = (
                int(event.get('x', 0)), int(event.get('y', 0)),
                width, height,
            )
            if rectangle not in rectangles:
                continue
            raw = source_path.read_bytes()
            actor_values = event.get('actor')
            direction = (
                int(actor_values[0x0f])
                if isinstance(actor_values, list) and len(actor_values) > 0x0f
                else 0
            )
            if action == 2:
                allowed_frames = {('Unit_spc', [1, 2, 0, 2][direction & 3])}
            elif action == 4:
                allowed_frames = {('Unit_mov', 9)}
            elif action == 5:
                allowed_frames = {
                    ('Unit_atk', [1, 2, 0, 2][direction & 3] * 4)
                }
            actual = action_source_image(capture, raw, width, height, False)
            if actual is None:
                continue
            for kind, art, side, atlas_frames in atlases:
                if kind not in source_kinds or width != side or height != side:
                    continue
                for frame, expected_image in atlas_frames:
                    if (allowed_frames is not None
                            and (kind, frame) not in allowed_frames):
                        continue
                    for mirrored in (False, True):
                        expected = (
                            ImageOps.mirror(expected_image)
                            if mirrored else expected_image
                        )
                        opaque = shape_equal(actual, expected)
                        if opaque is None:
                            continue
                        if opaque == width * height:
                            # Some exported atlases contain opaque padding as a
                            # synthetic frame. A unit/action frame cannot be
                            # distinguished from a map cell if its entire tile
                            # matches, so do not promote that ambiguity.
                            continue
                        slot = int(event.get('slot', -1))
                        event_actor = event.get('actor')
                        if isinstance(event_actor, list) and len(event_actor) >= 0x24:
                            actor = {
                                'unitId': int.from_bytes(
                                    bytes(event_actor[0:2]), 'little'
                                ),
                                'byte5': int(event_actor[5]),
                                'x': int(event_actor[6]),
                                'y': int(event_actor[7]),
                                'status': int(event_actor[0x0c]),
                                'direction': int(event_actor[0x0f]),
                            }
                        else:
                            if slot < 0:
                                slot = next(
                                    (
                                        candidate for candidate in range(0x73)
                                        if (record := actor_record(capture, candidate))
                                        is not None
                                        and int(record['unitId']) == unit_id
                                    ),
                                    -1,
                                )
                            actor = actor_record(capture, slot)
                        event_character = event.get('character')
                        found = prepare_fixture({
                            'unitId': unit_id, 'action': action,
                            'drawEventSurfaceOffset': event.get('surfaceOffset'),
                            'slot': slot, 'unitArt': art, 'kind': kind,
                            'sourceFrame': frame, 'mirrored': mirrored,
                            'capture': str(source_path.relative_to(ROOT)),
                            'captureFrame': -1,
                            'x': rectangle[0], 'y': rectangle[1],
                            'width': width, 'height': height,
                            'opaquePixels': opaque,
                            'drawObservedAt': when,
                            'captureObservedAt': when,
                            'drawBacktrace': event.get('backtrace', []),
                            'actor': actor,
                            'characterBase64': (
                                base64.b64encode(bytes(event_character)).decode()
                                if isinstance(event_character, list)
                                and len(event_character) >= 0x48 else None
                            ),
                            'nestedActionTrace': False,
                            'nativeSource': '0x451913 final indexed buffer',
                            'nativePalette': 'display-palette.bin',
                        })
                        if found is not None:
                            return found, actual
    return None


def prepare_fixture(found: dict[str, object]) -> dict[str, object] | None:
    """Resolve the native surface offset used by the production frame mapper."""
    actor = found["actor"] or {}
    if int(actor.get("unitId", -1)) != int(found["unitId"]):
        return None
    found["surfaceOffset"] = int(found["drawEventSurfaceOffset"] or 0)
    found["surfaceOffsetEvidence"] = "native-unit-action-frame"
    found["callIndex"] = 0
    if found["kind"] == "Unit_atk" and found["action"] in (5, 6, 7):
        frame = int(found["sourceFrame"])
        bank = frame // 4
        base = bank * 4
        if 0 <= bank <= 2 and base <= frame < base + 4:
            found["attackBank"] = bank
            if bank == 0:
                action_direction = 2
            elif bank == 1:
                action_direction = 0
            else:
                action_direction = 1 if found["mirrored"] else 3
            found["actionDirection"] = action_direction
            found["expectedMirrored"] = action_direction in (1, 3)
            found["surfaceOffset"] = (frame - base) * 0x1000
            found["surfaceOffsetEvidence"] = (
                "0x0045778F frame loop; 0x00403B8F bank selector"
            )
        else:
            found["attackBank"] = None
            found["expectedMirrored"] = None
    elif found["kind"] == "Unit_mov":
        movement_offsets = {
            (4, 9): 0x4000,
            (9, 9): 0x4000,
            (9, 10): 0x4900,
        }
        offset = movement_offsets.get(
            (int(found["action"]), int(found["sourceFrame"]))
        )
        if offset is not None:
            found["surfaceOffset"] = offset
            found["surfaceOffsetEvidence"] = (
                "0x0045778F movement loop; verified source-buffer frame identity"
            )
        if int(found["action"]) == 8:
            action8 = {
                (4, True): (0x0000, 0),
                (5, True): (0x0900, 0),
                (4, False): (0x1200, 0),
                (5, False): (0x1B00, 0),
                (2, False): (0x0000, 8),
                (3, False): (0x0900, 8),
                (0, False): (0x1200, 8),
                (1, False): (0x1B00, 8),
            }
            mapped = action8.get(
                (int(found["sourceFrame"]), bool(found["mirrored"]))
            )
            if mapped is not None:
                found["surfaceOffset"], found["callIndex"] = mapped
                found["surfaceOffsetEvidence"] = (
                    "0x0045778F action-8 two-pass loop and source-buffer identity"
                )
    return found


def fixture_key(found: dict[str, object]):
    return (
        found["action"], found["unitArt"], found["kind"],
        found["sourceFrame"], found["mirrored"], found["surfaceOffset"],
        found["callIndex"],
        found.get("attackBank"),
    )


def extract_nested_trace_fixture(
    capture: Path, capture_events: list[dict[str, object]],
    draw_events: list[dict[str, object]], unit_id: int, action: int,
    atlases, expected_frames: set[tuple[str, int]] | None = None,
):
    slots = [
        slot for slot in range(0x73)
        if (actor := actor_record(capture, slot)) is not None
        and int(actor["unitId"]) == unit_id
    ]
    if not slots:
        return None
    for captured in capture_events:
        source_path = capture / str(captured["capture"])
        if not source_path.exists():
            continue
        source = Image.open(source_path).convert("RGB")
        for slot in slots:
            slot_draws = [
                row for row in draw_events
                if int(row.get("slot", -1)) == slot
                and (row.get("backtrace") or [None])[0] != "0x3ec16"
            ]
            rectangles = sorted({
                (
                    int(row.get("x", 0)), int(row.get("y", 0)),
                    int(row.get("width", 0)), int(row.get("height", 0)),
                )
                for row in slot_draws
                if int(row.get("width", 0)) > 0
                and int(row.get("height", 0)) > 0
            })
            for x, y, width, height in rectangles:
                actual = source.crop((x, y, x + width, y + height))
                for kind, art, side, frames in atlases:
                    if width != side or height != side:
                        continue
                    for frame, expected_image in frames:
                        if expected_frames is not None and (kind, frame) not in expected_frames:
                            continue
                        for mirrored in (False, True):
                            candidate = (
                                ImageOps.mirror(expected_image)
                                if mirrored else expected_image
                            )
                            equal, opaque = pixel_equal(actual, candidate)
                            if not equal:
                                continue
                            eligible = [
                                row for row in slot_draws
                                if float(row.get("observedAt", 0))
                                <= float(captured["time"]) + 0.02
                                and int(row.get("x", 0)) == x
                                and int(row.get("y", 0)) == y
                                and int(row.get("width", 0)) == width
                                and int(row.get("height", 0)) == height
                            ]
                            if not eligible:
                                continue
                            event = min(
                                eligible,
                                key=lambda row: abs(
                                    float(row.get("observedAt", 0))
                                    - float(captured["time"])
                                ),
                            )
                            return prepare_fixture({
                                "unitId": unit_id, "action": action,
                                "drawEventSurfaceOffset": event.get("surfaceOffset"),
                                "slot": slot, "unitArt": art, "kind": kind,
                                "sourceFrame": frame, "mirrored": mirrored,
                                "capture": str(source_path.relative_to(ROOT)),
                                "captureFrame": int(captured["index"]),
                                "x": x, "y": y, "width": width, "height": height,
                                "opaquePixels": opaque,
                                "drawObservedAt": float(event.get("observedAt", 0)),
                                "captureObservedAt": float(captured["time"]),
                                "drawBacktrace": event.get("backtrace", []),
                                "actor": actor_record(capture, slot),
                                "nestedActionTrace": True,
                            })
    return None


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("capture", type=Path)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--include-synthetic", action="store_true")
    args = parser.parse_args()
    capture = args.capture.resolve()
    output = args.output or ROOT / "tests/fixtures/native-natural-action-colors"
    output.mkdir(parents=True, exist_ok=True)
    for stale in output.glob("unit-*-action-*.png"):
        stale.unlink()
    events = list(rows(capture / "events.jsonl"))
    captures: dict[tuple[int, int], list[dict[str, object]]] = defaultdict(list)
    for event in events:
        if event.get("event") != "native-unit-action-capture":
            continue
        match = CAPTURE_PATTERN.match(str(event.get("capture", "")))
        if not match:
            continue
        unit_id, action, frame = map(int, match.groups())
        if (unit_id == 101 and not args.include_synthetic) or action == 0:
            continue
        captures[(unit_id, action)].append(
            {
                "frame": frame,
                "time": float(event.get("observedAt", 0)),
                "path": capture / str(event["capture"]),
            }
        )

    atlases = load_atlases()
    manifest = []
    for (unit_id, action), sequence in sorted(captures.items()):
        sequence.sort(key=lambda row: int(row["frame"]))
        first_time = float(sequence[0]["time"])
        last_time = float(sequence[-1]["time"])
        traces = [
            row
            for row in events
            if row.get("event") == "native-surface-trace"
            and row.get("unitId") == unit_id
            and row.get("actionType") == action
            and abs(float(row.get("observedAt", 0)) - first_time) < 0.5
        ]
        if not traces:
            continue
        # 0x3EC16 is the ordinary battlefield-cell redraw. It can remain on
        # screen after an action returns and must not be accepted as the
        # animated action draw being measured.
        draw_events = [
            row
            for row in events
            if row.get("event") == "native-unit-action-frame"
            and first_time - 0.2 <= float(row.get("observedAt", 0))
            <= last_time + 0.2
            and (row.get("backtrace") or [None])[0] != "0x3ec16"
        ]
        crops = []
        seen = set()
        for row in draw_events:
            key = (
                int(row.get("x", 0)),
                int(row.get("y", 0)),
                int(row.get("width", 0)),
                int(row.get("height", 0)),
            )
            if key in seen or key[2] <= 0 or key[3] <= 0:
                continue
            seen.add(key)
            crops.append(key)
        matches = []
        seen_matches = set()
        for captured in sequence:
            if int(captured["frame"]) == 0:
                continue
            source = Image.open(Path(captured["path"])).convert("RGB")
            found = None
            for x, y, width, height in crops:
                actual = source.crop((x, y, x + width, y + height))
                for kind, art, side, frames in atlases:
                    if width != side or height != side:
                        continue
                    for frame, expected in frames:
                        for mirrored in (False, True):
                            candidate = (
                                ImageOps.mirror(expected) if mirrored else expected
                            )
                            equal, opaque = pixel_equal(actual, candidate)
                            if not equal:
                                continue
                            eligible = [
                                row
                                for row in draw_events
                                if float(row.get("observedAt", 0))
                                <= float(captured["time"]) + 0.02
                                and int(row.get("x", 0)) == x
                                and int(row.get("y", 0)) == y
                                and int(row.get("width", 0)) == width
                                and int(row.get("height", 0)) == height
                            ]
                            if not eligible:
                                continue
                            event = min(
                                eligible,
                                key=lambda row: abs(
                                    float(row.get("observedAt", 0))
                                    - float(captured["time"])
                                ),
                            )
                            found = {
                                "unitId": unit_id,
                                "action": action,
                                "drawEventSurfaceOffset": event.get("surfaceOffset"),
                                "slot": int(event.get("slot", 0)),
                                "unitArt": art,
                                "kind": kind,
                                "sourceFrame": frame,
                                "mirrored": mirrored,
                                "capture": str(
                                    Path(captured["path"]).relative_to(ROOT)
                                ),
                                "captureFrame": captured["frame"],
                                "x": x,
                                "y": y,
                                "width": width,
                                "height": height,
                                "opaquePixels": opaque,
                                "drawObservedAt": float(event.get("observedAt", 0)),
                                "captureObservedAt": float(captured["time"]),
                                "drawBacktrace": event.get("backtrace", []),
                                "actor": actor_record(capture, int(event.get("slot", 0))),
                            }
                            break
                        if found:
                            break
                    if found:
                        break
                if found:
                    break
            if not found:
                continue
            found = prepare_fixture(found)
            if not found:
                continue
            key = (
                action,
                found["unitArt"],
                found["kind"],
                found["sourceFrame"],
                found["mirrored"],
                found["surfaceOffset"],
                found["attackBank"] if "attackBank" in found else None,
            )
            if key in seen_matches:
                continue
            seen_matches.add(key)
            matches.append(found)

        for index, found in enumerate(matches, 1):
            crop_name = (
                f"unit-{unit_id}-action-{action}-art-{found['unitArt']}"
                f"-frame-{found['sourceFrame']}-{index}.png"
            )
            source = Image.open(ROOT / str(found["capture"])).convert("RGB")
            actual = source.crop(
                (
                    int(found["x"]),
                    int(found["y"]),
                    int(found["x"]) + int(found["width"]),
                    int(found["y"]) + int(found["height"]),
                )
            )
            actual.save(output / crop_name, optimize=True)
            found["file"] = crop_name
            manifest.append(found)

    # Nested actor actions can start while an outer action capture is active.
    # Their screenshots are named after the outer sequence, so derive their
    # windows from the native-action trace rather than the filename.
    action_traces = sorted(
        (
            row for row in events
            if row.get("event") == "native-surface-trace"
            and row.get("name") == "unit-action-animation"
        ),
        key=lambda row: float(row.get("observedAt", 0)),
    )
    all_capture_events = [
        row for row in events
        if row.get("event") == "native-unit-action-capture"
    ]
    manifest_keys = {fixture_key(row) for row in manifest}
    nested_index = 0
    for index, trace in enumerate(action_traces):
        unit_id = int(trace.get("unitId", -1))
        action = int(trace.get("actionType", -1)) & 0xff
        if unit_id == 101 or action == 0 or (unit_id, action) in captures:
            continue
        start = float(trace.get("observedAt", 0)) - 0.05
        end = start + 2.0
        if index + 1 < len(action_traces):
            end = min(
                end,float(action_traces[index + 1].get("observedAt", 0)) + 0.1
            )
        window_captures = [
            {
                "time": float(row.get("observedAt", 0)),
                "index": int(row.get("index", 0)),
                "capture": row.get("capture"),
            }
            for row in all_capture_events
            if start <= float(row.get("observedAt", 0)) <= end
        ]
        window_draws = [
            row for row in events
            if row.get("event") == "native-unit-action-frame"
            and start <= float(row.get("observedAt", 0)) <= end
        ]
        expected_resources = {
            3: {("Unit_spc",3)},
            4: {("Unit_mov",9)},
            5: {("Unit_atk",0)},
            9: {("Unit_mov",9),("Unit_mov",10)},
            10: {("Unit_spc",3)},
        }.get(action)
        found = extract_nested_trace_fixture(
            capture,window_captures,window_draws,unit_id,action,atlases,
            expected_resources
        )
        if not found or fixture_key(found) in manifest_keys:
            continue
        nested_index += 1
        crop_name = (
            f"unit-{unit_id}-action-{action}-art-{found['unitArt']}"
            f"-frame-{found['sourceFrame']}-nested-{nested_index}.png"
        )
        source = Image.open(ROOT / str(found["capture"])).convert("RGB")
        actual = source.crop(
            (
                int(found["x"]), int(found["y"]),
                int(found["x"]) + int(found["width"]),
                int(found["y"]) + int(found["height"]),
            )
        )
        actual.save(output / crop_name, optimize=True)
        found["file"] = crop_name
        manifest.append(found)
        manifest_keys.add(fixture_key(found))

    # Screenshots can miss the single destination-surface blit.  The final
    # 0x451913 source buffer is nevertheless complete and uses the live display
    # palette, so use it as the authoritative fallback for pairs that have no
    # screenshot-derived fixture.
    covered_pairs = {
        (int(row['unitId']), int(row['action'])) for row in manifest
    }
    source_pairs = {
        (int(row['unitId']), int(row['actionType']) & 0xff)
        for row in events
        if row.get('event') in {
            'native-unit-action-blit-source',
            'native-unit-action-final-source',
        }
        and row.get('unitId') is not None
        and row.get('actionType') is not None
    }
    for unit_id, action in sorted(source_pairs - covered_pairs):
        extracted = extract_source_buffer_fixture(
            capture, events, unit_id, action, atlases
        )
        if extracted is None:
            continue
        found, actual = extracted
        if fixture_key(found) in manifest_keys:
            continue
        crop_name = (
            f"unit-{unit_id}-action-{action}-art-{found['unitArt']}"
            f"-frame-{found['sourceFrame']}-source.png"
        )
        actual.save(output / crop_name, optimize=True)
        found["file"] = crop_name
        manifest.append(found)
        manifest_keys.add(fixture_key(found))

    (output / "manifest.json").write_text(
        json.dumps({"fixtures": manifest}, indent=2) + "\n", encoding="utf-8"
    )
    print(json.dumps({"fixtures": len(manifest), "output": str(output)}, indent=2))


if __name__ == "__main__":
    main()
