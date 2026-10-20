# Native scenario unit display names

Native dialog `0x478688` uses `0x407757` for name control 1002. That formatter
copies unit name bytes beginning at +8 to its display buffer, omitting ASCII
digits and limiting output to fifteen bytes. It is not a lookup invented
from unit IDs. Each of the 2,436 captured records across 58 controlled
scenario expansions was supplied to the original formatter in a suspended
process. Every output byte sequence matches the recovered filter rule.

`scenario-display-names.json` retains scene, battle slot, unit ID, original
name hex and formatted display hex; text is decoded with Windows CP936.
Tests check source provenance against raw native unit records and encoding
for all records. The live S_01 dialog test also checks its actual name field.
Generic scenario names now use these original display strings. Slot08 saved
actors keep their separate saved roster names. Duplicate labels after native
digit filtering are preserved, not given invented distinguishing suffixes.

This proves captured default-party names and formatting. Full campaign
renames, flags controlling alternate names and exact original font pixels
are separate work. It is not a complete narrative/name-system claim.
Reproduce: `python tools/export_scenario_display_names_native.py` in reverse
workspace. The native process never resumes into UI or audio.
