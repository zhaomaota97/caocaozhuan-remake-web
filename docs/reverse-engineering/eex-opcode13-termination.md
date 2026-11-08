# EEX opcode 13 termination

## Native evidence

Decimal opcode `13` maps to `0x4143AE`. The handler:

1. calls `0x42C858(0)`;
2. returns interpreter status `7`.

`0x42C858` writes the common-record word at `+0x02` through `0x40D277`. It
then checks runtime mode byte `0x4AC63C`; only mode `2` calls the presentation
refresh leaf `0x42979E`.

Evidence:

- `docs/native-main/pseudocode/004143ae.c`
- `docs/native-main/pseudocode/0042c858.c`
- `docs/native-main/pseudocode/0040d277.c`

Opcode 8 (`0x41431E`) uses the same side-effect helper. It reads tag `0x2E`,
calls `0x42C858(value)`, and returns status `1`. Web previously stored the
value only in a local `scriptMode` field. The registered opcode-8 handler now
passes the common record, runtime-mode record and mode-two refresh callback to
`0x42C858`, so common word `+0x02` and runtime mode-2 presentation are updated
before `scriptMode` is assigned.

Opcode 50 (`0x4132D4`) also reaches `0x42C858(0)` in its non-battle branch:
after `0x429159` applies the map effect, `0x418C00` is read; result `0x32`
triggers the common-word reset and status 1. Web's
`resetSceneConfiguration()` now calls the same `nativeSetRuntimeWord02`
helper rather than writing the common word directly.

The campaign sortie confirmation `0x41973C` tab 3 performs the same
`0x42C858(0)` write after hiding NamePut and before setting
`DAT_004AE4C0=1`. `finishNativeSortie()` now uses `nativeSetRuntimeWord02`
instead of writing `0x004B0772` directly.

Opcode 6 (`0x415B45`) adds the matching UI branch: mode zero calls the
`0x419FE2` four-dialog close loop, while any other mode calls `0x419D22` to
create/show those resource-297 dialogs. Web now closes them for mode zero in
R_36 `1/0`; the E2E verifies all four floating windows become hidden after the
sortie dialogue is advanced.

The same handler writes five forced dwords to `0x4B09F0`, five excluded dwords
to `0x4B0A04`, and the normalized limit byte to `0x4B09EC`. Web now mirrors
these writes before resolving the party; R_36 `1/0` is verified to leave limit
`1`, five forced values `0xFFFF`, and five excluded values `0xFFFF`.

## R_36 1/0

The R_36 `1/0` body contains opcodes:

```text
8(mode 0), 20(dialogue), 6(party setup mode 0), 29(flush),
36(music 255), 13(terminate)
```

It does not contain opcode `16`, the EEX battle-transition command. Therefore
the sortie dialogue and party setup do not, by themselves, load a battle.
Any battle entry must come from the outer campaign state machine or a later
script after status `7` is propagated.

## Web correction

The previous runner called only `finishBattle()`, which incorrectly set
`battleEnded=true` on a campaign scene whose `battleStarted` was false, and it
omitted the native common-word write. The corrected path:

- executes registered opcode 8 through the same `0x42C858` write/refresh path;
- executes registered `0x4143AE` with the common record, runtime-mode record
  and mode-two refresh callback;
- writes common word `+0x02 = 0`;
- returns status `7`;
- marks `battleEnded` only when a battle had actually started.

The campaign-save E2E verifies after R_36 `1/0`:

```text
battleStarted = false
battleEnded   = false
runtimeWord02 = 0
```

## Remaining boundary

The outer state transition from campaign EEX status `7` to the next scene or
battle is still unmapped. R_36 `1/0` itself is not the battle loader.

The direct ports for battle-session entry and turn looping
`nativeRunBattleSession44f053`, `nativeAdvanceBattleSide44eec5` and
`nativeActivateBattleSide44ed93` currently have unit coverage but are not
called by `S00Session.endTurn()`. That method still uses the Web session's
custom side orchestration. This is an explicit parity frontier and is not
covered by the 81 evidence groups.
