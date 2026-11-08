# Native save-list interaction and write proof (2026-10-25)

The live observer was repaired to resolve the repository root from its current
location under `docs/reverse-engineering/tool-sources` and to locate the
original runtime at the adjacent `sanguozhi/analysis/runtime-game` directory.

Background command:

```powershell
python docs/reverse-engineering/tool-sources/observe_live_game.py \
  --start-new --advance-story --skip-intro --direct-commands 101 \
  --save-slot 0 --seconds 35 --background
```

Evidence: `analysis/live-startup-20261025-082305/events.jsonl`.

The run reached the native save dialog and emitted the expected wrapper
notifications. The column-sort callback entered twice:

```text
0x464E1F object=0x6CEBD0 row=0 current=-1 value=0
0x464E1F object=0x6CEBD0 row=0 current= 0 value=0
```

This is `0x464E1F`'s `LVM_SORTITEMS(0x1030)` comparator path, not save
selection. It also reached the separate `LVN_ITEMCHANGED(-101)` save wrapper.
The empty `0x40E240` vtable stub is not the save-confirmation path.

No write occurred in that background run.

Foreground command:

```powershell
python docs/reverse-engineering/tool-sources/observe_live_game.py \
  --start-new --advance-story --skip-intro --direct-commands 101 \
  --save-slot 0 --seconds 35
```

Evidence: `analysis/live-startup-20261025-082456/events.jsonl`.

In foreground mode the legacy list activation path uses its real queued
double-click at row 0. The save dialog ran its native item/column/list
notifications and entered `0x41B16A`, which calls the `0x474B0F` confirmation
wrapper. No additional top-level confirmation window was enumerated in this
bounded trace, so the automation path confirms the save inside that wrapper
(or suppresses its visible window). That trace cannot be used to claim that
the original UI skips confirmation. The isolated runtime then rewrote:

- `SV00D.E5S`: 21,724 bytes, SHA-256
  `BE443FB0E42F6ADEBC42592BCD7F28A531C94ABEEA8626270C3D2FFFC15957AC`;
- `SV00S.E5S`: 5,891 bytes, SHA-256
  `F660472319BC9614860ADEB6EA85A48501ACEF83A0A32F4D52259C8A69C1F5E9`.

This closes the live save-list activation/write boundary for slot 0. It does
not by itself prove every overwrite prompt or cancellation state; those remain
separate UI-oracle cases.

## Native confirmation cancellation

The confirm automation originally posted `WM_COMMAND(7)` or `VK_ESCAPE` to the
save-list parent. Those messages were accepted as confirmation and could not
serve as cancellation evidence. The observer now locates the process-owned
resource-340 dialog created by `0x46D098` and sends an actual mouse click to its
No child (`GetDlgItem(dialog, 7)`), which is the path that returns `EndDialog`
value 7 to `0x46F982` and makes `0x474B0F` return false.

Evidence: `analysis/live-startup-20261025-085843/events.jsonl`.

```text
confirm-wrapper-enter  parent=398956 command=7
confirmation-dispatch  dialog=661106 button=267916 screen=[805,483]
confirm-wrapper-return ret=0 accepted=false
```

The accepted 0x41B16A path in
`analysis/live-startup-20261025-085252/events.jsonl` writes `SV00D.E5S`
immediately after `confirm-wrapper-return ret=1`. The cancelled path emits no
`CreateFileA` or file-open event before the dialog is dismissed, and the
existing live-save hashes remain unchanged. This closes native confirmation
cancel parity.

## No distinct overwrite prompt

The previously suspected overwrite-specific visual state does not exist in the
captured save controller. `0x41B16A` always builds one message through the
fixed `DAT_0048B5CC` format and calls `0x474B0F` with the fixed `保存` caption.
The format contains only the slot number and stored slot description:

```text
进度No. 1:   ，\n可以保存吗？
```

Both accepted and cancelled live traces recorded the same message for the
already populated slot-0 path. The Web confirmation uses the same visible
template, slot label, caption and resource 340. Overwrite therefore changes the
action outcome, not the prompt frame or a separate overwrite face.

## Cross-codec readback

The newly written pair was parsed through the Web port's registered
`0x41AD06` chain with:

```powershell
npx vite-node tools/inspect-native-save.ts <SV00D.E5S> <SV00S.E5S> [SV00E.E5S]
```

The reader accepted the live native files without repair: the 21,724-byte D
partition decoded 512 character records, the 5,891-byte S partition decoded
1,266 state bytes, 115 actor records, and 22 occupied actor slots. This proves
cross-codec readback of a file produced by the actual native save path, in
addition to the existing round-trip fixtures.

Supplying the live E partition also decoded and re-encoded all 10,330 bytes
through `nativeReadScenarioObject/nativeWriteScenarioObject`; the complete
file reported `eventRoundTripMismatch: -1`.

The same live S file was then injected into the running Web session and loaded
through `0x44F6E6`:

```powershell
node tools/verify-native-save-web.mjs <SV00S.E5S> <SV00D.E5S> <SV00E.E5S>
```

The standard all-slot command is:

```powershell
npm run verify:native-save-web
```

It defaults to `Sv00..Sv09`, runs all three partitions for every slot and
reports a single failure list.

`tools/verify-native-save-web.mjs` compares every matching runtime actor's HP,
MP, x/y, status `+0x0C`, flags `+0x0D`, facing `+0x0F`, status mask `+0x1E`
and the full occupancy layer against the decoded native record. Result:
26 actors, 22 occupied cells, zero missing actors, zero field mismatches and
zero occupancy mismatches.

When the D partition is supplied, the verifier also executes
`setNativeCommonData` and `readNativeCharacterData`, then re-encodes all 512
character records through the Web port and compares the complete 16,384-byte
character-table region with the native file. The live pair reported
`characterRoundTripMismatch: -1`.

Supplying the E partition now also runs the native scenario-object reader
through the Web-exposed save tool, re-encodes the full object, installs its
scenario lookup into the active session and verifies the complete round trip.
The live D/S/E trio reports:

```text
actorCount: 26
occupied: 22
missing: []
mismatches: []
occupancyMismatch: -1
characterRoundTripMismatch: -1
eventRoundTripMismatch: -1
scenarioLookupCount: 2
```

Character load refresh now also rebuilds each runtime view's class,
movement tier, three equipment slots, special/movement art and character state
bytes before recomputing maximum HP/MP and combat attributes. The save/load E2E
mutates class and slot 0 equipment before saving, then verifies both fields
after load instead of checking level/experience alone.
