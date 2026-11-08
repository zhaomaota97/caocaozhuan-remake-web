"""Validate the machine-readable open-work evidence matrix."""
from __future__ import annotations

import json
from pathlib import Path
MANIFEST = Path(__file__).resolve().parents[3] / 'analysis' / 'verification-manifest.json'

ROOT = Path(__file__).resolve().parents[3]
MATRIX = ROOT / 'analysis' / 'open-work-items.json'


def main() -> None:
    data = json.loads(MATRIX.read_text(encoding="utf-8"))
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    rows = data.get("items", [])
    expected = set(manifest.get("open_scope", []))
    actual = {row.get("id") for row in rows}
    scopes = {row.get("scope") for row in rows}
    if len(actual) != len(rows) or any(row.get("status") != "open" for row in rows):
        raise SystemExit("open-work item IDs/status mismatch")
    if scopes != expected:
        raise SystemExit("open-work scopes disagree with verification manifest")
    missing = []
    for row in rows:
        for evidence in row.get("evidence", []):
            if not (ROOT / evidence).exists():
                missing.append(evidence)
        if not row.get("boundary"):
            raise SystemExit(f"missing boundary: {row.get('id')}")
    if missing:
        raise SystemExit("missing evidence: " + ", ".join(missing))
    print(f"Open-work evidence matrix: {len(rows)}/{len(expected)} scopes and evidence paths valid")


if __name__ == "__main__":
    main()
