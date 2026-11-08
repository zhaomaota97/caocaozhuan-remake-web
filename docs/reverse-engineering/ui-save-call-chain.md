# UI Save Call Chain

The recovered function `0x41B16A(this, slot)` is the UI save handler. It formats the slot path/name from `slot`, asks the window object at `this+0x0C` for confirmation, then serializes the save payload:

1. Set save version byte to `5` and collect global mode/map/turn fields.
2. Serialize 128 fixed-size world objects through `0x42A766`.
3. Serialize 512 unit records through `0x408F2E` into the save buffer at offset `0x14DC`.
4. Write the main data partition with `0x41927D` and close it.
5. Write the slot's auxiliary partition through `0x417C84`/`0x41929A`, using the formatted slot name.
6. Refresh the save-list UI and return `1`; confirmation failure returns `0` without writing.

The native slot-8 load trace confirms the inverse UI path and required resources (`SV08D.E5S`, `SV08E.E5S`, `SV08S.E5S`, map/art resources), while recording `save_function_called=false` because it was a load-only run. Thus the serializer and UI loader were independently verified at that point. The complete native UI save-then-load round trip is now closed in the 2026-10-28 section below.

```powershell
python tools/verify_ui_save_chain.py
```

Current static command-chain gate: `dialog_dispatcher`, `load_branch`, `save_branch`, `save_command_101`, `load_command_102`, and `settings_command_107` all PASS. This verifies command routing and labels, not a completed UI save/load round trip by itself. The live write/read closure is verified separately by `verify_native_save_roundtrip.py`.

The browser-side save/load E2E now performs a real UI save, mutates actor,
inventory and settings state, then performs a UI load and verifies the native
S/D/E partitions, actor record, character record, occupancy and consumable
stock. Save-dialog hit targets `1487` and `2` are also derived from resources
`337/338` rather than fixed CSS. This closes the browser integration path;
a live native-process post-confirmation save trace remains separate reverse
engineering evidence.

Battle save restoration also crossed an asynchronous host boundary. The Web
`loadNativeBattleSave` path updates the native state records synchronously but
must not return while the map palette, battle image and dependent actor art are
still loading. It now awaits `reloadNativeMap()` before invoking its completion
callback, and it keeps occupancy restoration solely inside the native battle
state decode rather than reapplying it from the UI caller. The production load
path and every direct E2E caller await this boundary, matching the native
loader's completion-before-next-command ordering; the slot-8 E2E additionally
asserts that the expected `battle-31.png` is already bound when the load
promise resolves.

## Isolated same-game save attempt (2026-10-28)

`observe_live_game.py` now accepts `--game-root`, allowing native save probes to
run against a verified copy rather than the working runtime. The copy retained
all 385 files and was verified before launch. Attempt
`analysis/live-startup-20261028-043256` loaded slot 1, opened native save
command 101, activated ListView row 8, and accepted the resource-340
confirmation (`ret=1`).

The confirmation caption still read `No. 0`, and no `Sv08*.e5s` file was
opened for writing; all three hashes remained unchanged after 110 seconds. The
attempt therefore proves the copy isolation and exposes an input-selection
defect in the automation, not a successful save round trip. The temporary
runtime was moved to the Recycle Bin after verification. The row-to-slot
defect was subsequently corrected; the successful closure is recorded below.

## Native UI save/load closure (2026-10-28)

The row-binding failure was corrected by priming the save ListView and invoking
the shared dialog dispatcher `0x41AC86(saveObject, 8)` on a worker thread.
Attempt `analysis/live-startup-20261028-045551` records:

- `native-save-handler-enter` with parameter `8`;
- confirmation text `No. 9` rather than `No. 0`;
- `confirm-wrapper-return ret=1 accepted=true`;
- changed `SV08D/S/E` files with sizes `21724/5891/10330`.

The native-written trio is stored under
`analysis/live-startup-20261028-045756/native-ui-roundtrip-saved-slot8/`.
A second fresh native process (`analysis/live-startup-20261028-045756`) then
loads slot 8 through `0x41AD06`, returning mode `3` and map `41`.

`tools/verify_native_save_roundtrip.py` compares the pre-save slot-1 snapshots
with the reloaded slot-8 snapshots. Thirteen persistent regions are byte-exact:
actors, artwork, battle globals/state, character table, common record, loaded
actors, map view, roster, scenario objects, scene origin, story actors and
terrain. Only runtime-only `runtime-config` offsets `4..5` and story-object
offsets `14/30/34` differ. Result:
`analysis/native-save-ui-roundtrip-validation.json` reports `passed: true`.
# Command-level dispatch

The dialog command dispatcher is `0x41AC86(this, command_id)`. It validates the command through the dialog vtable; when `this+0x26C == 0` it routes to load handler `0x41AD06`, and when nonzero it routes to save handler `0x41B16A(this, command_id)`. A successful handler result closes the dialog. Menu-state routine `0x4759BC` enables or disables save-related command IDs `0x6B`, `0x6D`, and `0x6E` according to battle/main-mode state. This provides the exact command-level path required for future UI automation, independent of toolbar icon order.

The inverse loader `0x41AD06(this, slot)` validates slot range `0..9`, reads the main partition, and requires version byte `5`. It then reads a fixed `0x56DC`-byte payload, restores the global fields, 128 object records, and 512 unit records through `0x409188`, and loads the auxiliary partition. Invalid/missing files, version `0`, or versions other than `5` return failure without committing state. After successful deserialization it sets runtime refresh flags (`DAT_004AAB94`, `DAT_0048B4C8`, and bit `8` in `DAT_004ABF9C`) and rebuilds dependent UI/battle state, proving that some runtime fields are reconstructed rather than serialized verbatim.
# Command Mapping Correction

The original APPMENU resource and TBBUTTON table at 0x48EA78 establish save=101, load=102, settings=107. Earlier statements naming 0x6B (107), 0x6D or 0x6E as save commands were not supported: their occurrence in a menu enable/disable routine does not prove save semantics. Those statements are superseded. `verify_ui_save_chain.py` now parses the original menu resource and validates actual labels rather than matching incidental constants. The observation harness posts WM_COMMAND 101 asynchronously; this alone is not proof of a completed UI save round trip.
