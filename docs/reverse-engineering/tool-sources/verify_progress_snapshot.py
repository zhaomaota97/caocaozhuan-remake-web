"""Validate the machine-readable progress snapshot against current reports."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]


def main() -> None:
    snapshot = json.loads((ROOT / "analysis/progress-snapshot.json").read_text(encoding="utf-8"))
    gaps = json.loads((ROOT / "analysis/open-work-items.json").read_text(encoding="utf-8"))["items"]
    audit = json.loads((ROOT / "analysis/reverse-coverage-audit.json").read_text(encoding="utf-8"))
    manifest = json.loads((ROOT / "analysis/verification-manifest.json").read_text(encoding="utf-8"))
    if snapshot.get("completionClaim") is not False:
        raise SystemExit("completionClaim must remain false while open items exist")
    if snapshot.get("knownGapCount") != len(gaps) or len(gaps) != len(audit.get("knownGaps", [])):
        raise SystemExit("known gap counts disagree")
    item_scopes = {row.get("scope") for row in gaps}
    if item_scopes != set(manifest.get("open_scope", [])):
        raise SystemExit("open-work scopes disagree with verification manifest")
    if {row.get("id") for row in gaps} != {row.get("id") for row in audit.get("knownGaps", [])}:
        raise SystemExit("open-work IDs disagree with coverage audit")
    if {row.get("scope") for row in gaps} != {row.get("scope") for row in audit.get("knownGaps", [])}:
        raise SystemExit("open-work scopes disagree with coverage audit")
    if audit.get("completionClaim") is not False:
        raise SystemExit("audit completionClaim unexpectedly true")
    print(f"Progress snapshot: completionClaim=false, known gaps={len(gaps)}")


if __name__ == "__main__":
    main()
