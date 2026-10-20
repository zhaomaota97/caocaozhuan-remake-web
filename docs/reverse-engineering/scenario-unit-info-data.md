# Scenario unit information field integration

Dialog resource 166 now reads ordinary scenario level and maximum MP from
the migrated native unit expansion, rather than level 1 and current MP.
Displayed XP comes from native unit record byte +0x2D. Displayed movement
uses the same native-derived movement budget as battlefield selection.
Slot08 retains its separate saved-state record and roster metadata.

The browser regression loads a placed S_01 actor above level one, changes
current MP to one, opens the real dialog and compares native control fields
1017/1381/1380 to original captured level, XP and maximum MP. S_01 scenario
load/stat checks still pass. Control IDs are attached to text objects for
test lookup; their geometry remains the existing native-template placement.

This is field-data correctness, not complete UI fidelity. Missing scenario
class labels, spirit metadata, equipment panels, full campaign growth state
and original text rasterization remain open. Unknown values are not filled
with invented defaults. Deferred/unplaced actor dialog navigation remains a
separate native-workflow requirement.

Scenario spirit is now captured directly through original getter `0x43F5E3`
for all 2,436 actors across the 58 controlled expansions. The existing
equipment-total/unit-cap/actor-state pipeline reproduces every spirit output
alongside the other four combat attributes. Spirit maps to attribute index
2 (unit base +0x17, actor state +0x1A); the unit getter caps at 400, followed
by actor modifier and final cap 400. Full-corpus attribute comparison passes.
The S_01 browser test compares every active actor's spirit and verifies the
unit dialog's displayed spirit against native capture. Slot08 retains its
separate saved roster spirit. This supersedes the missing scenario spirit
field above; class labels and full UI remain open.

Class labels have since been recovered from the original table and connected;
see `native-class-names.md`. The earlier class-label gap is superseded, while
full UI and remaining unit/equipment panel behavior are still incomplete.
