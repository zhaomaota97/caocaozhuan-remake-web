"""Validate the checked-in live evidence for dynamic native UI states."""

from __future__ import annotations

import hashlib
import json
from collections import Counter
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
STATES = ROOT / "docs/reverse-engineering/native-live-ui-states-20261025"
OUTPUT = ROOT / "analysis" / "native-ui-dynamic-state-validation.json"


def load(path: Path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    parity = load(ROOT / "data/mappings/native-ui-parity.json")
    classes = Counter(
        control["className"]
        for dialog in parity["dialogs"]
        for control in dialog["controls"]
    )
    expected_classes = {
        "STATIC": 273,
        "BUTTON": 84,
        "SysListView32": 15,
        "SysTabControl32": 5,
        "COMBOBOX": 3,
        "EDIT": 1,
        "msctls_updown32": 1,
    }

    modal = load(STATES / "modal-nonclient/manifest.json")
    action = load(STATES / "action-menu-template/manifest.json")
    item_controller = load(STATES / "item-menu-controller/manifest.json")
    tab_166 = load(STATES / "tab-166-states.json")
    tab_325 = load(STATES / "tab-325-owner-draw-states.json")
    dialog_captures = load(
        ROOT / "docs/reverse-engineering/native-dialog-references/manifest.json"
    )
    checkbox_captures = load(STATES / "settings-checkbox-control-mask.json")

    required_files = [
        STATES / "settings.png",
        STATES / "settings-normal.png",
        STATES / "settings-checkbox-focused.png",
        STATES / "settings-checkbox-hover.png",
        STATES / "settings-checkbox-pressed.png",
        STATES / "settings-checkbox-disabled.png",
        STATES / "settings-checkbox-control-checked.png",
        STATES / "settings-checkbox-control-pressed.png",
        STATES / "settings-checkbox-control-unchecked.png",
        STATES / "settings-radio-focused.png",
        STATES / "settings-radio-pressed.png",
        STATES / "settings-radio-disabled.png",
        STATES / "save-list-normal.png",
        STATES / "save-list-hover.png",
        STATES / "save-list-pressed.png",
        STATES / "save-list-selected.png",
        STATES / "save-list-disabled.png",
        STATES / "settings-combo-open.png",
        STATES / "roster-list-normal.png",
        STATES / "roster-list-hover.png",
        STATES / "roster-list-pressed.png",
        STATES / "roster-list-selected.png",
        STATES / "roster-list-scrolled.png",
        STATES / "roster-list-disabled.png",
        STATES / "terrain-list-normal.png",
        STATES / "terrain-list-hover.png",
        STATES / "terrain-list-pressed.png",
        STATES / "terrain-list-selected.png",
        STATES / "terrain-list-disabled.png",
        STATES / "tab-166-selected-0-hover-1-focused.png",
        STATES / "tab-325-owner-draw-selected-0.png",
        STATES / "item-menu-controller/resource-242-controller-normal.png",
        STATES / "item-menu-controller/resource-242-controller-selected.png",
    ]
    missing = [
        str(path.relative_to(ROOT)).replace("\\", "/")
        for path in required_files
        if not path.is_file()
    ]

    audit_text = (ROOT / "docs/reverse-engineering/ui-dynamic-state-audit.md").read_text(
        encoding="utf-8"
    )
    metrics = {
        "dialogs": len(parity["dialogs"]),
        "controls": sum(classes.values()),
        "framedDialogNonClientCaptures": modal["capturedFramedDialogs"],
        "actionMenuControls": len(action["controls"]),
        "actionMenuStates": len(action["states"]),
        "itemControllerStates": len(item_controller.get("states", [])),
        "tab166SelectedStates": len(tab_166.get("states", tab_166)),
        "tab325States": len(tab_325.get("states", tab_325)),
        "resourceCaptures": len(dialog_captures.get("captures", [])),
    }
    checkbox_hash_ok = all(
        (STATES / capture["file"]).is_file()
        and digest(STATES / capture["file"]) == capture["sha256"]
        for capture in checkbox_captures["captures"].values()
    )
    passed = (
        dict(classes) == expected_classes
        and not missing
        and checkbox_captures["checkedState"] == 1
        and checkbox_captures["uncheckedState"] == 0
        and checkbox_hash_ok
        and metrics["dialogs"] == 32
        and metrics["controls"] == 382
        and metrics["framedDialogNonClientCaptures"] == 18
        and metrics["actionMenuControls"] == 5
        and metrics["actionMenuStates"] == 16
        and metrics["resourceCaptures"] == 32
        and "No controller-visible state row remains unaccounted for in this audit." in audit_text
    )
    result = {
        "scope": "dynamic state evidence for captured native dialog controls",
        "classCounts": dict(sorted(classes.items())),
        "metrics": metrics,
        "requiredCaptures": [
            {
                "path": str(path.relative_to(ROOT)).replace("\\", "/"),
                "sha256": digest(path) if path.is_file() else None,
            }
            for path in required_files
        ],
        "missing": missing,
        "controllerBoundary": (
            "Controller values that cannot be selected by the shipped dialog "
            "procedures remain outside the captured runtime state set."
        ),
        "passed": passed,
    }
    OUTPUT.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(f"dynamic UI state evidence: {'passed' if passed else 'FAILED'}")
    if not passed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
