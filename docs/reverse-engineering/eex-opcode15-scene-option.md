# EEX opcode 15 scene option

Opcode 15 appears only in `R_58.EEX`, branch `1/0` and `1/1`. Native
`0x4158AF` reads one tag-18 value, returns status 5 for the `0x8000`
sentinel, writes `SVCMN.E5S[value] = 1` when the low byte is below three,
then calls `0x42B7C6` to reset the effect presentation layer.

The Web runner previously recorded opcode 15 as unsupported. It now:

1. invokes registered `0x4158AF`;
2. loads the shipped 108-byte `Svcmn.e5s`;
3. invokes registered `0x41A1B0` for values below three;
4. persists the modified `SVCMN` image in browser local storage;
5. invokes registered `0x42B7C6` with its presentation leaves as host sinks;
6. redraws and notifies the session.

The opcode-corpus test now compares every action opcode used by a branch body
against the explicit `runEexProgram` switch cases. Condition-only opcodes are
excluded, so predicate support cannot mask a missing action dispatcher.

Before the opcode-15 fix this gate reported exactly opcode 15; it now reports
no missing body opcodes. The corpus test also executes every one of the 2,320
branch bodies through `runEexProgram` twice, once with all predicates true and
once with all predicates false. All 4,640 runs record zero unsupported actions.

This proves dispatch and branch control-flow completeness. It does not replace
scenario-specific evidence for audio, drawing and persistent world effects,
which use their dedicated hosts and tests.
