# Equipment experience and level writeback

Reproduce with `python tools/verify_equipment_experience.py`.
Latest native result: 18,900/18,900 cases matched level, experience byte,
upgrade-notification count and RNG state. Raw rows and per-item caps are in
`native-equipment-experience.json`.

## Native rule

Function `0x4082D6(unit, slot, gain)` only updates slots 0 and 1. Slot 2
and empty item ID 255 are unchanged. The three bytes per equipment slot
are item ID (`unit+0x2E+slot*3`), level (`+0x2F+slot*3`) and experience
(`+0x30+slot*3`).

For an equipped item, compute `total = storedExperience + gain`. While
`total >= 100` and level is below its cap, increase level by one, dispatch
one level notification, then subtract 100. If the final level is below
the cap, store the remaining total as a byte. Otherwise store experience
255. Reaching the cap discards surplus experience.

The cap is 9 when the item's category byte is below 18 and odd; otherwise
it is 3. This classification was checked independently against Data.e5
for all 104 item definitions, as well as querying native `0x40C76E`.
These results describe the updater's behavior, including deliberately
unusual test equipment; they do not establish which items the normal
equipment UI allows in each slot.

The test matrix covers all 104 definitions plus empty ID 255, slots 0/1/2,
levels 0/2/3/8/9, stored XP 0/99/255 and gains 0/1/100/255. Invalid or
over-cap initial levels are deliberately included to document byte-level
behavior. No RNG state change occurred in this updater with its notification
leaf replaced.

## Calling-convention correction

Ghidra declares `0x4083EF` as fastcall with four parameters, including
`extraout_ECX/EDX` artifacts. The native caller at `0x40839A..0x4083AC`
instead pushes slot, pushes unit ID, calls the function and adds 8 to ESP.
The probe therefore replaces it with a **cdecl two-argument** callback.
Treating Ghidra's inferred prototype as authoritative corrupted the test's
stack at the first upgrade. The corrected callback records notifications
without performing UI/resource loading.

## Remaining scope

This verifies equipment XP writeback, not the amount awarded by each
attack, unit XP/level growth, equipment attribute changes after upgrading,
notification rendering or random behavior inside the replaced notification.
Native attacker reward `0x405C6C` grants unit XP through `0x408950` and
weapon XP through this updater; defender writeback grants armor XP through
the same updater. Their award calculations remain separate requirements.

The Web ordinary-attack writeback now routes `0x405889`'s
`0x4082D6(slot,equipment,gain)` calls through the registered equipment-XP
updater and writes the resulting level/experience bytes back to the character
record. A focused browser E2E seeds slot 1 as level `2`/XP `99`, performs one
award through the native attack-writeback path, and observes the native
level `3`/XP `0` result. `0x405C6C` is now executed through the registered
`nativePresentAttackResults`; a second E2E verifies unit XP and weapon-slot XP
growth from the summary phase. Its interactive `0x450984` panel is wired to the
shared target-resource presenter, while a frame-by-frame live native pixel
capture of this particular attack-summary panel remains open.
The ordinary-writeback `0x41DC43` branch is now covered at its distinct call
site. An attacked accessory carrier with category `0x3E` and stock for item
`0x57` takes 20 damage, restores the native 30 HP, and consumes one stock item;
the focused E2E observes HP `60 -> 40 -> 70` and stock `1 -> 0`.
The same E2E enables presentation and verifies `0x41C762` receives the damaged
target as both source and destination; itemId `0x57` is not mistaken for an
actor slot.

`0x405E03` reward callbacks pass a target index, not an actor slot. Web now
maps each index through `context[0x10+index]` and reads damage from
`context[0x84/index*4]`. A two-target E2E gives the first target
`classByte5 != 0` and the second target `classByte5 == 0`; the first armor
award is zero while the second uses its own target and nonzero damage.

## Growth notification

`0x4083EF` is now registered with the corrected two-argument cdecl ABI. The
caller pushes the slot and unit index; the Ghidra fastcall prototype and its
`extraout_ECX/EDX` artifacts are not treated as inputs.

The notification preserves the unit `< 0x200` and slot `< 2` guard, reads item
ID and level from character bytes `+0x2E/+0x2F + slot*3`, selects the
mode-three action sequence, loads `ITEM.E5` entry `itemId`, and paints the
native `0xF0x0x60` panel plus the `32x32` item icon. It then draws the item,
unit and attack/spirit/defense labels at the recovered panel-relative
positions, followed by the attribute value at `level-1` and `level`.

The final order is end-paint, `10` ticks, message pump, `0x28` message wait,
panel teardown and temporary-resource cleanup. Resource lookup, indexed
surface drawing, text rasterization and sound/message delivery remain host
adapters; slot selection, item lookup, text choice, value calculation and
call order remain native.
