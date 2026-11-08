# Native party identity list (`0x48B350`)

Static and dynamic evidence identifies `0x48B350` as the 16-dword result of a
party-selection command. It is a scenario-setup input, not a serialized
player-control membership table.

- `0x4122BC/0x4122E0` read the table while rebuilding scenario actors.
- `0x412260` clears the table entries to `0xffff`.
- `0x4187CF` collects candidate character pointers, calls `0x45E6B3`, then
  writes each returned character identity through `0x409500` into
  `0x48B350`; the loop terminates with `0xffff`.
- `0x45E6B3` creates the native party-selection dialog, invokes dialog
  callbacks and returns the selected character-pointer list.
- `0x4188D2` consumes the same table for the party-related derived state.
- `0x41AD06` and `0x41B16A` contain no reference to `0x48B350`; loading or
  saving a slot does not restore or serialize the list.
- The player-phase scan `0x44E851` also contains no reference to the list. It
  selects actors by slot range, status, action mode and actor flags.

Therefore the table is produced by the native party-selection UI/controller,
not by the ordinary D partition character decoder. Its concrete consumer is
the opcode-68 setup path `0x412230`, which copies each selected identity into
the first scenario actor slots and terminates at `0xffff`.

The background observer now completes the native slot-9 (internal slot `8`)
load path: `0x41AD06` returns `1`, `SV08D/SV08E/SV08S.E5S` are read, and the
original enters its battle window. The table remains empty at every sample
before load, during the confirmation, after `0x41AD06` returns, and on the
loaded battlefield. This directly confirms that saved-game player ownership is
not reconstructed from `0x48B350`.

Reproduction:

```text
python docs/reverse-engineering/tool-sources/observe_live_game.py \
  --background --load-slot 8 --confirm-load --complete-load-rpc \
  --trace-party-table --seconds 60
```

The durable trace is `analysis/live-startup-20261026-122034/events.jsonl`.
It records the complete 22236-byte `SV08D.E5S` read, successful E/S reads,
`0x41AD06` return `1`, and empty table samples through the loaded battlefield.

## Web boundary

The Web S-partition restore reconstructs every active actor and roster row from
the native actor/character records. Save-restored friendly actors use actor
affiliation and slot semantics; they do not read `0x48B350`.

After a successful Web party-selection/setup command, a view projection maps
the selected low-12-bit identities onto the Web `side` field so the newly
staged scenario party is interactive. The helper is named
`nativeProjectScenarioPartyIdentities` and explicitly is not a recovered
native control predicate.

The E-partition scenario object is now decoded through `0x417A54` and all 115
scenario records are installed in session state. This supplies the source
records needed by the opcode-70/71 setup path, but it still does not execute
the `0x45E6B3` selection UI or produce a new `0x48B350` identity list.

The party-list lifetime and scenario-setup consumer are now closed. The
separate player-control boundary requires matching the actual turn predicates:
actor affiliation/slot, `0x44E851` filters, and any controller-specific flags.
An empty or nonempty `0x48B350` must not be used as a substitute for that test.

The observer exposes `--trace-party-table` so either path can record the live
16-entry table at the five-second window cadence.

## S00 automatic selection and pending-dialog semantics

The captured EEX corpus contains exactly one opcode-74 instruction:
`S_00.eex` segment 0 / branch 0 at payload offset `0x23`. Its parameter vector
is limit context `1`, no forced identities and five `0xffff` exclusions. The
subsequent `0x41856A` call therefore constructs character 0 as the sole
required entry and, because the current party limit is one, returns without
opening `0x45E6B3`. The resulting `0x48B350` contents are `[0, 0xffff]`.

The Web S00 fixture is a captured post-opcode-72 checkpoint, so the earlier
runtime-only table write was absent even though the actor and scenario records
were present. `S00Session.preapplyS00PartySelection()` now locates the original
opcode-74 instruction in branch 0/0, passes its exact parameters through
`0x415D92 -> 0x41856A`, and records opcode 74 in the pre-executed setup ledger.
It does not rerun opcodes 68..72, whose effects are already represented by the
native checkpoint. `S00 opcode 74 commits the automatic Cao Cao control
identity` checks `[0, 0xffff]`, the absence of an opened dialog, no unsupported
commands, and the pre-execution ledger.

For a future scenario where the party limit exceeds the required entries,
the Web chooser now has an explicit pending boundary. Native candidate
selection is completed first, but `0x48B350` is not written while
`0x45E6B3` is blocking. Confirmation writes the returned identities and
terminator; cancellation writes the native `0xffff` terminator. The earlier
Web implementation selected the first N candidates immediately, which changed
both call timing and the observable table during the dialog.

The successful slot-8 load run supersedes the earlier incomplete observation.
The table's `[0, 0xffff]` S00 value is therefore a setup-command result, not an
exception to the empty post-load table.
