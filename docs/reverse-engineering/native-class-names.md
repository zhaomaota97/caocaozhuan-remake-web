# Original class labels

The original executable class-name pointer table is RVA 0x8BEA8, indexed
directly by unit class byte +0x2B in native dialog code `0x477B62` (control
0x3F8 = 1016). Other native roster/list call sites share the same table.
All 53 valid class entries are exported with raw CP936 hex and string RVA.
The static original PE bytes and suspended runtime module bytes/RVAs match
53/53. No native UI or audio is started.

`data/mappings/native-class-names.json` is now used by the Web unit dialog
for both scenario and saved actors. Unknown class IDs remain empty rather
than receiving invented labels. Tests decode every source byte string and
check a live S_01 dialog's class name against the table. This proves data
selection/encoding, not exact original text font/rasterization or full UI.

Reproduce: `python tools/export_native_class_names.py` in reverse workspace.
