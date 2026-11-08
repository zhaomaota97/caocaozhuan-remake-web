"""Index complete live-native runtime snapshots and anchor saved battle slots."""
from __future__ import annotations

import argparse
import hashlib
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ANALYSIS = ROOT / "analysis"
OUTPUT = ROOT / "data/scenarios/native-runtime-snapshot-corpus.json"
STATE_OFFSET = 0x23
STATE_BYTES = 1266
ACTORS_OFFSET = STATE_OFFSET + STATE_BYTES
ACTORS_BYTES = 115 * 26
NATIVE_ACTOR_BYTES = 115 * 0x24
OCCUPANCY_OFFSET = ACTORS_OFFSET + ACTORS_BYTES
SERIALIZED_ACTOR_FIELDS = {
    0x0C: "actorByte0x08",
    0x0D: "actorByte0x0B",
    0x0E: "status",
    0x0F: "flags",
    0x10: "attackMode",
    0x11: "direction",
}


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def actor_lifecycle(path: Path, slots: set[int]):
    changes = {slot: [] for slot in slots}
    previous: dict[int, tuple[object, ...]] = {}
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        if "actor-table-sample" not in line:
            continue
        try:
            value = json.loads(line)
        except json.JSONDecodeError:
            continue
        payload = value.get("payload", value)
        for actor in payload.get("actors", []):
            slot = int(actor.get("slot", -1))
            if slot not in slots:
                continue
            state = (
                actor.get("status"), actor.get("actionMode"),
                actor.get("direction"), actor.get("x"), actor.get("y"),
                actor.get("hp"), actor.get("mp"), actor.get("flags")
            )
            if previous.get(slot) == state:
                continue
            previous[slot] = state
            changes[slot].append(
                {
                    "seconds": int(payload.get("seconds", 0)),
                    "status": state[0], "actionMode": state[1],
                    "direction": state[2], "x": state[3], "y": state[4],
                    "hp": state[5], "mp": state[6], "flags": state[7],
                }
            )
    return changes


def relative(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def snapshot_metadata(path: Path) -> dict[str, object] | None:
    if not path.exists():
        return None
    result = None
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        if "runtime-snapshot" not in line:
            continue
        try:
            value = json.loads(line)
        except json.JSONDecodeError:
            continue
        payload = value.get("payload", value)
        if payload.get("event") == "runtime-snapshot" and payload.get("kind") == "state":
            result = payload
    return result


def save_slots():
    result = []
    for slot in range(10):
        path = ROOT / (
            "public/assets/native-extracted/runtime-game/"
            f"Sv{slot:02d}s.e5s"
        )
        if not path.exists():
            continue
        data = path.read_bytes()
        if len(data) < OCCUPANCY_OFFSET:
            continue
        result.append(
            {
                "slot": slot,
                "path": path,
                "state": data[STATE_OFFSET : STATE_OFFSET + STATE_BYTES],
                "actors": data[ACTORS_OFFSET : ACTORS_OFFSET + ACTORS_BYTES],
                "occupancy": data[OCCUPANCY_OFFSET:],
            }
        )
    return result


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    saves = save_slots()
    captures = []
    for directory in sorted(ANALYSIS.iterdir()):
        if not directory.is_dir():
            continue
        paths = {
            "state": directory / "snapshot-state.bin",
            "terrain": directory / "snapshot-terrain.bin",
        }
        map_view_path = directory / "snapshot-map-view.bin"
        actor_path = directory / "snapshot-actors.bin"
        actor_kind = "actors"
        if not actor_path.exists():
            actor_path = directory / "snapshot-actor-records.bin"
            actor_kind = "actor-records"
        if not all(path.exists() for path in paths.values()) or not actor_path.exists():
            continue
        metadata = snapshot_metadata(directory / "events.jsonl")
        if metadata is None:
            continue
        state = paths["state"].read_bytes()
        actors = actor_path.read_bytes()
        terrain = paths["terrain"].read_bytes()
        map_view = map_view_path.read_bytes() if map_view_path.exists() else b""
        if len(state) != STATE_BYTES:
            continue
        if actor_kind == "actors" and len(actors) != ACTORS_BYTES:
            continue
        width = int(metadata.get("width", 0))
        height = int(metadata.get("height", 0))
        if len(terrain) != width * height:
            continue
        hashes = {
            "state": sha256(state),
            "actors": sha256(actors),
            "terrain": sha256(terrain),
            "mapView": sha256(map_view) if map_view else None,
        }
        save_slot = None
        for save in saves if actor_kind == "actors" else []:
            if (
                state == save["state"]
                and actors == save["actors"]
            ):
                save_slot = save["slot"]
                break
        captures.append(
            {
                "capture": relative(directory),
                "actorKind": actor_kind,
                "map": int(metadata.get("map", 0)),
                "width": width,
                "height": height,
                "idlePhase": state[0x0B],
                **hashes,
                "saveSlot": save_slot,
            }
        )

    # Command-completion captures use a named prefix instead of the unprefixed
    # snapshot-state.bin family. Index the final post-command region set as a
    # terminal capture; require turn index +0x02 > 0 so an observer trace
    # interrupted before entering the AI transaction is not counted.
    for state_path in sorted(ANALYSIS.glob(
            '*/post-player-command-*-final-state.bin')):
        directory = state_path.parent
        prefix = state_path.name[:-len('state.bin')]
        actor_path = directory / f'{prefix}actor-records.bin'
        map_view_path = directory / f'{prefix}map-view.bin'
        terrain_path = directory / 'new-game-player-final-snapshot-terrain.bin'
        if not terrain_path.exists():
            candidates = sorted(directory.glob('*snapshot-terrain.bin'))
            if not candidates:
                continue
            terrain_path = candidates[0]
        if not actor_path.exists():
            continue
        metadata = snapshot_metadata(directory / 'events.jsonl')
        if metadata is None:
            continue
        state = state_path.read_bytes()
        actors = actor_path.read_bytes()
        terrain = terrain_path.read_bytes()
        if (
            len(state) != STATE_BYTES
            or len(actors) not in (ACTORS_BYTES, NATIVE_ACTOR_BYTES)
            or state[2] == 0
        ):
            continue
        width = int(metadata.get('width', 0))
        height = int(metadata.get('height', 0))
        if len(terrain) != width * height:
            continue
        map_view = map_view_path.read_bytes() if map_view_path.exists() else b''
        captures.append({
            'capture': f'{relative(directory)}#{prefix}',
            'actorKind': 'actor-records',
            'terminal': True,
            'map': int(metadata.get('map', state[0])),
            'width': width,
            'height': height,
            'idlePhase': state[0x05],
            'state': sha256(state),
            'actors': sha256(actors),
            'terrain': sha256(terrain),
            'mapView': sha256(map_view) if map_view else None,
            'saveSlot': None,
        })

    groups: dict[tuple[object, ...], list[dict[str, object]]] = defaultdict(list)
    for capture in captures:
        key = (
            capture["map"],
            capture["width"],
            capture["height"],
            capture["state"],
            capture["actors"],
            capture["terrain"],
            capture["actorKind"],
            capture["saveSlot"],
        )
        groups[key].append(capture)

    rendered = []
    for rows in groups.values():
        rows.sort(key=lambda row: str(row["capture"]))
        first = rows[0]
        rendered.append(
            {
                "captures": len(rows),
                "first": first["capture"],
                "last": rows[-1]["capture"],
                "map": first["map"],
                "width": first["width"],
                "height": first["height"],
                "idlePhase": first["idlePhase"],
                "stateSha256": first["state"],
                "actorsSha256": first["actors"],
                "terrainSha256": first["terrain"],
                "mapViewSha256s": sorted(
                    {
                        str(row["mapView"])
                        for row in rows
                        if row["mapView"] is not None
                    }
                ),
                "actorKind": first["actorKind"],
                "saveSlot": first["saveSlot"],
            }
        )
    anchors = {
        (
            row["map"],
            row["width"],
            row["height"],
            row["actorsSha256"],
            row["terrainSha256"],
        ): row
        for row in rendered
        if row["saveSlot"] is not None
    }
    for row in rendered:
        if '#' in str(row['first']):
            row['stateVariantKind'] = 'fixed-seed-terminal'
            row['stateDiffOffsets'] = None
            row['runtimeStateRole'] = 'captured-terminal'
            continue
        if row["saveSlot"] is not None:
            row["stateVariantKind"] = "save-anchor"
            row["stateDiffOffsets"] = []
            continue
        anchor = anchors.get(
            (
                row["map"],
                row["width"],
                row["height"],
                row["actorsSha256"],
                row["terrainSha256"],
            )
        )
        if anchor is None:
            row["stateVariantKind"] = "unmatched-runtime-state"
            row["stateDiffOffsets"] = None
            continue
        state = (ROOT / str(row["first"]) / "snapshot-state.bin").read_bytes()
        anchor_state = (
            ROOT / str(anchor["first"]) / "snapshot-state.bin"
        ).read_bytes()
        offsets = [
            index
            for index, (actual, expected) in enumerate(zip(state, anchor_state))
            if actual != expected
        ]
        row["stateDiffOffsets"] = offsets
        row["stateVariantKind"] = (
            "idle-phase" if offsets == [0x0B] else "distinct-runtime-state"
        )
    unmatched: dict[tuple[object, ...], list[dict[str, object]]] = defaultdict(list)
    for row in rendered:
        if row["stateVariantKind"] != "unmatched-runtime-state":
            continue
        unmatched[
            (
                row["map"],
                row["width"],
                row["height"],
                row["stateSha256"],
                row["terrainSha256"],
                row["actorKind"],
            )
        ].append(row)
    for rows in unmatched.values():
        dominant = max(rows, key=lambda row: int(row["captures"]))
        dominant_bytes = (
            ROOT / str(dominant["first"]) / "snapshot-actors.bin"
        ).read_bytes()
        for row in rows:
            if row is dominant:
                row["runtimeStateRole"] = "dominant-runtime-endpoint"
                row["actorDiffFromDominant"] = []
                continue
            row["runtimeStateRole"] = "actor-field-variant"
            actor_path = ROOT / str(row["first"]) / "snapshot-actors.bin"
            if not actor_path.exists() or len(dominant_bytes) != ACTORS_BYTES:
                row["actorDiffFromDominant"] = None
                continue
            actors = actor_path.read_bytes()
            changes = []
            for slot in range(115):
                offset = slot * 26
                fields = [
                    {"offset": byte,
                     "name": SERIALIZED_ACTOR_FIELDS.get(byte),
                     "from": dominant_bytes[offset + byte],
                     "to": actors[offset + byte]}
                    for byte in range(26)
                    if dominant_bytes[offset + byte] != actors[offset + byte]
                ]
                if fields:
                    changes.append(
                        {
                            "slot": slot,
                            "unitId": dominant_bytes[offset]
                            | (dominant_bytes[offset + 1] << 8),
                            "fields": fields,
                        }
                    )
            row["actorDiffFromDominant"] = changes
        target_slots = {
            int(change["slot"])
            for row in rows
            for change in (row.get("actorDiffFromDominant") or [])
        }
        if target_slots:
            for row in rows:
                row["actorLifecycle"] = actor_lifecycle(
                    ROOT / str(row["first"]) / "events.jsonl", target_slots
                )
    rendered.sort(
        key=lambda row: (
            row["map"],
            row["saveSlot"] if row["saveSlot"] is not None else -1,
            row["first"],
        )
    )
    result = {
        "captures": len(captures),
        "groups": len(rendered),
        "maps": sorted({int(row["map"]) for row in rendered}),
        "saveSlots": sorted(
            {int(row["saveSlot"]) for row in rendered if row["saveSlot"] is not None}
        ),
        "records": rendered,
    }
    encoded = json.dumps(result, indent=2) + "\n"
    if args.check:
        if not OUTPUT.exists() or OUTPUT.read_text(encoding="utf-8") != encoded:
            raise SystemExit("Runtime snapshot corpus is stale")
        print(
            f"Runtime snapshot corpus: {result['captures']} captures / "
            f"{result['groups']} groups / save slots "
            f"{','.join(map(str, result['saveSlots']))}"
        )
        return
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(encoded, encoding="utf-8")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
